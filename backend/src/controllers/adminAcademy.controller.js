const {
  sequelize,
  User,
  AnalysisRequest,
  AnalysisResult,
  CommunityAlert,
  SystemAgent,
  AuditLog,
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
const { sanitizeLessonHtml, slugify } = require('../utils/htmlSanitizer');
const { store, isDbUnavailableError } = require('../services/demoStore');
const { lmsStore, nextLmsId, getCourseWithTree, findDemoUser, validateCoursePublishable, saveLmsState } = require('../services/lmsDemoStore');
const { generateModuleWithAI, generateQuizQuestionsWithAI, chatCourseBuilderAgent } = require('../services/academyAiAgent');

async function logAdminAudit(req, action, resourceType, resourceId, details = {}) {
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
    // No bloquear la operación principal si falla auditoría secundaria
  }
}

async function listCourses(req, res) {
  try {
    const courses = await AcademyCourse.findAll({
      include: [
        {
          model: AcademyModule,
          as: 'modules',
          include: [{ model: AcademyLesson, as: 'lessons' }]
        },
        { model: AcademyEnrollment, as: 'enrollments', attributes: ['id', 'status', 'progressPercent'] },
        { model: AcademyAssessment, as: 'assessments', attributes: ['id', 'title', 'passingScore', 'status'] }
      ],
      order: [['orderIndex', 'ASC'], ['id', 'DESC']]
    });

    const data = courses.map((c) => {
      const modules = c.modules || [];
      const lessonsCount = modules.reduce((acc, m) => acc + (m.lessons ? m.lessons.length : 0), 0);
      return {
        ...c.toJSON(),
        modulesCount: modules.length,
        lessonsCount,
        enrollmentsCount: (c.enrollments || []).length
      };
    });

    return res.json({ success: true, data });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const data = lmsStore.courses.map((c) => getCourseWithTree(c.id));
      return res.json({ success: true, data });
    }
    return res.status(500).json({ success: false, message: 'Error listando cursos.', error: err.message });
  }
}

