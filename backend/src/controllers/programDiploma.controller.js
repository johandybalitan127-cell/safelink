const crypto = require('crypto');
const {
  sequelize,
  User,
  AuditLog,
  AcademyProgram,
  AcademyProgramCourse,
  AcademyProgramEnrollment,
  AcademyDiploma,
  AcademyCourse,
  AcademyModule,
  AcademyLesson,
  AcademyEnrollment,
  AcademyAssessment,
  AcademyQuestion,
  AcademyQuestionOption,
  AcademyAttempt,
  AcademyCertificate,
  UserProgress
} = require('../models');
const { slugify } = require('../utils/htmlSanitizer');
const { generateDiplomaPdfBuffer } = require('../services/diplomaPdfService');
const { store, isDbUnavailableError } = require('../services/demoStore');
const { lmsStore, getCourseWithTree, createDemoDiploma } = require('../services/lmsDemoStore');

async function audit(req, action, resourceType, resourceId, details = {}) {
  try {
    await AuditLog.create({
      userId: req.user?.id || null,
      action,
      resourceType,
      resourceId: String(resourceId || ''),
      ipAddress: req.ip || '127.0.0.1',
      userAgent: (req.headers['user-agent'] || '').slice(0, 250),
      details
    });
  } catch {
    // No interrumpir flujo principal
  }
}

/**
 * Calcula elegibilidad real del usuario para un programa desde MySQL (nunca confía en frontend).
 */
async function evaluateProgramEligibility(userId, programId) {
  const program = await AcademyProgram.findByPk(programId, {
    include: [
      {
        model: AcademyProgramCourse,
        as: 'programCourses',
        include: [
          {
            model: AcademyCourse,
            as: 'course',
            include: [
              {
                model: AcademyModule,
                as: 'modules',
                where: { status: 'PUBLISHED' },
                required: false,
                include: [{ model: AcademyLesson, as: 'lessons', where: { status: 'PUBLISHED' }, required: false }]
              },
              { model: AcademyAssessment, as: 'assessments', where: { status: 'PUBLISHED', isFinalExam: false }, required: false }
            ]
          }
        ]
      },
      { model: AcademyAssessment, as: 'finalExams', where: { isFinalExam: true }, required: false }
    ]
  });

  if (!program) return null;

  const enrollment = await AcademyProgramEnrollment.findOne({ where: { userId, programId } });
  const requiredLinks = (program.programCourses || []).filter((pc) => pc.isRequired && pc.course);
  const completedLessonsRows = await UserProgress.findAll({ where: { userId, completed: true } });
  const completedLessonIds = new Set(completedLessonsRows.map((r) => r.lessonId));

  const passedAttempts = await AcademyAttempt.findAll({ where: { userId, passed: true } });
  const passedAssessmentIds = new Set(passedAttempts.map((a) => a.assessmentId));

  const missingRequirements = [];
  if (!enrollment) missingRequirements.push('Debes inscribirte primero en el programa.');

  let completedCoursesCount = 0;
  const courseProgressList = [];

  for (const link of requiredLinks) {
    const c = link.course;
    const mods = (c.modules || []).sort((a, b) => a.orderIndex - b.orderIndex);
    const reqLessonIds = mods.flatMap((m) => (m.lessons || []).filter((l) => l.isRequired !== false).map((l) => l.id));
    const doneCount = reqLessonIds.filter((id) => completedLessonIds.has(id)).length;
    const allLessonsDone = reqLessonIds.length === 0 || doneCount === reqLessonIds.length;

    const reqAssessIds = (c.assessments || []).map((a) => a.id);
    const allAssessPassed = reqAssessIds.every((id) => passedAssessmentIds.has(id));
    const courseDone = allLessonsDone && allAssessPassed;

    if (courseDone) {
      completedCoursesCount += 1;
    } else {
      missingRequirements.push(`Completar curso obligatorio: ${c.title}`);
    }

    // Cálculo de desbloqueo secuencial de módulos (validado desde backend)
    const modulesWithLock = mods.map((m, idx) => {
      let locked = false;
      if (c.isSequential && idx > 0) {
        const prevLessons = (mods[idx - 1].lessons || []).filter((l) => l.isRequired !== false);
        const prevDone = prevLessons.every((l) => completedLessonIds.has(l.id));
        locked = !prevDone;
      }
      return {
        id: m.id,
        title: m.title,
        orderIndex: m.orderIndex,
        locked,
        lessonsCount: (m.lessons || []).length,
        completedLessonsCount: (m.lessons || []).filter((l) => completedLessonIds.has(l.id)).length
      };
    });

    courseProgressList.push({
      courseId: c.id,
      title: c.title,
      isSequential: c.isSequential,
      completed: courseDone,
      progressPercent: reqLessonIds.length > 0 ? Math.round((doneCount / reqLessonIds.length) * 100) : 100,
      modules: modulesWithLock
    });
  }

  const finalExam = (program.finalExams || [])[0] || null;
  const finalExamUnlocked = Boolean(enrollment) && completedCoursesCount === requiredLinks.length && requiredLinks.length > 0;
  const finalExamPassed = finalExam ? passedAssessmentIds.has(finalExam.id) : true;
  if (finalExam && !finalExamPassed) {
    missingRequirements.push(`Aprobar la evaluación final (${finalExam.title}, mínimo ${finalExam.passingScore}%)`);
  }

  const totalSteps = requiredLinks.length + (finalExam ? 1 : 0);
  const doneSteps = completedCoursesCount + (finalExam && finalExamPassed ? 1 : 0);
  const overallProgress = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

  const existingDiploma = await AcademyDiploma.findOne({ where: { userId, programId } });

  return {
    program,
    enrollment,
    courseProgressList,
    finalExam,
    finalExamUnlocked,
    finalExamPassed,
    overallProgress,
    missingRequirements,
    eligibleForDiploma: missingRequirements.length === 0,
    existingDiploma
  };
}

