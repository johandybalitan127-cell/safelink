const crypto = require('crypto');
const { Op } = require('sequelize');
const { store, isDbUnavailableError } = require('../services/demoStore');
const { lmsStore, nextLmsId, getCourseWithTree, saveLmsState } = require('../services/lmsDemoStore');
const {
  User,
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

/**
 * Recalcula progreso real del usuario en un curso desde MySQL y emite certificado si cumple requisitos.
 */
async function recalculateCourseProgressAndCert(userId, courseId) {
  const course = await AcademyCourse.findByPk(courseId, {
    include: [
      {
        model: AcademyModule,
        as: 'modules',
        where: { status: 'PUBLISHED' },
        required: false,
        include: [{ model: AcademyLesson, as: 'lessons', where: { status: 'PUBLISHED' }, required: false }]
      },
      { model: AcademyAssessment, as: 'assessments', where: { status: 'PUBLISHED' }, required: false }
    ]
  });

  if (!course) return null;

  const requiredLessons = [];
  (course.modules || []).forEach((m) => {
    (m.lessons || []).forEach((l) => {
      if (l.isRequired !== false) requiredLessons.push(l.id);
    });
  });

  const completedRows = requiredLessons.length > 0
    ? await UserProgress.findAll({
        where: { userId, lessonId: requiredLessons, completed: true }
      })
    : [];

  const completedSet = new Set(completedRows.map((r) => r.lessonId));
  const lessonsPct = requiredLessons.length > 0
    ? Math.round((completedSet.size / requiredLessons.length) * 100)
    : 100;

  // Verificar evaluaciones del curso
  const assessments = course.assessments || [];
  let allAssessmentsPassed = true;
  if (assessments.length > 0) {
    const passedAttempts = await AcademyAttempt.findAll({
      where: {
        userId,
        assessmentId: assessments.map((a) => a.id),
        passed: true
      }
    });
    const passedIds = new Set(passedAttempts.map((a) => a.assessmentId));
    allAssessmentsPassed = assessments.every((a) => passedIds.has(a.id));
  }

  const courseCompleted = lessonsPct === 100 && allAssessmentsPassed;

  let enrollment = await AcademyEnrollment.findOne({ where: { userId, courseId } });
  if (enrollment) {
    await enrollment.update({
      progressPercent: lessonsPct,
      status: courseCompleted ? 'COMPLETED' : 'ACTIVE',
      completedAt: courseCompleted ? (enrollment.completedAt || new Date()) : null,
      lastActivityAt: new Date()
    });
  }

  let certificate = null;
  if (courseCompleted && course.certificateEnabled) {
    certificate = await AcademyCertificate.findOne({ where: { userId, courseId } });
    if (!certificate) {
      const code = `SLCR-${course.id}-${userId}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      certificate = await AcademyCertificate.create({
        userId,
        courseId,
        certificateCode: code,
        title: course.certificateTitle || `Certificado de Finalización: ${course.title}`,
        issuedAt: new Date(),
        revoked: false
      });
    }
  }

  return { progressPercent: lessonsPct, courseCompleted, certificate };
}

/**
 * GET /api/academy/courses — Solo cursos PUBLISHED
 */
async function listPublishedCourses(req, res) {
  try {
    const { search = '', category = '', difficulty = '' } = req.query;
    const where = { status: 'PUBLISHED' };
    if (category) where.category = category;
    if (difficulty) where.difficulty = difficulty;
    if (search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { shortDescription: { [Op.like]: `%${search}%` } }
      ];
    }

    const courses = await AcademyCourse.findAll({
      where,
      include: [
        {
          model: AcademyModule,
          as: 'modules',
          where: { status: 'PUBLISHED' },
          required: false,
          include: [{ model: AcademyLesson, as: 'lessons', where: { status: 'PUBLISHED' }, required: false, attributes: ['id', 'title', 'durationMinutes', 'contentType'] }]
        }
      ],
      order: [['isFeatured', 'DESC'], ['orderIndex', 'ASC'], ['id', 'DESC']]
    });

    const formatted = courses.map((c) => {
      const mods = c.modules || [];
      const lessonsCount = mods.reduce((acc, m) => acc + (m.lessons ? m.lessons.length : 0), 0);
      return {
        ...c.toJSON(),
        modulesCount: mods.length,
        lessonsCount
      };
    });

    return res.json({ success: true, data: formatted });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const q = String(req.query.search || '').toLowerCase();
      const diff = String(req.query.difficulty || '');
      const data = lmsStore.courses
        .filter((c) => c.status === 'PUBLISHED')
        .filter((c) => (!diff || c.difficulty === diff))
        .filter((c) => (!q || c.title.toLowerCase().includes(q) || c.shortDescription.toLowerCase().includes(q)))
        .map((c) => getCourseWithTree(c.id, true));
      return res.json({ success: true, data });
    }
    return res.status(500).json({ success: false, message: 'Error consultando cursos publicados.', error: err.message });
  }
}

/**
 * GET /api/academy/courses/:id — Bloquea borradores/archivados para usuarios (404)
 * y NUNCA envía isCorrect de las opciones de evaluación antes de entregar.
 */
async function getPublishedCourseDetail(req, res) {
  try {
    const course = await AcademyCourse.findOne({
      where: { id: req.params.id, status: 'PUBLISHED' },
      include: [
        {
          model: AcademyModule,
          as: 'modules',
          where: { status: 'PUBLISHED' },
          required: false,
          include: [
            {
              model: AcademyLesson,
              as: 'lessons',
              where: { status: 'PUBLISHED' },
              required: false
            }
          ]
        },
        {
          model: AcademyAssessment,
          as: 'assessments',
          where: { status: 'PUBLISHED' },
          required: false,
          include: [
            {
              model: AcademyQuestion,
              as: 'questions',
              include: [
                {
                  model: AcademyQuestionOption,
                  as: 'options',
                  // SEGURIDAD: nunca enviar isCorrect al frontend antes de responder
                  attributes: ['id', 'optionText', 'orderIndex']
                }
              ]
            }
          ]
        }
      ],
      order: [
        [{ model: AcademyModule, as: 'modules' }, 'orderIndex', 'ASC'],
        [{ model: AcademyModule, as: 'modules' }, { model: AcademyLesson, as: 'lessons' }, 'orderIndex', 'ASC']
      ]
    });

    if (!course) {
      return res.status(404).json({ success: false, message: 'Curso no disponible o no publicado.' });
    }

    return res.json({ success: true, data: course });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const c = getCourseWithTree(req.params.id, true);
      if (!c || c.status !== 'PUBLISHED') return res.status(404).json({ success: false, message: 'Curso no disponible.' });
      return res.json({ success: true, data: c });
    }
    return res.status(500).json({ success: false, message: 'Error cargando detalle del curso.', error: err.message });
  }
}

/**
 * POST /api/academy/courses/:id/enroll (solo ROLE_USER)
 */
async function enrollInCourse(req, res) {
  try {
    const courseId = Number(req.params.id);
    const course = await AcademyCourse.findOne({ where: { id: courseId, status: 'PUBLISHED' } });
    if (!course) {
      return res.status(404).json({ success: false, message: 'No se puede inscribir en un curso no publicado o inexistente.' });
    }

    const [enrollment, created] = await AcademyEnrollment.findOrCreate({
      where: { userId: req.user.id, courseId },
      defaults: { status: 'ACTIVE', progressPercent: 0, enrolledAt: new Date(), lastActivityAt: new Date() }
    });

    return res.status(created ? 201 : 200).json({
      success: true,
      alreadyEnrolled: !created,
      data: enrollment
    });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const cid = Number(req.params.id);
      const course = lmsStore.courses.find((c) => c.id === cid && c.status === 'PUBLISHED');
      if (!course) {
        return res.status(404).json({ success: false, message: 'No se puede inscribir en un curso no publicado o inexistente.' });
      }
      let en = lmsStore.enrollments.find((e) => e.userId === req.user.id && e.courseId === cid);
      if (!en) {
        en = { id: nextLmsId(lmsStore.enrollments), userId: req.user.id, courseId: cid, status: 'ACTIVE', progressPercent: 0, enrolledAt: new Date().toISOString(), lastActivityAt: new Date().toISOString() };
        lmsStore.enrollments.push(en);
        saveLmsState();
      }
      return res.status(201).json({ success: true, data: en });
    }
    return res.status(500).json({ success: false, message: 'Error al inscribirse en el curso.', error: err.message });
  }
}

/**
 * GET /api/academy/my-courses (solo ROLE_USER)
 */
async function getMyCourses(req, res) {
  try {
    const enrollments = await AcademyEnrollment.findAll({
      where: { userId: req.user.id },
      include: [{ model: AcademyCourse, as: 'course' }],
      order: [['lastActivityAt', 'DESC']]
    });
    return res.json({ success: true, data: enrollments });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const data = lmsStore.enrollments
        .filter((e) => e.userId === req.user.id)
        .map((e) => ({ ...e, course: lmsStore.courses.find((c) => c.id === e.courseId) }));
      return res.json({ success: true, data });
    }
    return res.status(500).json({ success: false, message: 'Error consultando mis cursos.', error: err.message });
  }
}

/**
 * GET /api/academy/my-progress (solo ROLE_USER)
 */
async function getMyProgress(req, res) {
  try {
    const [lessonsProgress, enrollments, certificates] = await Promise.all([
      UserProgress.findAll({ where: { userId: req.user.id } }),
      AcademyEnrollment.findAll({ where: { userId: req.user.id }, include: [{ model: AcademyCourse, as: 'course', attributes: ['id', 'title'] }] }),
      AcademyCertificate.findAll({ where: { userId: req.user.id, revoked: false } })
    ]);
    return res.json({
      success: true,
      data: {
        completedLessonIds: lessonsProgress.filter((l) => l.completed).map((l) => l.lessonId),
        lessonsCompletedCount: lessonsProgress.filter((l) => l.completed).length,
        enrollments,
        certificatesCount: certificates.length
      }
    });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const completed = store.userProgress.filter((p) => p.userId === req.user.id && p.completed);
      return res.json({
        success: true,
        data: {
          completedLessonIds: completed.map((p) => p.lessonId),
          lessonsCompletedCount: completed.length,
          enrollments: lmsStore.enrollments.filter((e) => e.userId === req.user.id),
          certificatesCount: lmsStore.certificates.filter((c) => c.userId === req.user.id && !c.revoked).length
        }
      });
    }
    return res.status(500).json({ success: false, message: 'Error consultando progreso.', error: err.message });
  }
}

/**
 * POST /api/academy/lessons/:id/complete-lms — Deduplicado + recalcula progreso del curso
 */
async function completeLessonLms(req, res) {
  try {
    const lessonId = Number(req.params.id);
    const lesson = await AcademyLesson.findByPk(lessonId, {
      include: [{ model: AcademyModule, as: 'module' }]
    });
    if (!lesson) {
      return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
    }

    const [progress, created] = await UserProgress.findOrCreate({
      where: { userId: req.user.id, lessonId },
      defaults: { completed: true, score: 100, completedAt: new Date() }
    });
    if (!created && !progress.completed) {
      await progress.update({ completed: true, completedAt: new Date() });
    }

    let courseSync = null;
    if (lesson.module?.courseId) {
      courseSync = await recalculateCourseProgressAndCert(req.user.id, lesson.module.courseId);
    }

    return res.json({
      success: true,
      data: { progress, courseSync }
    });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const lessonId = Number(req.params.id);
      const lesson = lmsStore.lessons.find((l) => l.id === lessonId);
      if (!lesson) {
        return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
      }
      const mod = lmsStore.modules.find((m) => m.id === lesson.moduleId);
      let prog = store.userProgress.find((p) => p.userId === req.user.id && p.lessonId === lessonId);
      if (!prog) {
        prog = { id: Date.now(), userId: req.user.id, lessonId, completed: true, score: 100, completedAt: new Date().toISOString() };
        store.userProgress.push(prog);
      } else {
        prog.completed = true;
        prog.completedAt = new Date().toISOString();
      }

      let courseSync = null;
      if (mod?.courseId) {
        const courseModules = lmsStore.modules.filter((m) => m.courseId === mod.courseId).map((m) => m.id);
        const courseLessonIds = lmsStore.lessons.filter((l) => courseModules.includes(l.moduleId)).map((l) => l.id);
        const completedSet = new Set(store.userProgress.filter((p) => p.userId === req.user.id && p.completed).map((p) => p.lessonId));
        const doneCount = courseLessonIds.filter((id) => completedSet.has(id)).length;
        const pct = courseLessonIds.length > 0 ? Math.round((doneCount / courseLessonIds.length) * 100) : 0;

        let en = lmsStore.enrollments.find((e) => e.userId === req.user.id && e.courseId === mod.courseId);
        if (!en) {
          en = { id: nextLmsId(lmsStore.enrollments), userId: req.user.id, courseId: mod.courseId, status: 'ACTIVE', progressPercent: pct, enrolledAt: new Date().toISOString(), lastActivityAt: new Date().toISOString() };
          lmsStore.enrollments.push(en);
        } else {
          en.progressPercent = pct;
          en.status = pct >= 100 ? 'COMPLETED' : 'ACTIVE';
          en.lastActivityAt = new Date().toISOString();
        }
        saveLmsState();
        courseSync = { progressPercent: pct, enrollmentStatus: en.status, certificate: null };
      }
      return res.json({ success: true, data: { progress: prog, courseSync } });
    }
    return res.status(500).json({ success: false, message: 'Error guardando avance de lección.', error: err.message });
  }
}

/**
 * POST /api/academy/assessments/:id/submit — Calificación estrictamente en backend
 */
async function submitAssessment(req, res) {
  try {
    const assessmentId = Number(req.params.id);
    const assessment = await AcademyAssessment.findByPk(assessmentId, {
      include: [
        {
          model: AcademyQuestion,
          as: 'questions',
          include: [{ model: AcademyQuestionOption, as: 'options' }]
        }
      ]
    });
    if (!assessment) {
      return res.status(404).json({ success: false, message: 'Evaluación no encontrada.' });
    }

    const previousAttempts = await AcademyAttempt.count({
      where: { userId: req.user.id, assessmentId }
    });
    if (previousAttempts >= assessment.maxAttempts) {
      return res.status(409).json({
        success: false,
        message: `Ha alcanzado el máximo de intentos permitidos (${assessment.maxAttempts}).`
      });
    }

    const answers = req.body?.answers || {}; // { [questionId]: optionId | [optionIds] }
    let score = 0;
    let maxScore = 0;
    const feedback = [];

    for (const q of (assessment.questions || [])) {
      maxScore += q.points;
      const correctIds = (q.options || []).filter((o) => o.isCorrect).map((o) => Number(o.id)).sort();
      const rawAns = answers[q.id] ?? answers[String(q.id)];
      const selectedIds = (Array.isArray(rawAns) ? rawAns : (rawAns !== undefined ? [rawAns] : []))
        .map((v) => Number(v))
        .sort();

      const isRight =
        correctIds.length > 0 &&
        correctIds.length === selectedIds.length &&
        correctIds.every((val, idx) => val === selectedIds[idx]);

      if (isRight) score += q.points;
      feedback.push({
        questionId: q.id,
        correct: isRight,
        explanation: q.explanation || ''
      });
    }

    const autoPercentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

    const attempt = await AcademyAttempt.create({
      userId: req.user.id,
      assessmentId,
      score: 0,
      maxScore,
      percentage: 0,
      passed: false,
      answersJson: {
        answers,
        reviewStatus: 'PENDING_REVIEW',
        autoScore: score,
        autoPercentage,
        reviewerNotes: '',
        reviewedBy: null,
        reviewedAt: null
      },
      attemptNumber: previousAttempts + 1,
      submittedAt: new Date()
    });

    return res.status(201).json({
      success: true,
      message: 'Quiz enviado correctamente. Queda pendiente de revisión y calificación por el administrador.',
      data: {
        attempt: {
          ...attempt.toJSON(),
          reviewStatus: 'PENDING_REVIEW',
          autoPercentage,
          reviewerNotes: ''
        },
        feedback: [],
        courseSync: null
      }
    });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const assessmentId = Number(req.params.id);
      const assessment = lmsStore.assessments.find((a) => a.id === assessmentId);
      if (!assessment) {
        return res.status(404).json({ success: false, message: 'Evaluación no encontrada.' });
      }
      const prevAttempts = lmsStore.attempts.filter((a) => a.userId === req.user.id && a.assessmentId === assessmentId);
      if (prevAttempts.length >= (assessment.maxAttempts || 3)) {
        return res.status(409).json({
          success: false,
          message: `Ha alcanzado el máximo de intentos permitidos (${assessment.maxAttempts || 3}).`
        });
      }
      const answers = req.body?.answers || {};
      let score = 0;
      let maxScore = 0;
      const feedback = [];
      for (const q of (assessment.questions || [])) {
        const pts = Number(q.points) || 20;
        maxScore += pts;
        const correctIds = (q.options || []).filter((o) => o.isCorrect).map((o) => Number(o.id)).sort();
        const rawAns = answers[q.id] ?? answers[String(q.id)];
        const selectedIds = (Array.isArray(rawAns) ? rawAns : (rawAns !== undefined ? [rawAns] : []))
          .map((v) => Number(v))
          .sort();
        const isRight =
          correctIds.length > 0 &&
          correctIds.length === selectedIds.length &&
          correctIds.every((val, idx) => val === selectedIds[idx]);
        if (isRight) score += pts;
        feedback.push({ questionId: q.id, correct: isRight, explanation: q.explanation || '' });
      }
      const autoPercentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
      const attempt = {
        id: nextLmsId(lmsStore.attempts),
        userId: req.user.id,
        assessmentId,
        score: 0,
        maxScore,
        percentage: 0,
        passed: false,
        autoScore: score,
        autoPercentage,
        reviewStatus: 'PENDING_REVIEW',
        reviewerNotes: '',
        reviewedBy: null,
        reviewedAt: null,
        answersJson: answers,
        attemptNumber: prevAttempts.length + 1,
        submittedAt: new Date().toISOString()
      };
      lmsStore.attempts.unshift(attempt);
      return res.status(201).json({
        success: true,
        message: 'Quiz enviado correctamente. Queda pendiente de revisión y calificación por el administrador.',
        data: { attempt, feedback: [], courseSync: null }
      });
    }
    return res.status(500).json({ success: false, message: 'Error calificando evaluación.', error: err.message });
  }
}

async function getMyResults(req, res) {
  try {
    const attempts = await AcademyAttempt.findAll({
      where: { userId: req.user.id },
      include: [{ model: AcademyAssessment, as: 'assessment', attributes: ['id', 'title', 'passingScore', 'courseId', 'moduleId'] }],
      order: [['submittedAt', 'DESC']]
    });
    const normalized = attempts.map((a) => {
      const json = a.toJSON();
      const meta = json.answersJson && typeof json.answersJson === 'object' ? json.answersJson : {};
      return {
        ...json,
        reviewStatus: meta.reviewStatus || 'GRADED',
        reviewerNotes: meta.reviewerNotes || '',
        reviewedAt: meta.reviewedAt || null
      };
    });
    return res.json({ success: true, data: normalized });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const data = lmsStore.attempts
        .filter((a) => a.userId === req.user.id)
        .map((a) => {
          const ass = lmsStore.assessments.find((x) => x.id === a.assessmentId);
          return {
            ...a,
            reviewStatus: a.reviewStatus || 'PENDING_REVIEW',
            reviewerNotes: a.reviewerNotes || '',
            assessment: ass ? { id: ass.id, title: ass.title, passingScore: ass.passingScore, courseId: ass.courseId, moduleId: ass.moduleId || null } : null
          };
        });
      return res.json({ success: true, data });
    }
    return res.status(500).json({ success: false, message: 'Error consultando resultados.', error: err.message });
  }
}

async function getMyCertificates(req, res) {
  try {
    const certs = await AcademyCertificate.findAll({
      where: { userId: req.user.id, revoked: false },
      include: [{ model: AcademyCourse, as: 'course', attributes: ['id', 'title', 'category', 'difficulty'] }],
      order: [['issuedAt', 'DESC']]
    });
    return res.json({ success: true, data: certs });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      return res.json({ success: true, data: lmsStore.certificates.filter((c) => c.userId === req.user.id && !c.revoked) });
    }
    return res.status(500).json({ success: false, message: 'Error consultando certificados.', error: err.message });
  }
}

async function downloadCertificate(req, res) {
  try {
    const cert = await AcademyCertificate.findByPk(req.params.id, {
      include: [
        { model: User, as: 'student', attributes: ['id', 'fullName'] },
        { model: AcademyCourse, as: 'course', attributes: ['id', 'title', 'instructor'] }
      ]
    });
    if (!cert || cert.revoked) {
      return res.status(404).json({ success: false, message: 'Certificado no encontrado o revocado.' });
    }
    if (Number(cert.userId) !== Number(req.user.id)) {
      return res.status(403).json({ success: false, message: 'No tiene permiso para descargar el certificado de otro usuario.' });
    }

    return res.json({
      success: true,
      data: {
        certificateCode: cert.certificateCode,
        title: cert.title,
        studentName: cert.student?.fullName,
        courseTitle: cert.course?.title,
        instructor: cert.course?.instructor,
        issuedAt: cert.issuedAt,
        disclaimer: 'Certificado educativo emitido por SafeLink AI. No constituye acreditación oficial de entidades gubernamentales o instituciones externas.'
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error generando certificado.', error: err.message });
  }
}

async function verifyCertificateByCode(req, res) {
  try {
    const cert = await AcademyCertificate.findOne({
      where: { certificateCode: req.params.code },
      include: [
        { model: User, as: 'student', attributes: ['fullName'] },
        { model: AcademyCourse, as: 'course', attributes: ['title'] }
      ]
    });
    if (!cert) {
      return res.status(404).json({ success: false, valid: false, message: 'Código de certificado no encontrado.' });
    }
    return res.json({
      success: true,
      valid: !cert.revoked,
      data: {
        certificateCode: cert.certificateCode,
        title: cert.title,
        studentName: cert.student?.fullName,
        courseTitle: cert.course?.title,
        issuedAt: cert.issuedAt,
        revoked: cert.revoked
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error verificando certificado.', error: err.message });
  }
}

module.exports = {
  listPublishedCourses,
  getPublishedCourseDetail,
  enrollInCourse,
  getMyCourses,
  getMyProgress,
  completeLessonLms,
  submitAssessment,
  getMyResults,
  getMyCertificates,
  downloadCertificate,
  verifyCertificateByCode
};