async function getCourseDetail(req, res) {
  try {
    const course = await AcademyCourse.findByPk(req.params.id, {
      include: [
        {
          model: AcademyModule,
          as: 'modules',
          include: [{ model: AcademyLesson, as: 'lessons' }]
        },
        {
          model: AcademyAssessment,
          as: 'assessments',
          include: [
            {
              model: AcademyQuestion,
              as: 'questions',
              include: [{ model: AcademyQuestionOption, as: 'options' }]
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
      return res.status(404).json({ success: false, message: 'Curso no encontrado.' });
    }
    return res.json({ success: true, data: course });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const c = getCourseWithTree(req.params.id);
      if (!c) return res.status(404).json({ success: false, message: 'Curso no encontrado.' });
      return res.json({ success: true, data: c });
    }
    return res.status(500).json({ success: false, message: 'Error consultando curso.', error: err.message });
  }
}

async function createCourse(req, res) {
  try {
    const {
      title,
      shortDescription,
      fullDescription,
      coverImage,
      category,
      difficulty,
      estimatedDuration,
      learningObjectives,
      prerequisites,
      instructor,
      status = 'DRAFT',
      orderIndex = 1,
      isFeatured = false,
      certificateEnabled = true,
      certificateTitle,
      minPassingScore = 70
    } = req.body || {};

    if (!title || !shortDescription) {
      return res.status(400).json({ success: false, message: 'El nombre del curso y la descripción corta son obligatorios.' });
    }

    const baseSlug = slugify(title) || 'curso';
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`;

    const course = await AcademyCourse.create({
      title: String(title).trim(),
      slug: uniqueSlug,
      shortDescription: String(shortDescription).trim(),
      fullDescription: fullDescription ? sanitizeLessonHtml(fullDescription) : null,
      coverImage: coverImage || null,
      category: category || 'Prevención Digital',
      difficulty: ['BASICO', 'INTERMEDIO', 'AVANZADO'].includes(difficulty) ? difficulty : 'BASICO',
      estimatedDuration: estimatedDuration || '30 min',
      learningObjectives: Array.isArray(learningObjectives) ? learningObjectives : [],
      prerequisites: prerequisites || null,
      instructor: instructor || 'Equipo SafeLink AI Costa Rica',
      status: 'DRAFT',
      orderIndex: Number(orderIndex) || 1,
      isFeatured: Boolean(isFeatured),
      publishedAt: null,
      certificateEnabled: Boolean(certificateEnabled),
      certificateTitle: certificateTitle || `Certificado de Finalización: ${String(title).trim()}`,
      minPassingScore: Number(minPassingScore) || 70,
      createdBy: req.user.id
    });

    await logAdminAudit(req, 'LMS_CREATE_COURSE', 'academy_courses', course.id, { title: course.title, status: course.status });
    return res.status(201).json({ success: true, data: course });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const created = {
        id: nextLmsId(lmsStore.courses),
        title: String(req.body.title).trim(),
        slug: `${slugify(req.body.title)}-${Date.now().toString(36)}`,
        shortDescription: String(req.body.shortDescription).trim(),
        category: req.body.category || 'Prevención Digital',
        difficulty: req.body.difficulty || 'BASICO',
        estimatedDuration: req.body.estimatedDuration || '30 min',
        instructor: req.body.instructor || 'Equipo SafeLink AI Costa Rica',
        status: 'DRAFT',
        orderIndex: lmsStore.courses.length + 1,
        certificateEnabled: req.body.certificateEnabled !== false,
        minPassingScore: Number(req.body.minPassingScore) || 80
      };
      lmsStore.courses.push(created);
      saveLmsState();
      return res.status(201).json({ success: true, data: created });
    }
    return res.status(500).json({ success: false, message: 'Error creando curso.', error: err.message });
  }
}

async function updateCourse(req, res) {
  try {
    const course = await AcademyCourse.findByPk(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: 'Curso no encontrado.' });

    const allowed = [
      'title', 'shortDescription', 'fullDescription', 'coverImage', 'category',
      'difficulty', 'estimatedDuration', 'learningObjectives', 'prerequisites',
      'instructor', 'status', 'orderIndex', 'isFeatured', 'certificateEnabled',
      'certificateTitle', 'minPassingScore'
    ];
    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = field === 'fullDescription' ? sanitizeLessonHtml(req.body[field]) : req.body[field];
      }
    });
    if (updates.status === 'PUBLISHED') {
      const fullTree = await AcademyCourse.findByPk(course.id, {
        include: [
          { model: AcademyModule, as: 'modules', include: [{ model: AcademyLesson, as: 'lessons' }] },
          { model: AcademyAssessment, as: 'assessments', include: [{ model: AcademyQuestion, as: 'questions' }] }
        ]
      });
      const check = validateCoursePublishable(fullTree ? fullTree.toJSON() : course.toJSON());
      if (!check.publishable) {
        return res.status(400).json({
          success: false,
          message: `No se puede habilitar el curso todavía. Falta: ${check.missing.join('; ')}.`,
          missingRequirements: check.missing
        });
      }
      if (!course.publishedAt) updates.publishedAt = new Date();
    }

    await course.update(updates);
    await logAdminAudit(req, 'LMS_UPDATE_COURSE', 'academy_courses', course.id, { fields: Object.keys(updates) });
    return res.json({ success: true, data: course });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const c = lmsStore.courses.find((x) => x.id === Number(req.params.id));
      if (!c) return res.status(404).json({ success: false, message: 'Curso no encontrado.' });
      if (req.body?.status === 'PUBLISHED') {
        const tree = getCourseWithTree(c.id);
        const check = validateCoursePublishable(tree);
        if (!check.publishable) {
          return res.status(400).json({
            success: false,
            message: `No se puede habilitar el curso todavía. Falta: ${check.missing.join('; ')}.`,
            missingRequirements: check.missing
          });
        }
      }
      Object.assign(c, req.body || {});
      saveLmsState();
      return res.json({ success: true, data: c });
    }
    return res.status(500).json({ success: false, message: 'Error actualizando curso.', error: err.message });
  }
}

async function publishCourse(req, res) {
  try {
    const course = await AcademyCourse.findByPk(req.params.id, {
      include: [
        { model: AcademyModule, as: 'modules', include: [{ model: AcademyLesson, as: 'lessons' }] },
        { model: AcademyAssessment, as: 'assessments', include: [{ model: AcademyQuestion, as: 'questions' }] }
      ]
    });
    if (!course) return res.status(404).json({ success: false, message: 'Curso no encontrado.' });

    const nextStatus = req.body?.status || 'PUBLISHED';
    if (!['DRAFT', 'PUBLISHED', 'ARCHIVED'].includes(nextStatus)) {
      return res.status(400).json({ success: false, message: 'Estado inválido. Use DRAFT, PUBLISHED o ARCHIVED.' });
    }

    if (nextStatus === 'PUBLISHED') {
      const check = validateCoursePublishable(course.toJSON());
      if (!check.publishable) {
        return res.status(400).json({
          success: false,
          message: `No se puede habilitar el curso todavía. Falta: ${check.missing.join('; ')}.`,
          missingRequirements: check.missing
        });
      }
    }

    await course.update({
      status: nextStatus,
      publishedAt: nextStatus === 'PUBLISHED' ? new Date() : course.publishedAt
    });
    await logAdminAudit(req, `LMS_STATUS_${nextStatus}`, 'academy_courses', course.id, { status: nextStatus });
    return res.json({ success: true, data: course });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const c = lmsStore.courses.find((x) => x.id === Number(req.params.id));
      if (!c) return res.status(404).json({ success: false, message: 'Curso no encontrado.' });
      const nextStatus = req.body?.status || 'PUBLISHED';
      if (nextStatus === 'PUBLISHED') {
        const tree = getCourseWithTree(c.id);
        const check = validateCoursePublishable(tree);
        if (!check.publishable) {
          return res.status(400).json({
            success: false,
            message: `No se puede habilitar el curso todavía. Falta: ${check.missing.join('; ')}.`,
            missingRequirements: check.missing
          });
        }
      }
      c.status = nextStatus;
      saveLmsState();
      return res.json({ success: true, data: c });
    }
    return res.status(500).json({ success: false, message: 'Error cambiando estado del curso.', error: err.message });
  }
}

async function duplicateCourse(req, res) {
  try {
    const original = await AcademyCourse.findByPk(req.params.id, {
      include: [{ model: AcademyModule, as: 'modules', include: [{ model: AcademyLesson, as: 'lessons' }] }]
    });
    if (!original) return res.status(404).json({ success: false, message: 'Curso no encontrado.' });

    const copy = await AcademyCourse.create({
      title: `${original.title} (Copia)`,
      slug: `${slugify(original.title)}-copia-${Date.now().toString(36)}`,
      shortDescription: original.shortDescription,
      fullDescription: original.fullDescription,
      coverImage: original.coverImage,
      category: original.category,
      difficulty: original.difficulty,
      estimatedDuration: original.estimatedDuration,
      learningObjectives: original.learningObjectives,
      prerequisites: original.prerequisites,
      instructor: original.instructor,
      status: 'DRAFT',
      orderIndex: original.orderIndex + 1,
      isFeatured: false,
      certificateEnabled: original.certificateEnabled,
      certificateTitle: original.certificateTitle,
      minPassingScore: original.minPassingScore,
      createdBy: req.user.id
    });

    for (const mod of (original.modules || [])) {
      const newMod = await AcademyModule.create({
        courseId: copy.id,
        title: mod.title,
        slug: `${slugify(mod.title)}-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`,
        description: mod.description,
        icon: mod.icon,
        durationMinutes: mod.durationMinutes,
        objectives: mod.objectives,
        status: 'DRAFT',
        orderIndex: mod.orderIndex,
        isPublished: false
      });
      for (const les of (mod.lessons || [])) {
        await AcademyLesson.create({
          moduleId: newMod.id,
          title: les.title,
          description: les.description,
          contentType: les.contentType,
          contentHtml: les.contentHtml,
          videoUrl: les.videoUrl,
          resourceUrl: les.resourceUrl,
          interactiveQuiz: les.interactiveQuiz || [],
          crCaseStudy: les.crCaseStudy,
          durationMinutes: les.durationMinutes,
          status: 'DRAFT',
          isRequired: les.isRequired,
          orderIndex: les.orderIndex
        });
      }
    }

    await logAdminAudit(req, 'LMS_DUPLICATE_COURSE', 'academy_courses', copy.id, { sourceId: original.id });
    return res.status(201).json({ success: true, data: copy });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const orig = lmsStore.courses.find((x) => x.id === Number(req.params.id));
      if (!orig) return res.status(404).json({ success: false, message: 'Curso no encontrado.' });
      const copy = { ...orig, id: nextLmsId(lmsStore.courses), title: `${orig.title} (Copia)`, slug: `${orig.slug}-copia-${Date.now().toString(36)}`, status: 'DRAFT' };
      lmsStore.courses.push(copy);
      return res.status(201).json({ success: true, data: copy });
    }
    return res.status(500).json({ success: false, message: 'Error duplicando curso.', error: err.message });
  }
}

async function deleteCourse(req, res) {
  try {
    const course = await AcademyCourse.findByPk(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: 'Curso no encontrado.' });

    const enrollments = await AcademyEnrollment.count({ where: { courseId: course.id } });
    const certs = await AcademyCertificate.count({ where: { courseId: course.id } });

    if (enrollments > 0 || certs > 0) {
      await course.update({ status: 'ARCHIVED' });
      await logAdminAudit(req, 'LMS_ARCHIVE_COURSE', 'academy_courses', course.id, { reason: 'Registros académicos existentes' });
      return res.json({
        success: true,
        archived: true,
        message: 'El curso tiene historial académico asociado; fue archivado lógicamente para conservar registros.',
        data: course
      });
    }

    await course.destroy();
    await logAdminAudit(req, 'LMS_DELETE_COURSE', 'academy_courses', req.params.id, {});
    return res.json({ success: true, deleted: true });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const idx = lmsStore.courses.findIndex((x) => x.id === Number(req.params.id));
      if (idx === -1) return res.status(404).json({ success: false, message: 'Curso no encontrado.' });
      lmsStore.courses.splice(idx, 1);
      return res.json({ success: true, deleted: true });
    }
    return res.status(500).json({ success: false, message: 'Error eliminando curso.', error: err.message });
  }
}

// --- MÓDULOS ---
async function createModule(req, res) {
  try {
    const courseId = Number(req.params.id);
    const course = await AcademyCourse.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'No se puede crear un módulo para un curso inexistente.' });
    }

    const { title, description, durationMinutes = 15, objectives = '', orderIndex = 1, status = 'PUBLISHED' } = req.body || {};
    if (!title || !description) {
      return res.status(400).json({ success: false, message: 'Nombre y descripción del módulo son obligatorios.' });
    }

    const mod = await AcademyModule.create({
      courseId,
      title: String(title).trim(),
      slug: `${slugify(title)}-${Date.now().toString(36)}`,
      description: String(description).trim(),
      durationMinutes: Number(durationMinutes) || 15,
      objectives,
      status: ['DRAFT', 'PUBLISHED', 'ARCHIVED'].includes(status) ? status : 'PUBLISHED',
      orderIndex: Number(orderIndex) || 1,
      isPublished: status === 'PUBLISHED'
    });

    await logAdminAudit(req, 'LMS_CREATE_MODULE', 'academy_modules', mod.id, { courseId, title: mod.title });
    return res.status(201).json({ success: true, data: mod });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const mod = {
        id: nextLmsId(lmsStore.modules),
        courseId: Number(req.params.id),
        title: String(req.body?.title || '').trim(),
        description: String(req.body?.description || '').trim(),
        durationMinutes: Number(req.body?.durationMinutes) || 15,
        orderIndex: Number(req.body?.orderIndex) || (lmsStore.modules.filter((m) => m.courseId === Number(req.params.id)).length + 1),
        status: req.body?.status || 'PUBLISHED'
      };
      lmsStore.modules.push(mod);
      saveLmsState();
      return res.status(201).json({ success: true, data: mod });
    }
    return res.status(500).json({ success: false, message: 'Error creando módulo.', error: err.message });
  }
}

async function updateModule(req, res) {
  try {
    const mod = await AcademyModule.findByPk(req.params.id);
    if (!mod) return res.status(404).json({ success: false, message: 'Módulo no encontrado.' });

    const updates = {};
    ['title', 'description', 'durationMinutes', 'objectives', 'orderIndex', 'status'].forEach((f) => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });
    if (updates.status !== undefined) {
      updates.isPublished = updates.status === 'PUBLISHED';
    }
    await mod.update(updates);
    await logAdminAudit(req, 'LMS_UPDATE_MODULE', 'academy_modules', mod.id, updates);
    return res.json({ success: true, data: mod });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const mod = lmsStore.modules.find((m) => m.id === Number(req.params.id));
      if (!mod) return res.status(404).json({ success: false, message: 'Módulo no encontrado.' });
      ['title', 'description', 'durationMinutes', 'objectives', 'orderIndex', 'status'].forEach((f) => {
        if (req.body[f] !== undefined) mod[f] = req.body[f];
      });
      saveLmsState();
      return res.json({ success: true, data: mod });
    }
    return res.status(500).json({ success: false, message: 'Error actualizando módulo.', error: err.message });
  }
}

async function deleteModule(req, res) {
  try {
    const mod = await AcademyModule.findByPk(req.params.id);
    if (!mod) return res.status(404).json({ success: false, message: 'Módulo no encontrado.' });
    await mod.destroy();
    await logAdminAudit(req, 'LMS_DELETE_MODULE', 'academy_modules', req.params.id, {});
    return res.json({ success: true, deleted: true });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const mid = Number(req.params.id);
      const idx = lmsStore.modules.findIndex((m) => m.id === mid);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Módulo no encontrado.' });
      lmsStore.modules.splice(idx, 1);
      lmsStore.lessons = lmsStore.lessons.filter((l) => l.moduleId !== mid);
      lmsStore.assessments = lmsStore.assessments.filter((a) => a.moduleId !== mid);
      saveLmsState();
      return res.json({ success: true, deleted: true });
    }
    return res.status(500).json({ success: false, message: 'Error eliminando módulo.', error: err.message });
  }
}

// --- LECCIONES ---
async function createLesson(req, res) {
  try {
    const moduleId = Number(req.params.id);
    const mod = await AcademyModule.findByPk(moduleId);
    if (!mod) return res.status(404).json({ success: false, message: 'Módulo asociado no encontrado.' });

    const {
      title,
      description = '',
      contentType = 'TEXT',
      contentHtml = '',
      videoUrl = null,
      resourceUrl = null,
      crCaseStudy = null,
      durationMinutes = 10,
      orderIndex = 1,
      status = 'PUBLISHED',
      isRequired = true
    } = req.body || {};

    if (!title) {
      return res.status(400).json({ success: false, message: 'El título de la lección es obligatorio.' });
    }

    const lesson = await AcademyLesson.create({
      moduleId,
      title: String(title).trim(),
      description: String(description || '').slice(0, 500),
      contentType,
      contentHtml: sanitizeLessonHtml(contentHtml || `<p>${title}</p>`),
      videoUrl: videoUrl || null,
      resourceUrl: resourceUrl || null,
      interactiveQuiz: [],
      crCaseStudy,
      durationMinutes: Number(durationMinutes) || 10,
      status,
      isRequired: Boolean(isRequired),
      orderIndex: Number(orderIndex) || 1
    });

    await logAdminAudit(req, 'LMS_CREATE_LESSON', 'academy_lessons', lesson.id, { moduleId, contentType });
    return res.status(201).json({ success: true, data: lesson });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const lesson = {
        id: nextLmsId(lmsStore.lessons),
        moduleId: Number(req.params.id),
        title: String(req.body?.title || '').trim(),
        description: String(req.body?.description || ''),
        contentType: req.body?.contentType || 'TEXT',
        contentHtml: sanitizeLessonHtml(req.body?.contentHtml || `<p>${req.body?.title || ''}</p>`),
        videoUrl: req.body?.videoUrl || null,
        durationMinutes: Number(req.body?.durationMinutes) || 10,
        orderIndex: lmsStore.lessons.filter((l) => l.moduleId === Number(req.params.id)).length + 1,
        status: 'PUBLISHED',
        isRequired: true
      };
      lmsStore.lessons.push(lesson);
      saveLmsState();
      return res.status(201).json({ success: true, data: lesson });
    }
    return res.status(500).json({ success: false, message: 'Error creando lección.', error: err.message });
  }
}

async function updateLesson(req, res) {
  try {
    const lesson = await AcademyLesson.findByPk(req.params.id);
    if (!lesson) return res.status(404).json({ success: false, message: 'Lección no encontrada.' });

    const updates = {};
    ['title', 'description', 'contentType', 'contentHtml', 'videoUrl', 'resourceUrl', 'crCaseStudy', 'durationMinutes', 'orderIndex', 'status', 'isRequired'].forEach((f) => {
      if (req.body[f] !== undefined) {
        updates[f] = f === 'contentHtml' ? sanitizeLessonHtml(req.body[f]) : req.body[f];
      }
    });
    await lesson.update(updates);
    await logAdminAudit(req, 'LMS_UPDATE_LESSON', 'academy_lessons', lesson.id, { fields: Object.keys(updates) });
    return res.json({ success: true, data: lesson });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const les = lmsStore.lessons.find((l) => l.id === Number(req.params.id));
      if (!les) return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
      ['title', 'description', 'contentType', 'contentHtml', 'videoUrl', 'resourceUrl', 'durationMinutes', 'orderIndex', 'status', 'isRequired'].forEach((f) => {
        if (req.body[f] !== undefined) {
          les[f] = f === 'contentHtml' ? sanitizeLessonHtml(req.body[f]) : req.body[f];
        }
      });
      saveLmsState();
      return res.json({ success: true, data: les });
    }
    return res.status(500).json({ success: false, message: 'Error actualizando lección.', error: err.message });
  }
}

async function deleteLesson(req, res) {
  try {
    const lesson = await AcademyLesson.findByPk(req.params.id);
    if (!lesson) return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
    await lesson.destroy();
    await logAdminAudit(req, 'LMS_DELETE_LESSON', 'academy_lessons', req.params.id, {});
    return res.json({ success: true, deleted: true });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const idx = lmsStore.lessons.findIndex((l) => l.id === Number(req.params.id));
      if (idx === -1) return res.status(404).json({ success: false, message: 'Lección no encontrada.' });
      lmsStore.lessons.splice(idx, 1);
      saveLmsState();
      return res.json({ success: true, deleted: true });
    }
    return res.status(500).json({ success: false, message: 'Error eliminando lección.', error: err.message });
  }
}

// --- VIDEOS MP4 ---
async function uploadVideo(req, res) {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Debe adjuntar un archivo de video MP4 válido.' });
  }
  const publicPath = `/uploads/videos/${req.file.filename}`;
  await logAdminAudit(req, 'LMS_UPLOAD_VIDEO', 'academy_videos', req.file.filename, { sizeBytes: req.file.size });
  return res.status(201).json({
    success: true,
    data: {
      fileName: req.file.filename,
      originalName: req.file.originalname,
      sizeBytes: req.file.size,
      videoUrl: publicPath
    }
  });
}

// --- EVALUACIONES ---
async function createAssessment(req, res) {
  let tx = null;
  try {
    tx = await sequelize.transaction();
    const {
      courseId,
      moduleId = null,
      title,
      description = '',
      passingScore = 70,
      maxAttempts = 3,
      timeLimitMinutes = null,
      questions = []
    } = req.body || {};

    if (!courseId || !title || !Array.isArray(questions) || questions.length === 0) {
      await tx.rollback();
      return res.status(400).json({ success: false, message: 'courseId, title y al menos una pregunta son obligatorios.' });
    }

    const assessment = await AcademyAssessment.create({
      courseId: Number(courseId),
      moduleId: moduleId ? Number(moduleId) : null,
      title: String(title).trim(),
      description,
      passingScore: Number(passingScore) || 70,
      maxAttempts: Number(maxAttempts) || 3,
      timeLimitMinutes: timeLimitMinutes ? Number(timeLimitMinutes) : null,
      status: 'PUBLISHED'
    }, { transaction: tx });

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const createdQ = await AcademyQuestion.create({
        assessmentId: assessment.id,
        questionText: String(q.questionText || '').trim(),
        questionType: q.questionType || 'SINGLE_CHOICE',
        points: Number(q.points) || 10,
        explanation: q.explanation || '',
        orderIndex: i + 1
      }, { transaction: tx });

      const opts = Array.isArray(q.options) ? q.options : [];
      for (let j = 0; j < opts.length; j++) {
        await AcademyQuestionOption.create({
          questionId: createdQ.id,
          optionText: String(opts[j].optionText || '').trim(),
          isCorrect: Boolean(opts[j].isCorrect),
          orderIndex: j + 1
        }, { transaction: tx });
      }
    }

    await tx.commit();
    await logAdminAudit(req, 'LMS_CREATE_ASSESSMENT', 'academy_assessments', assessment.id, { courseId, questionsCount: questions.length });

    const full = await AcademyAssessment.findByPk(assessment.id, {
      include: [{ model: AcademyQuestion, as: 'questions', include: [{ model: AcademyQuestionOption, as: 'options' }] }]
    });
    return res.status(201).json({ success: true, data: full });
  } catch (err) {
    if (tx) await tx.rollback().catch(() => {});
    if (isDbUnavailableError(err)) {
      const assessment = {
        id: nextLmsId(lmsStore.assessments),
        courseId: Number(req.body?.courseId),
        moduleId: req.body?.moduleId ? Number(req.body.moduleId) : null,
        isFinalExam: false,
        title: String(req.body?.title || '').trim(),
        passingScore: Number(req.body?.passingScore) || 80,
        maxAttempts: Number(req.body?.maxAttempts) || 3,
        status: 'PUBLISHED',
        questions: (req.body?.questions || []).map((q, qi) => ({
          id: Date.now() + qi,
          questionText: q.questionText,
          questionType: q.questionType || 'SINGLE_CHOICE',
          points: Number(q.points) || 100,
          explanation: q.explanation || '',
          options: (q.options || []).map((o, oi) => ({ id: Date.now() + qi * 10 + oi + 1, optionText: o.optionText, isCorrect: Boolean(o.isCorrect), orderIndex: oi + 1 }))
        }))
      };
      lmsStore.assessments.push(assessment);
      saveLmsState();
      return res.status(201).json({ success: true, data: assessment });
    }
    return res.status(500).json({ success: false, message: 'Error creando evaluación.', error: err.message });
  }
}

// --- ESTUDIANTES, ESTADÍSTICAS Y CERTIFICADOS ---
async function listStudents(req, res) {
  try {
    const enrollments = await AcademyEnrollment.findAll({
      include: [
        { model: User, as: 'student', attributes: ['id', 'fullName', 'email'] },
        { model: AcademyCourse, as: 'course', attributes: ['id', 'title', 'status'] }
      ],
      order: [['lastActivityAt', 'DESC']]
    });

    const attempts = await AcademyAttempt.findAll();
    const certs = await AcademyCertificate.findAll();

    const data = enrollments.map((en) => {
      const userCert = certs.find((c) => c.userId === en.userId && c.courseId === en.courseId && !c.revoked);
      const userAttempts = attempts.filter((a) => a.userId === en.userId);
      return {
        enrollmentId: en.id,
        student: en.student,
        course: en.course,
        status: en.status,
        progressPercent: en.progressPercent,
        enrolledAt: en.enrolledAt,
        completedAt: en.completedAt,
        lastActivityAt: en.lastActivityAt,
        attemptsCount: userAttempts.length,
        certificateCode: userCert ? userCert.certificateCode : null
      };
    });

    return res.json({ success: true, data });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const data = lmsStore.enrollments.map((en) => {
        const student = findDemoUser(en.userId);
        const course = lmsStore.courses.find((c) => c.id === en.courseId);
        const dip = lmsStore.diplomas.find((d) => d.userId === en.userId && !d.revoked);
        return {
          enrollmentId: en.id,
          student,
          course,
          status: en.status,
          progressPercent: en.progressPercent,
          enrolledAt: en.enrolledAt,
          lastActivityAt: en.lastActivityAt,
          attemptsCount: lmsStore.attempts.filter((a) => a.userId === en.userId).length,
          certificateCode: dip ? dip.diplomaCode : null
        };
      });
      return res.json({ success: true, data });
    }
    return res.status(500).json({ success: false, message: 'Error consultando estudiantes.', error: err.message });
  }
}

async function getStatistics(req, res) {
  try {
    const [
      totalUsers,
      activeUsers,
      totalAnalyses,
      threatsDetected,
      publishedCourses,
      draftCourses,
      archivedCourses,
      totalEnrollments,
      completedLessons,
      issuedCertificates,
      activeAlerts,
      activeAgents
    ] = await Promise.all([
      User.count(),
      User.count({ where: { isActive: true } }),
      AnalysisRequest.count(),
      AnalysisResult.count({ where: { verdict: ['POSIBLE_RIESGO', 'ALTO_RIESGO'] } }),
      AcademyCourse.count({ where: { status: 'PUBLISHED' } }),
      AcademyCourse.count({ where: { status: 'DRAFT' } }),
      AcademyCourse.count({ where: { status: 'ARCHIVED' } }),
      AcademyEnrollment.count(),
      UserProgress.count({ where: { completed: true } }),
      AcademyCertificate.count({ where: { revoked: false } }),
      CommunityAlert.count({ where: { isActive: true } }),
      SystemAgent.count({ where: { status: 'ACTIVO' } })
    ]);

    return res.json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        totalAnalyses,
        threatsDetected,
        publishedCourses,
        draftCourses,
        archivedCourses,
        totalEnrollments,
        completedLessons,
        issuedCertificates,
        activeAlerts,
        activeAgents
      }
    });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const analysesList = Array.isArray(store.analyses) ? store.analyses : [];
      const progressList = Array.isArray(store.userProgress) ? store.userProgress : [];
      const alertsList = Array.isArray(store.communityAlerts) ? store.communityAlerts : [];
      const agentsList = Array.isArray(store.systemAgents) ? store.systemAgents : [];
      return res.json({
        success: true,
        data: {
          totalUsers: (store.users || []).length,
          activeUsers: (store.users || []).filter((u) => u.isActive).length,
          totalAnalyses: analysesList.length,
          threatsDetected: analysesList.filter((r) => r.verdict !== 'SEGURO').length,
          publishedCourses: lmsStore.courses.filter((c) => c.status === 'PUBLISHED').length,
          draftCourses: lmsStore.courses.filter((c) => c.status === 'DRAFT').length,
          archivedCourses: lmsStore.courses.filter((c) => c.status === 'ARCHIVED').length,
          totalEnrollments: lmsStore.enrollments.length,
          completedLessons: progressList.filter((p) => p.completed).length,
          issuedCertificates: lmsStore.diplomas.filter((d) => !d.revoked).length + lmsStore.certificates.filter((c) => !c.revoked).length,
          activeAlerts: alertsList.length,
          activeAgents: agentsList.length
        }
      });
    }
    return res.status(500).json({ success: false, message: 'Error calculando estadísticas.', error: err.message });
  }
}

async function listCertificates(req, res) {
  try {
    const certs = await AcademyCertificate.findAll({
      include: [
        { model: User, as: 'student', attributes: ['id', 'fullName', 'email'] },
        { model: AcademyCourse, as: 'course', attributes: ['id', 'title'] }
      ],
      order: [['issuedAt', 'DESC']]
    });
    return res.json({ success: true, data: certs });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      return res.json({ success: true, data: lmsStore.certificates });
    }
    return res.status(500).json({ success: false, message: 'Error listando certificados.', error: err.message });
  }
}

async function revokeCertificate(req, res) {
  try {
    const cert = await AcademyCertificate.findByPk(req.params.id);
    if (!cert) return res.status(404).json({ success: false, message: 'Certificado no encontrado.' });
    await cert.update({
      revoked: true,
      revokedReason: req.body?.reason || 'Revocado por administración',
      revokedAt: new Date()
    });
    await logAdminAudit(req, 'LMS_REVOKE_CERTIFICATE', 'academy_certificates', cert.id, { reason: cert.revokedReason });
    return res.json({ success: true, data: cert });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error revocando certificado.', error: err.message });
  }
}

// --- REVISIÓN Y CALIFICACIÓN DE QUIZZES POR EL ADMINISTRADOR ---
function buildQuestionReviewDetail(assessment, rawAnswers) {
  const answersMap = rawAnswers && rawAnswers.answers ? rawAnswers.answers : (rawAnswers || {});
  return (assessment?.questions || []).map((q) => {
    const selectedId = Number(answersMap[q.id] ?? answersMap[String(q.id)]);
    const opts = q.options || [];
    const selectedOpt = opts.find((o) => Number(o.id) === selectedId);
    const correctOpt = opts.find((o) => Boolean(o.isCorrect));
    return {
      questionId: q.id,
      questionText: q.questionText,
      selectedOptionText: selectedOpt ? selectedOpt.optionText : 'Sin responder',
      correctOptionText: correctOpt ? correctOpt.optionText : '',
      isCorrect: Boolean(selectedOpt && correctOpt && Number(selectedOpt.id) === Number(correctOpt.id)),
      explanation: q.explanation || ''
    };
  });
}

async function listQuizAttempts(req, res) {
  try {
    const attempts = await AcademyAttempt.findAll({
      include: [
        { model: User, as: 'student', attributes: ['id', 'fullName', 'email'] },
        {
          model: AcademyAssessment,
          as: 'assessment',
          include: [
            {
              model: AcademyQuestion,
              as: 'questions',
              include: [{ model: AcademyQuestionOption, as: 'options' }]
            }
          ]
        }
      ],
      order: [['submittedAt', 'DESC']]
    });

    const data = attempts.map((a) => {
      const json = a.toJSON();
      const meta = json.answersJson && typeof json.answersJson === 'object' ? json.answersJson : {};
      const details = buildQuestionReviewDetail(json.assessment, meta);
      const correctCount = details.filter((d) => d.isCorrect).length;
      const autoPct = meta.autoPercentage !== undefined
        ? meta.autoPercentage
        : (details.length > 0 ? Math.round((correctCount / details.length) * 100) : json.percentage);
      return {
        id: json.id,
        userId: json.userId,
        assessmentId: json.assessmentId,
        student: json.student,
        assessment: json.assessment
          ? { id: json.assessment.id, title: json.assessment.title, passingScore: json.assessment.passingScore, courseId: json.assessment.courseId, moduleId: json.assessment.moduleId }
          : null,
        attemptNumber: json.attemptNumber,
        submittedAt: json.submittedAt,
        percentage: json.percentage,
        passed: json.passed,
        autoPercentage: autoPct,
        correctCount,
        totalQuestions: details.length,
        reviewStatus: meta.reviewStatus || 'GRADED',
        reviewerNotes: meta.reviewerNotes || '',
        reviewedAt: meta.reviewedAt || null,
        details
      };
    });

    return res.json({ success: true, data });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const data = lmsStore.attempts.map((a) => {
        const ass = lmsStore.assessments.find((x) => x.id === a.assessmentId);
        const student = findDemoUser(a.userId);
        const details = buildQuestionReviewDetail(ass, a.answersJson);
        const correctCount = details.filter((d) => d.isCorrect).length;
        const autoPct = a.autoPercentage !== undefined
          ? a.autoPercentage
          : (details.length > 0 ? Math.round((correctCount / details.length) * 100) : a.percentage);
        return {
          id: a.id,
          userId: a.userId,
          assessmentId: a.assessmentId,
          student: { id: student.id, fullName: student.fullName, email: student.email },
          assessment: ass
            ? { id: ass.id, title: ass.title, passingScore: ass.passingScore, courseId: ass.courseId, moduleId: ass.moduleId || null }
            : null,
          attemptNumber: a.attemptNumber || 1,
          submittedAt: a.submittedAt,
          percentage: a.percentage,
          passed: Boolean(a.passed),
          autoPercentage: autoPct,
          correctCount,
          totalQuestions: details.length,
          reviewStatus: a.reviewStatus || 'PENDING_REVIEW',
          reviewerNotes: a.reviewerNotes || '',
          reviewedAt: a.reviewedAt || null,
          details
        };
      });
      return res.json({ success: true, data });
    }
    return res.status(500).json({ success: false, message: 'Error listando quizzes enviados.', error: err.message });
  }
}

async function gradeQuizAttempt(req, res) {
  try {
    const attemptId = Number(req.params.id);
    const { percentage, passed, reviewerNotes = '' } = req.body || {};
    const finalPct = Math.max(0, Math.min(100, Number(percentage)));
    if (Number.isNaN(finalPct)) {
      return res.status(400).json({ success: false, message: 'Debes indicar una calificación numérica válida (0 a 100).' });
    }
    const finalPassed = typeof passed === 'boolean' ? passed : finalPct >= 80;

    const attempt = await AcademyAttempt.findByPk(attemptId);
    if (!attempt) {
      return res.status(404).json({ success: false, message: 'Intento de quiz no encontrado.' });
    }

    const prevMeta = attempt.answersJson && typeof attempt.answersJson === 'object' ? attempt.answersJson : {};
    const nextMeta = {
      ...prevMeta,
      reviewStatus: 'GRADED',
      reviewerNotes: String(reviewerNotes || '').slice(0, 500),
      reviewedBy: req.user.id,
      reviewedAt: new Date().toISOString()
    };

    await attempt.update({
      percentage: finalPct,
      score: Math.round((finalPct / 100) * (attempt.maxScore || 100)),
      passed: finalPassed,
      answersJson: nextMeta
    });

    await logAdminAudit(req, 'LMS_GRADE_ATTEMPT', 'academy_attempts', attempt.id, {
      percentage: finalPct,
      passed: finalPassed,
      reviewerNotes: nextMeta.reviewerNotes
    });

    return res.json({
      success: true,
      message: finalPassed ? 'Quiz calificado como APROBADO.' : 'Quiz calificado como REPROBADO.',
      data: {
        ...attempt.toJSON(),
        reviewStatus: 'GRADED',
        reviewerNotes: nextMeta.reviewerNotes,
        reviewedAt: nextMeta.reviewedAt
      }
    });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const attemptId = Number(req.params.id);
      const { percentage, passed, reviewerNotes = '' } = req.body || {};
      const finalPct = Math.max(0, Math.min(100, Number(percentage)));
      if (Number.isNaN(finalPct)) {
        return res.status(400).json({ success: false, message: 'Debes indicar una calificación numérica válida (0 a 100).' });
      }
      const attempt = lmsStore.attempts.find((a) => a.id === attemptId);
      if (!attempt) {
        return res.status(404).json({ success: false, message: 'Intento de quiz no encontrado.' });
      }
      const finalPassed = typeof passed === 'boolean' ? passed : finalPct >= 80;
      attempt.percentage = finalPct;
      attempt.score = Math.round((finalPct / 100) * (attempt.maxScore || 100));
      attempt.passed = finalPassed;
      attempt.reviewStatus = 'GRADED';
      attempt.reviewerNotes = String(reviewerNotes || '').slice(0, 500);
      attempt.reviewedBy = req.user.id;
      attempt.reviewedAt = new Date().toISOString();
      return res.json({
        success: true,
        message: finalPassed ? 'Quiz calificado como APROBADO.' : 'Quiz calificado como REPROBADO.',
        data: attempt
      });
    }
    return res.status(500).json({ success: false, message: 'Error calificando quiz.', error: err.message });
  }
}

// --- AGENTE IA CREADOR AUTOMÁTICO DE MÓDULOS, LECCIONES Y QUIZZES (DeepSeek API) ---
async function aiGenerateModule(req, res) {
  try {
    const courseId = Number(req.params.id);
    const {
      topic,
      instructions = '',
      lessonsCount = 2,
      questionsCount = 5
    } = req.body || {};

    if (!topic || !String(topic).trim()) {
      return res.status(400).json({ success: false, message: 'Escribe el tema o indicación para que el agente IA cree el módulo.' });
    }

    let courseTitle = 'Academia Segura SafeLink AI';
    let existingModules = [];
    let useDemoFallback = false;

    try {
      const course = await AcademyCourse.findByPk(courseId, {
        include: [{ model: AcademyModule, as: 'modules' }]
      });
      if (!course) {
        return res.status(404).json({ success: false, message: 'Curso no encontrado.' });
      }
      courseTitle = course.title;
      existingModules = (course.modules || []).map((m) => m.title);
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
      useDemoFallback = true;
      const demoCourse = getCourseWithTree(courseId);
      if (!demoCourse) {
        return res.status(404).json({ success: false, message: 'Curso no encontrado.' });
      }
      courseTitle = demoCourse.title;
      existingModules = (demoCourse.modules || []).map((m) => m.title);
    }

    const generated = await generateModuleWithAI({
      courseTitle,
      topic: String(topic).trim(),
      instructions: String(instructions || '').trim(),
      existingModules,
      lessonsCount,
      questionsCount
    });

    const normalizeKey = (s) =>
      String(s || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/^modulo\s*\d+\s*[:.-]?\s*/i, '')
        .trim();
    const existingKeys = new Set(existingModules.map(normalizeKey));
    if (existingKeys.has(normalizeKey(generated.moduleTitle))) {
      return res.status(409).json({
        success: false,
        message: `El módulo "${generated.moduleTitle}" ya existe en este curso. Indica un subtema diferente para no duplicar módulos.`
      });
    }

    if (useDemoFallback) {
      const modOrder = lmsStore.modules.filter((m) => m.courseId === courseId).length + 1;
      const createdMod = {
        id: nextLmsId(lmsStore.modules),
        courseId,
        title: generated.moduleTitle,
        description: generated.moduleDescription,
        durationMinutes: generated.durationMinutes,
        orderIndex: modOrder,
        status: 'PUBLISHED'
      };
      lmsStore.modules.push(createdMod);

      const createdLessons = generated.lessons.map((l, idx) => {
        const les = {
          id: nextLmsId(lmsStore.lessons),
          moduleId: createdMod.id,
          title: l.title,
          contentType: l.contentType || 'TEXT',
          contentHtml: sanitizeLessonHtml(l.contentHtml),
          durationMinutes: l.durationMinutes || 10,
          orderIndex: idx + 1,
          status: 'PUBLISHED',
          isRequired: true
        };
        lmsStore.lessons.push(les);
        return les;
      });

      const createdAssessment = {
        id: nextLmsId(lmsStore.assessments),
        courseId,
        moduleId: createdMod.id,
        isFinalExam: false,
        title: generated.quizTitle,
        passingScore: generated.passingScore || 80,
        maxAttempts: 3,
        timeLimitMinutes: 20,
        status: 'PUBLISHED',
        questions: generated.questions.map((q, qi) => {
          const qId = Date.now() + qi * 10;
          return {
            id: qId,
            questionText: q.questionText,
            questionType: 'SINGLE_CHOICE',
            points: Math.round(100 / Math.max(1, generated.questions.length)),
            explanation: q.explanation,
            options: q.options.map((optText, oi) => ({
              id: qId * 10 + (oi + 1),
              optionText: optText,
              isCorrect: oi === q.correctIdx,
              orderIndex: oi + 1
            }))
          };
        })
      };
      lmsStore.assessments.push(createdAssessment);
      saveLmsState();

      return res.status(201).json({
        success: true,
        message: `Módulo "${createdMod.title}" creado automáticamente con ${createdLessons.length} lecciones y ${createdAssessment.questions.length} preguntas (${generated.provider}).`,
        data: {
          module: createdMod,
          lessons: createdLessons,
          assessment: createdAssessment,
          provider: generated.provider,
          model: generated.model
        }
      });
    }

    // Persistencia en MySQL
    const existingMods = await AcademyModule.count({ where: { courseId } });
    const createdMod = await AcademyModule.create({
      courseId,
      title: generated.moduleTitle,
      slug: `${slugify(generated.moduleTitle)}-${Date.now().toString(36)}`,
      description: generated.moduleDescription,
      durationMinutes: generated.durationMinutes,
      orderIndex: existingMods + 1,
      status: 'PUBLISHED',
      isPublished: true
    });

    const createdLessons = [];
    for (let i = 0; i < generated.lessons.length; i++) {
      const l = generated.lessons[i];
      const les = await AcademyLesson.create({
        moduleId: createdMod.id,
        title: l.title,
        contentType: l.contentType || 'TEXT',
        contentHtml: sanitizeLessonHtml(l.contentHtml),
        interactiveQuiz: [],
        durationMinutes: l.durationMinutes || 10,
        status: 'PUBLISHED',
        isRequired: true,
        orderIndex: i + 1
      });
      createdLessons.push(les);
    }

    const createdAssessment = await AcademyAssessment.create({
      courseId,
      moduleId: createdMod.id,
      title: generated.quizTitle,
      passingScore: generated.passingScore || 80,
      maxAttempts: 3,
      timeLimitMinutes: 20,
      status: 'PUBLISHED'
    });

    const ptsPerQ = Math.round(100 / Math.max(1, generated.questions.length));
    for (let qi = 0; qi < generated.questions.length; qi++) {
      const q = generated.questions[qi];
      const createdQ = await AcademyQuestion.create({
        assessmentId: createdAssessment.id,
        questionText: q.questionText,
        questionType: 'SINGLE_CHOICE',
        points: ptsPerQ,
        explanation: q.explanation,
        orderIndex: qi + 1
      });
      for (let oi = 0; oi < q.options.length; oi++) {
        await AcademyQuestionOption.create({
          questionId: createdQ.id,
          optionText: q.options[oi],
          isCorrect: oi === q.correctIdx,
          orderIndex: oi + 1
        });
      }
    }

    await logAdminAudit(req, 'LMS_AI_GENERATE_MODULE', 'academy_modules', createdMod.id, {
      courseId,
      lessonsCount: createdLessons.length,
      questionsCount: generated.questions.length,
      model: generated.model
    });

    return res.status(201).json({
      success: true,
      message: `Módulo "${createdMod.title}" creado automáticamente con ${createdLessons.length} lecciones y ${generated.questions.length} preguntas (${generated.provider}).`,
      data: {
        module: createdMod,
        lessons: createdLessons,
        assessment: createdAssessment,
        provider: generated.provider,
        model: generated.model
      }
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Error generando módulo con el agente de IA.'
    });
  }
}

async function aiGenerateQuestions(req, res) {
  try {
    const {
      courseTitle = 'Academia Segura SafeLink AI',
      topic = '',
      questionText = '',
      count = 5,
      instructions = ''
    } = req.body || {};

    if (!String(questionText || '').trim() && !String(topic || '').trim() && !String(instructions || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Escribe una pregunta o un tema para que el agente IA genere las opciones o preguntas.'
      });
    }

    const result = await generateQuizQuestionsWithAI({
      courseTitle,
      topic,
      questionText,
      count,
      instructions
    });

    return res.json({
      success: true,
      data: result
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Error generando preguntas/opciones con el agente IA.'
    });
  }
}

async function aiChatBuilder(req, res) {
  try {
    let courseId = req.params.id ? Number(req.params.id) : (req.body?.courseId ? Number(req.body.courseId) : null);
    const { message = '', history = [], currentQuestions = [] } = req.body || {};

    if (!String(message || '').trim()) {
      return res.status(400).json({ success: false, message: 'Escribe un mensaje para el agente IA.' });
    }

    let courseTitle = 'Academia Segura SafeLink AI';
    let modules = [];
    let useDemoFallback = false;

    try {
      if (courseId) {
        const course = await AcademyCourse.findByPk(courseId, {
          include: [{ model: AcademyModule, as: 'modules' }]
        });
        if (course) {
          courseTitle = course.title;
          modules = (course.modules || []).map((m) => ({ id: m.id, title: m.title }));
        }
      } else {
        await AcademyCourse.count();
      }
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
      useDemoFallback = true;
      if (courseId) {
        const demoCourse = getCourseWithTree(courseId);
        if (demoCourse) {
          courseTitle = demoCourse.title;
          modules = (demoCourse.modules || []).map((m) => ({ id: m.id, title: m.title }));
        }
      }
    }

    const ai = await chatCourseBuilderAgent({
      courseTitle,
      modules,
      currentQuestions,
      message: String(message).trim(),
      history
    });

    const persistModuleTree = async (targetCourseId, md) => {
      if (useDemoFallback) {
        const modOrder = lmsStore.modules.filter((m) => m.courseId === targetCourseId).length + 1;
        const createdMod = {
          id: nextLmsId(lmsStore.modules),
          courseId: targetCourseId,
          title: md.moduleTitle,
          description: md.moduleDescription,
          durationMinutes: md.durationMinutes,
          orderIndex: modOrder,
          status: 'PUBLISHED'
        };
        lmsStore.modules.push(createdMod);

        const createdLessons = md.lessons.map((l, idx) => {
          const les = {
            id: nextLmsId(lmsStore.lessons),
            moduleId: createdMod.id,
            title: l.title,
            contentType: 'TEXT',
            contentHtml: sanitizeLessonHtml(l.contentHtml),
            durationMinutes: l.durationMinutes || 10,
            orderIndex: idx + 1,
            status: 'PUBLISHED',
            isRequired: true
          };
          lmsStore.lessons.push(les);
          return les;
        });

        let createdAssessment = null;
        if (md.questions.length > 0) {
          createdAssessment = {
            id: nextLmsId(lmsStore.assessments),
            courseId: targetCourseId,
            moduleId: createdMod.id,
            isFinalExam: false,
            title: md.quizTitle,
            passingScore: md.passingScore || 80,
            maxAttempts: 3,
            timeLimitMinutes: 20,
            status: 'PUBLISHED',
            questions: md.questions.map((q, qi) => {
              const qId = Date.now() + Math.floor(Math.random() * 1000) + qi * 10;
              return {
                id: qId,
                questionText: q.questionText,
                questionType: 'SINGLE_CHOICE',
                points: Math.round(100 / md.questions.length),
                explanation: q.explanation,
                options: q.options.map((optText, oi) => ({
                  id: qId * 10 + (oi + 1),
                  optionText: optText,
                  isCorrect: oi === q.correctIdx,
                  orderIndex: oi + 1
                }))
              };
            })
          };
          lmsStore.assessments.push(createdAssessment);
        }
        return { module: createdMod, lessons: createdLessons, assessment: createdAssessment };
      }

      const existingMods = await AcademyModule.count({ where: { courseId: targetCourseId } });
      const createdMod = await AcademyModule.create({
        courseId: targetCourseId,
        title: md.moduleTitle,
        slug: `${slugify(md.moduleTitle)}-${Date.now().toString(36)}`,
        description: md.moduleDescription,
        durationMinutes: md.durationMinutes,
        orderIndex: existingMods + 1,
        status: 'PUBLISHED',
        isPublished: true
      });
      const createdLessons = [];
      for (let i = 0; i < md.lessons.length; i++) {
        const l = md.lessons[i];
        const les = await AcademyLesson.create({
          moduleId: createdMod.id,
          title: l.title,
          contentType: 'TEXT',
          contentHtml: sanitizeLessonHtml(l.contentHtml),
          interactiveQuiz: [],
          durationMinutes: l.durationMinutes || 10,
          status: 'PUBLISHED',
          isRequired: true,
          orderIndex: i + 1
        });
        createdLessons.push(les);
      }
      let createdAssessment = null;
      if (md.questions.length > 0) {
        createdAssessment = await AcademyAssessment.create({
          courseId: targetCourseId,
          moduleId: createdMod.id,
          title: md.quizTitle,
          passingScore: md.passingScore || 80,
          maxAttempts: 3,
          timeLimitMinutes: 20,
          status: 'PUBLISHED'
        });
        const ptsPerQ = Math.round(100 / md.questions.length);
        for (let qi = 0; qi < md.questions.length; qi++) {
          const q = md.questions[qi];
          const createdQ = await AcademyQuestion.create({
            assessmentId: createdAssessment.id,
            questionText: q.questionText,
            questionType: 'SINGLE_CHOICE',
            points: ptsPerQ,
            explanation: q.explanation,
            orderIndex: qi + 1
          });
          for (let oi = 0; oi < q.options.length; oi++) {
            await AcademyQuestionOption.create({
              questionId: createdQ.id,
              optionText: q.options[oi],
              isCorrect: oi === q.correctIdx,
              orderIndex: oi + 1
            });
          }
        }
      }
      return { module: createdMod, lessons: createdLessons, assessment: createdAssessment };
    };

    let created = null;
    if (ai.action === 'CREATE_COURSE' && ai.courseData) {
      const cd = ai.courseData;
      let newCourse;
      if (useDemoFallback) {
        newCourse = {
          id: nextLmsId(lmsStore.courses),
          title: cd.title,
          slug: `${slugify(cd.title)}-${Date.now().toString(36)}`,
          shortDescription: cd.shortDescription,
          category: cd.category,
          difficulty: cd.difficulty,
          estimatedDuration: cd.estimatedDuration,
          instructor: 'Equipo SafeLink AI Costa Rica',
          status: 'PUBLISHED',
          orderIndex: lmsStore.courses.length + 1,
          certificateEnabled: true,
          minPassingScore: 80
        };
        lmsStore.courses.push(newCourse);
      } else {
        newCourse = await AcademyCourse.create({
          title: cd.title,
          slug: `${slugify(cd.title)}-${Date.now().toString(36)}`,
          shortDescription: cd.shortDescription,
          category: cd.category,
          difficulty: cd.difficulty,
          estimatedDuration: cd.estimatedDuration,
          instructor: 'Equipo SafeLink AI Costa Rica',
          status: 'PUBLISHED',
          publishedAt: new Date(),
          orderIndex: (await AcademyCourse.count()) + 1,
          certificateEnabled: true,
          certificateTitle: `Certificado de Finalización: ${cd.title}`,
          minPassingScore: 80,
          createdBy: req.user.id
        });
      }
      const createdMods = [];
      for (const md of cd.modules) {
        createdMods.push(await persistModuleTree(newCourse.id, md));
      }
      if (useDemoFallback) saveLmsState();
      created = { course: newCourse, modules: createdMods };
    } else if (ai.action === 'CREATE_MODULE' && ai.moduleData) {
      if (!courseId) {
        courseId = useDemoFallback
          ? (lmsStore.courses[lmsStore.courses.length - 1]?.id || 1)
          : ((await AcademyCourse.findOne({ order: [['id', 'DESC']] }))?.id || null);
      }
      if (courseId) {
        const normKey = (s) =>
          String(s || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/^modulo\s*\d+\s*[:.-]?\s*/i, '')
            .trim();
        const currentModKeys = new Set(modules.map((m) => normKey(m.title)));
        if (currentModKeys.has(normKey(ai.moduleData.moduleTitle))) {
          return res.json({
            success: true,
            data: {
              reply: `El módulo "${ai.moduleData.moduleTitle}" ya existe en este curso, así que no lo dupliqué. Indícame un enfoque o subtema distinto para crear el siguiente módulo.`,
              action: 'CHAT_ONLY',
              targetQuestionIndex: -1,
              questions: [],
              created: null,
              provider: ai.provider,
              model: ai.model
            }
          });
        }
        created = await persistModuleTree(courseId, ai.moduleData);
        if (useDemoFallback) saveLmsState();
      }
    }

    return res.json({
      success: true,
      data: {
        reply: ai.reply,
        action: ai.action,
        targetQuestionIndex: ai.targetQuestionIndex,
        questions: ai.questions,
        created,
        provider: ai.provider,
        model: ai.model
      }
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Error en el chat del agente IA.'
    });
  }
}

async function updateAssessment(req, res) {
  try {
    const id = Number(req.params.id);
    const { title, passingScore, maxAttempts } = req.body || {};
    const assessment = await AcademyAssessment.findByPk(id);
    if (!assessment) return res.status(404).json({ success: false, message: 'Quiz no encontrado.' });
    const updates = {};
    if (title) updates.title = String(title).trim();
    if (passingScore !== undefined) updates.passingScore = Number(passingScore) || 80;
    if (maxAttempts !== undefined) updates.maxAttempts = Number(maxAttempts) || 3;
    await assessment.update(updates);
    await logAdminAudit(req, 'LMS_UPDATE_ASSESSMENT', 'academy_assessments', id, updates);
    return res.json({ success: true, data: assessment });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const ass = lmsStore.assessments.find((a) => a.id === Number(req.params.id));
      if (!ass) return res.status(404).json({ success: false, message: 'Quiz no encontrado.' });
      if (req.body?.title) ass.title = String(req.body.title).trim();
      if (req.body?.passingScore !== undefined) ass.passingScore = Number(req.body.passingScore) || 80;
      if (req.body?.maxAttempts !== undefined) ass.maxAttempts = Number(req.body.maxAttempts) || 3;
      saveLmsState();
      return res.json({ success: true, data: ass });
    }
    return res.status(500).json({ success: false, message: 'Error actualizando quiz.', error: err.message });
  }
}

async function deleteAssessment(req, res) {
  try {
    const id = Number(req.params.id);
    const assessment = await AcademyAssessment.findByPk(id);
    if (!assessment) return res.status(404).json({ success: false, message: 'Quiz no encontrado.' });
    await assessment.destroy();
    await logAdminAudit(req, 'LMS_DELETE_ASSESSMENT', 'academy_assessments', id, {});
    return res.json({ success: true, deleted: true });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const idx = lmsStore.assessments.findIndex((a) => a.id === Number(req.params.id));
      if (idx === -1) return res.status(404).json({ success: false, message: 'Quiz no encontrado.' });
      lmsStore.assessments.splice(idx, 1);
      saveLmsState();
      return res.json({ success: true, deleted: true });
    }
    return res.status(500).json({ success: false, message: 'Error eliminando quiz.', error: err.message });
  }
}

module.exports = {
  listCourses,
  getCourseDetail,
  createCourse,
  updateCourse,
  publishCourse,
  duplicateCourse,
  deleteCourse,
  createModule,
  updateModule,
  deleteModule,
  createLesson,
  updateLesson,
  deleteLesson,
  uploadVideo,
  createAssessment,
  updateAssessment,
  deleteAssessment,
  listStudents,
  getStatistics,
  listCertificates,
  revokeCertificate,
  listQuizAttempts,
  gradeQuizAttempt,
  aiGenerateModule,
  aiGenerateQuestions,
  aiChatBuilder
};