// ======================= ADMIN ENDPOINTS =======================
async function adminListPrograms(req, res) {
  try {
    const programs = await AcademyProgram.findAll({
      include: [
        { model: AcademyProgramCourse, as: 'programCourses', include: [{ model: AcademyCourse, as: 'course', attributes: ['id', 'title', 'status'] }] },
        { model: AcademyProgramEnrollment, as: 'enrollments', attributes: ['id', 'status'] },
        { model: AcademyDiploma, as: 'diplomas', attributes: ['id', 'revoked'] }
      ],
      order: [['id', 'ASC']]
    });
    return res.json({ success: true, data: programs });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const data = lmsStore.programs.map((p) => ({
        ...p,
        programCourses: p.courseIds.map((cid, i) => ({ courseId: cid, orderIndex: i + 1, course: lmsStore.courses.find((c) => c.id === cid) }))
      }));
      return res.json({ success: true, data });
    }
    return res.status(500).json({ success: false, message: 'Error listando programas.', error: err.message });
  }
}

async function adminCreateProgram(req, res) {
  try {
    const {
      title,
      description,
      estimatedHours = 10,
      academicLevel = 'INTEGRAL',
      passingScore = 80,
      finalExamQuestionCount = 30,
      finalExamTimeLimit = 60,
      finalExamMaxAttempts = 3,
      diplomaTitle,
      academicDirector,
      status = 'DRAFT',
      courseIds = []
    } = req.body || {};

    if (!title || !description) {
      return res.status(400).json({ success: false, message: 'Nombre y descripción del programa son obligatorios.' });
    }

    const program = await AcademyProgram.create({
      title: String(title).trim(),
      slug: `${slugify(title)}-${Date.now().toString(36)}`,
      description: String(description).trim(),
      estimatedHours: Number(estimatedHours) || 10,
      academicLevel,
      passingScore: Number(passingScore) || 80,
      finalExamQuestionCount: Number(finalExamQuestionCount) || 30,
      finalExamTimeLimit: Number(finalExamTimeLimit) || 60,
      finalExamMaxAttempts: Number(finalExamMaxAttempts) || 3,
      diplomaTitle: diplomaTitle || `Diploma de ${String(title).trim()}`,
      academicDirector: academicDirector || 'Dirección Académica — Academia Segura SafeLink AI',
      status,
      createdBy: req.user.id
    });

    for (let i = 0; i < courseIds.length; i++) {
      await AcademyProgramCourse.findOrCreate({
        where: { programId: program.id, courseId: Number(courseIds[i]) },
        defaults: { isRequired: true, orderIndex: i + 1 }
      });
    }

    await audit(req, 'LMS_CREATE_PROGRAM', 'academy_programs', program.id, { title: program.title });
    return res.status(201).json({ success: true, data: program });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error creando programa.', error: err.message });
  }
}

async function adminUpdateProgram(req, res) {
  try {
    const program = await AcademyProgram.findByPk(req.params.id);
    if (!program) return res.status(404).json({ success: false, message: 'Programa no encontrado.' });
    const allowed = [
      'title', 'description', 'estimatedHours', 'academicLevel', 'passingScore',
      'finalExamQuestionCount', 'finalExamTimeLimit', 'finalExamMaxAttempts',
      'diplomaTitle', 'academicDirector', 'status'
    ];
    const updates = {};
    allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
    await program.update(updates);
    await audit(req, 'LMS_UPDATE_PROGRAM', 'academy_programs', program.id, updates);
    return res.json({ success: true, data: program });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error actualizando programa.', error: err.message });
  }
}

async function adminReorderModules(req, res) {
  const tx = await sequelize.transaction();
  try {
    const moduleIds = Array.isArray(req.body?.moduleIds) ? req.body.moduleIds : [];
    for (let i = 0; i < moduleIds.length; i++) {
      await AcademyModule.update(
        { orderIndex: i + 1 },
        { where: { id: Number(moduleIds[i]), courseId: Number(req.params.id) }, transaction: tx }
      );
    }
    await tx.commit();
    await audit(req, 'LMS_REORDER_MODULES', 'academy_courses', req.params.id, { moduleIds });
    return res.json({ success: true });
  } catch (err) {
    await tx.rollback();
    return res.status(500).json({ success: false, message: 'Error reordenando módulos.', error: err.message });
  }
}

async function adminListDiplomas(req, res) {
  try {
    const diplomas = await AcademyDiploma.findAll({
      include: [
        { model: User, as: 'student', attributes: ['id', 'fullName', 'email'] },
        { model: AcademyProgram, as: 'program', attributes: ['id', 'title'] }
      ],
      order: [['issuedAt', 'DESC']]
    });
    return res.json({ success: true, data: diplomas });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      return res.json({ success: true, data: lmsStore.diplomas });
    }
    return res.status(500).json({ success: false, message: 'Error listando diplomas.', error: err.message });
  }
}

async function adminListSelectableStudents(req, res) {
  try {
    const users = await User.findAll({
      attributes: ['id', 'fullName', 'email'],
      order: [['fullName', 'ASC']]
    });
    return res.json({ success: true, data: users });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      return res.json({ success: true, data: store.users.map((u) => ({ id: u.id, fullName: u.fullName, email: u.email })) });
    }
    return res.status(500).json({ success: false, message: 'Error listando estudiantes.', error: err.message });
  }
}

async function adminIssueDiploma(req, res) {
  try {
    const {
      userId,
      programId,
      title,
      hours,
      finalExamScore = 100,
      justification = 'Otorgado por administración académica'
    } = req.body || {};

    if (!userId || !programId) {
      return res.status(400).json({ success: false, message: 'Debe seleccionar un estudiante y un programa de formación.' });
    }

    const [student, program] = await Promise.all([
      User.findByPk(Number(userId)),
      AcademyProgram.findByPk(Number(programId))
    ]);

    if (!student) return res.status(404).json({ success: false, message: 'Estudiante no encontrado.' });
    if (!program) return res.status(404).json({ success: false, message: 'Programa de formación no encontrado.' });

    const existing = await AcademyDiploma.findOne({
      where: { userId: student.id, programId: program.id }
    });
    if (existing && !existing.revoked) {
      return res.status(409).json({
        success: false,
        message: 'Este estudiante ya cuenta con un diploma vigente para este programa.',
        data: existing
      });
    }

    const code = `SLDP-${program.id}-${student.id}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    let diploma;
    if (existing && existing.revoked) {
      diploma = await existing.update({
        diplomaCode: code,
        title: (title || program.diplomaTitle).trim(),
        studentNameSnapshot: student.fullName,
        programTitleSnapshot: program.title,
        hoursSnapshot: Number(hours) || program.estimatedHours || 10,
        finalExamScore: Number(finalExamScore) || 100,
        issuedAt: new Date(),
        revoked: false,
        revokedReason: null,
        revokedAt: null
      });
    } else {
      diploma = await AcademyDiploma.create({
        userId: student.id,
        programId: program.id,
        diplomaCode: code,
        title: (title || program.diplomaTitle).trim(),
        studentNameSnapshot: student.fullName,
        programTitleSnapshot: program.title,
        hoursSnapshot: Number(hours) || program.estimatedHours || 10,
        requirementsSnapshot: { issuedByAdmin: req.user.id, justification },
        finalExamScore: Number(finalExamScore) || 100,
        publicNameConsent: true,
        issuedAt: new Date(),
        revoked: false
      });
    }

    await AcademyProgramEnrollment.findOrCreate({
      where: { userId: student.id, programId: program.id },
      defaults: { status: 'COMPLETED', progressPercent: 100, enrolledAt: new Date(), completedAt: new Date() }
    });
    await AcademyProgramEnrollment.update(
      { status: 'COMPLETED', progressPercent: 100, completedAt: new Date() },
      { where: { userId: student.id, programId: program.id } }
    );

    await audit(req, 'LMS_ADMIN_ISSUE_DIPLOMA', 'academy_diplomas', diploma.id, {
      studentId: student.id,
      programId: program.id,
      diplomaCode: diploma.diplomaCode,
      justification
    });

    return res.status(201).json({ success: true, data: diploma });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const dip = createDemoDiploma(req.body || {});
      return res.status(201).json({ success: true, data: dip });
    }
    return res.status(500).json({ success: false, message: 'Error emitiendo diploma.', error: err.message });
  }
}

async function adminRevokeDiploma(req, res) {
  try {
    const diploma = await AcademyDiploma.findByPk(req.params.id);
    if (!diploma) return res.status(404).json({ success: false, message: 'Diploma no encontrado.' });
    await diploma.update({
      revoked: true,
      revokedReason: req.body?.reason || 'Revocado por administración académica',
      revokedAt: new Date()
    });
    await audit(req, 'LMS_REVOKE_DIPLOMA', 'academy_diplomas', diploma.id, { reason: diploma.revokedReason });
    return res.json({ success: true, data: diploma });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error revocando diploma.', error: err.message });
  }
}

async function adminDownloadDiplomaPdf(req, res) {
  try {
    const diploma = await AcademyDiploma.findByPk(req.params.id, {
      include: [{ model: AcademyProgram, as: 'program' }]
    });
    if (!diploma) return res.status(404).json({ success: false, message: 'Diploma no encontrado.' });
    const pdfBuffer = await generateDiplomaPdfBuffer(diploma, diploma.program);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="diploma-${diploma.diplomaCode}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const dip = lmsStore.diplomas.find((d) => d.id === Number(req.params.id));
      if (!dip) return res.status(404).json({ success: false, message: 'Diploma no encontrado.' });
      const pdfBuffer = await generateDiplomaPdfBuffer(dip, lmsStore.programs[0]);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="diploma-${dip.diplomaCode}.pdf"`);
      return res.send(pdfBuffer);
    }
    return res.status(500).json({ success: false, message: 'Error generando PDF del diploma.', error: err.message });
  }
}

// ======================= USER ENDPOINTS =======================
async function userListPrograms(req, res) {
  try {
    const programs = await AcademyProgram.findAll({
      where: { status: 'PUBLISHED' },
      include: [
        { model: AcademyProgramCourse, as: 'programCourses', include: [{ model: AcademyCourse, as: 'course', attributes: ['id', 'title', 'category', 'difficulty', 'estimatedDuration'] }] }
      ],
      order: [['id', 'ASC']]
    });
    return res.json({ success: true, data: programs });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const data = lmsStore.programs.map((p) => ({
        ...p,
        programCourses: p.courseIds.map((cid, i) => ({ courseId: cid, orderIndex: i + 1, course: lmsStore.courses.find((c) => c.id === cid) }))
      }));
      return res.json({ success: true, data });
    }
    return res.status(500).json({ success: false, message: 'Error consultando programas.', error: err.message });
  }
}

async function userGetProgramDetail(req, res) {
  try {
    const evalData = await evaluateProgramEligibility(req.user.id, Number(req.params.id));
    if (!evalData || evalData.program.status !== 'PUBLISHED') {
      return res.status(404).json({ success: false, message: 'Programa no disponible.' });
    }

    let finalExamPublic = null;
    if (evalData.finalExam) {
      const fullExam = await AcademyAssessment.findByPk(evalData.finalExam.id, {
        include: [
          {
            model: AcademyQuestion,
            as: 'questions',
            include: [{ model: AcademyQuestionOption, as: 'options', attributes: ['id', 'optionText', 'orderIndex'] }]
          }
        ]
      });
      finalExamPublic = fullExam;
    }

    return res.json({
      success: true,
      data: {
        program: {
          id: evalData.program.id,
          title: evalData.program.title,
          description: evalData.program.description,
          estimatedHours: evalData.program.estimatedHours,
          passingScore: evalData.program.passingScore,
          diplomaTitle: evalData.program.diplomaTitle,
          generalObjectives: evalData.program.generalObjectives
        },
        enrolled: Boolean(evalData.enrollment),
        overallProgress: evalData.overallProgress,
        courses: evalData.courseProgressList,
        finalExamUnlocked: evalData.finalExamUnlocked,
        finalExamPassed: evalData.finalExamPassed,
        finalExam: evalData.finalExamUnlocked ? finalExamPublic : null,
        missingRequirements: evalData.missingRequirements,
        diploma: evalData.existingDiploma
      }
    });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const prog = lmsStore.programs.find((p) => p.id === Number(req.params.id)) || lmsStore.programs[0];
      const courses = prog.courseIds.map((cid) => {
        const c = getCourseWithTree(cid, true);
        return {
          courseId: c.id,
          title: c.title,
          isSequential: true,
          completed: cid === 1,
          progressPercent: cid === 1 ? 100 : (cid === 3 ? 66 : 0),
          modules: c.modules.map((m, idx) => ({
            id: m.id,
            title: m.title,
            orderIndex: m.orderIndex,
            locked: cid !== 1 && idx > 0,
            lessonsCount: m.lessons.length,
            completedLessonsCount: cid === 1 ? m.lessons.length : 0
          }))
        };
      });
      const dip = lmsStore.diplomas.find((d) => d.userId === req.user.id && d.programId === prog.id && !d.revoked) || null;
      return res.json({
        success: true,
        data: {
          program: prog,
          enrolled: true,
          overallProgress: dip ? 100 : 28,
          courses,
          finalExamUnlocked: true,
          finalExamPassed: Boolean(dip),
          finalExam: lmsStore.assessments[0],
          missingRequirements: [],
          diploma: dip
        }
      });
    }
    return res.status(500).json({ success: false, message: 'Error cargando programa.', error: err.message });
  }
}

async function userEnrollProgram(req, res) {
  try {
    const programId = Number(req.params.id);
    const program = await AcademyProgram.findOne({
      where: { id: programId, status: 'PUBLISHED' },
      include: [{ model: AcademyProgramCourse, as: 'programCourses' }]
    });
    if (!program) return res.status(404).json({ success: false, message: 'Programa no encontrado o no publicado.' });

    const [enrollment, created] = await AcademyProgramEnrollment.findOrCreate({
      where: { userId: req.user.id, programId },
      defaults: { status: 'ACTIVE', progressPercent: 0, enrolledAt: new Date() }
    });

    // Inscribir automáticamente en los cursos del programa
    for (const pc of (program.programCourses || [])) {
      await AcademyEnrollment.findOrCreate({
        where: { userId: req.user.id, courseId: pc.courseId },
        defaults: { status: 'ACTIVE', progressPercent: 0, enrolledAt: new Date(), lastActivityAt: new Date() }
      });
    }

    return res.status(created ? 201 : 200).json({ success: true, data: enrollment });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error inscribiéndose al programa.', error: err.message });
  }
}

async function userSubmitFinalExam(req, res) {
  const tx = await sequelize.transaction();
  try {
    const programId = Number(req.params.id);
    const evalData = await evaluateProgramEligibility(req.user.id, programId);
    if (!evalData || evalData.program.status !== 'PUBLISHED') {
      await tx.rollback();
      return res.status(404).json({ success: false, message: 'Programa no disponible.' });
    }
    if (!evalData.finalExamUnlocked || !evalData.finalExam) {
      await tx.rollback();
      return res.status(403).json({
        success: false,
        message: 'La evaluación final está bloqueada hasta completar todos los cursos obligatorios.',
        missingRequirements: evalData.missingRequirements
      });
    }

    const exam = await AcademyAssessment.findByPk(evalData.finalExam.id, {
      include: [{ model: AcademyQuestion, as: 'questions', include: [{ model: AcademyQuestionOption, as: 'options' }] }],
      transaction: tx
    });

    const prevAttempts = await AcademyAttempt.count({
      where: { userId: req.user.id, assessmentId: exam.id },
      transaction: tx
    });
    if (prevAttempts >= exam.maxAttempts) {
      await tx.rollback();
      return res.status(409).json({ success: false, message: `Máximo de intentos alcanzado (${exam.maxAttempts}).` });
    }

    const answers = req.body?.answers || {};
    let score = 0;
    let maxScore = 0;
    for (const q of (exam.questions || [])) {
      maxScore += q.points;
      const correctIds = (q.options || []).filter((o) => o.isCorrect).map((o) => Number(o.id)).sort();
      const rawAns = answers[q.id] ?? answers[String(q.id)];
      const selectedIds = (Array.isArray(rawAns) ? rawAns : (rawAns !== undefined ? [rawAns] : []))
        .map((v) => Number(v))
        .sort();
      const isRight = correctIds.length > 0 && correctIds.length === selectedIds.length && correctIds.every((v, i) => v === selectedIds[i]);
      if (isRight) score += q.points;
    }

    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    const passed = percentage >= exam.passingScore;

    const attempt = await AcademyAttempt.create({
      userId: req.user.id,
      assessmentId: exam.id,
      score,
      maxScore,
      percentage,
      passed,
      answersJson: answers,
      attemptNumber: prevAttempts + 1,
      submittedAt: new Date()
    }, { transaction: tx });

    let diploma = await AcademyDiploma.findOne({ where: { userId: req.user.id, programId }, transaction: tx });
    if (passed && !diploma) {
      const student = await User.findByPk(req.user.id, { transaction: tx });
      const code = `SLDP-${programId}-${req.user.id}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      diploma = await AcademyDiploma.create({
        userId: req.user.id,
        programId,
        diplomaCode: code,
        title: evalData.program.diplomaTitle,
        studentNameSnapshot: student?.fullName || 'Estudiante SafeLink AI',
        programTitleSnapshot: evalData.program.title,
        hoursSnapshot: evalData.program.estimatedHours,
        requirementsSnapshot: {
          passingScore: exam.passingScore,
          coursesCompleted: evalData.courseProgressList.map((c) => c.title)
        },
        finalExamScore: percentage,
        publicNameConsent: req.body?.publicNameConsent !== false,
        issuedAt: new Date(),
        revoked: false
      }, { transaction: tx });

      await AcademyProgramEnrollment.update(
        { status: 'COMPLETED', progressPercent: 100, completedAt: new Date() },
        { where: { userId: req.user.id, programId }, transaction: tx }
      );
    }

    await tx.commit();
    return res.status(201).json({
      success: true,
      data: { attempt, diploma }
    });
  } catch (err) {
    await tx.rollback();
    return res.status(500).json({ success: false, message: 'Error procesando evaluación final.', error: err.message });
  }
}

async function userListMyDiplomas(req, res) {
  try {
    const diplomas = await AcademyDiploma.findAll({
      where: { userId: req.user.id, revoked: false },
      include: [{ model: AcademyProgram, as: 'program', attributes: ['id', 'title', 'estimatedHours'] }],
      order: [['issuedAt', 'DESC']]
    });
    return res.json({ success: true, data: diplomas });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error consultando diplomas.', error: err.message });
  }
}

async function userDownloadDiplomaPdf(req, res) {
  try {
    const diploma = await AcademyDiploma.findByPk(req.params.id, {
      include: [{ model: AcademyProgram, as: 'program' }]
    });
    if (!diploma || diploma.revoked) {
      return res.status(404).json({ success: false, message: 'Diploma no encontrado o revocado.' });
    }
    if (Number(diploma.userId) !== Number(req.user.id)) {
      return res.status(403).json({ success: false, message: 'No tiene permiso para descargar el diploma de otro usuario.' });
    }

    const pdfBuffer = await generateDiplomaPdfBuffer(diploma, diploma.program);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="diploma-${diploma.diplomaCode}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const dip = lmsStore.diplomas.find((d) => d.id === Number(req.params.id));
      if (!dip) return res.status(404).json({ success: false, message: 'Diploma no encontrado.' });
      const pdfBuffer = await generateDiplomaPdfBuffer(dip, lmsStore.programs[0]);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="diploma-${dip.diplomaCode}.pdf"`);
      return res.send(pdfBuffer);
    }
    return res.status(500).json({ success: false, message: 'Error generando PDF del diploma.', error: err.message });
  }
}

// ======================= PUBLIC VERIFICATION (QR) =======================
async function verifyCertificatePublic(req, res) {
  try {
    const code = String(req.params.code || '').trim();
    const diploma = await AcademyDiploma.findOne({ where: { diplomaCode: code } });
    if (diploma) {
      return res.json({
        success: true,
        type: 'DIPLOMA',
        status: diploma.revoked ? 'Revocado' : 'Válido',
        valid: !diploma.revoked,
        data: {
          code: diploma.diplomaCode,
          programName: diploma.programTitleSnapshot,
          title: diploma.title,
          institution: 'Academia Segura — SafeLink AI',
          issuedAt: diploma.issuedAt,
          hours: diploma.hoursSnapshot,
          studentName: diploma.publicNameConsent ? diploma.studentNameSnapshot : 'Titular reservado por privacidad',
          disclaimer: 'Diploma privado de finalización emitido por SafeLink AI. No constituye título universitario ni acreditación oficial.'
        }
      });
    }

    const cert = await AcademyCertificate.findOne({
      where: { certificateCode: code },
      include: [
        { model: User, as: 'student', attributes: ['fullName'] },
        { model: AcademyCourse, as: 'course', attributes: ['title'] }
      ]
    });
    if (cert) {
      return res.json({
        success: true,
        type: 'CERTIFICATE',
        status: cert.revoked ? 'Revocado' : 'Válido',
        valid: !cert.revoked,
        data: {
          code: cert.certificateCode,
          programName: cert.course?.title,
          title: cert.title,
          institution: 'Academia Segura — SafeLink AI',
          issuedAt: cert.issuedAt,
          studentName: cert.student?.fullName
        }
      });
    }

    return res.status(404).json({
      success: false,
      status: 'No encontrado',
      valid: false,
      message: 'El código de certificación no existe en los registros de Academia Segura.'
    });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const code = String(req.params.code || '').trim();
      const dip = lmsStore.diplomas.find((d) => d.diplomaCode === code);
      if (dip) {
        return res.json({
          success: true,
          type: 'DIPLOMA',
          status: dip.revoked ? 'Revocado' : 'Válido',
          valid: !dip.revoked,
          data: {
            code: dip.diplomaCode,
            programName: dip.programTitleSnapshot,
            title: dip.title,
            institution: 'Academia Segura — SafeLink AI',
            issuedAt: dip.issuedAt,
            hours: dip.hoursSnapshot,
            studentName: dip.studentNameSnapshot,
            disclaimer: 'Diploma privado de finalización emitido por SafeLink AI. No constituye título universitario ni acreditación oficial.'
          }
        });
      }
      return res.status(404).json({ success: false, status: 'No encontrado', valid: false });
    }
    return res.status(500).json({ success: false, message: 'Error verificando certificación.', error: err.message });
  }
}

module.exports = {
  adminListPrograms,
  adminCreateProgram,
  adminUpdateProgram,
  adminReorderModules,
  adminListDiplomas,
  adminListSelectableStudents,
  adminIssueDiploma,
  adminRevokeDiploma,
  adminDownloadDiplomaPdf,
  userListPrograms,
  userGetProgramDetail,
  userEnrollProgram,
  userSubmitFinalExam,
  userListMyDiplomas,
  userDownloadDiplomaPdf,
  verifyCertificatePublic
};
