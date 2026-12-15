const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const router = express.Router();
const { verifyToken } = require('../middlewares/authJwt');
const { requireAdmin } = require('../middlewares/roleGuard');
const ctrl = require('../controllers/adminAcademy.controller');
const progCtrl = require('../controllers/programDiploma.controller');

const videosDir = path.join(__dirname, '../../uploads/videos');
fs.mkdirSync(videosDir, { recursive: true });

const videoUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, videosDir),
    filename: (req, file, cb) => {
      const safeExt = path.extname(file.originalname || '.mp4').toLowerCase() === '.mp4' ? '.mp4' : '.mp4';
      cb(null, `video-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
    }
  }),
  limits: { fileSize: 80 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (file.mimetype === 'video/mp4' || ext === '.mp4') {
      return cb(null, true);
    }
    return cb(new Error('Solo se permiten archivos de video MP4.'));
  }
});

// Todas las rutas administrativas exigen JWT válido + rol exclusivamente ROLE_ADMIN
router.use(verifyToken, requireAdmin);

/**
 * @swagger
 * /api/admin/academy/courses:
 *   get:
 *     summary: Lista todos los cursos LMS (borrador, publicados y archivados) - solo ADMIN
 *     tags: [Admin Academia LMS]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista completa de cursos
 */
router.get('/courses', ctrl.listCourses);
router.post('/courses', ctrl.createCourse);
router.get('/courses/:id', ctrl.getCourseDetail);
router.patch('/courses/:id', ctrl.updateCourse);
router.post('/courses/:id/duplicate', ctrl.duplicateCourse);
router.patch('/courses/:id/publish', ctrl.publishCourse);
router.delete('/courses/:id', ctrl.deleteCourse);

// Módulos
router.post('/courses/:id/modules', ctrl.createModule);
router.patch('/modules/:id', ctrl.updateModule);
router.delete('/modules/:id', ctrl.deleteModule);

// Lecciones
router.post('/modules/:id/lessons', ctrl.createLesson);
router.patch('/lessons/:id', ctrl.updateLesson);
router.delete('/lessons/:id', ctrl.deleteLesson);

// Videos MP4 (almacenamiento en disco, nunca BLOB en MySQL)
router.post('/videos/upload', videoUpload.single('video'), ctrl.uploadVideo);

// Evaluaciones y revisión/calificación manual de quizzes por el administrador
router.post('/assessments', ctrl.createAssessment);
router.patch('/assessments/:id', ctrl.updateAssessment);
router.delete('/assessments/:id', ctrl.deleteAssessment);
router.get('/attempts', ctrl.listQuizAttempts);
router.patch('/attempts/:id/grade', ctrl.gradeQuizAttempt);

// Agente IA creador automático de cursos, módulos, lecciones, preguntas y opciones (DeepSeek API)
router.post('/ai-chat', ctrl.aiChatBuilder);
router.post('/courses/:id/ai-generate-module', ctrl.aiGenerateModule);
router.post('/courses/:id/ai-chat', ctrl.aiChatBuilder);
router.post('/ai-generate-questions', ctrl.aiGenerateQuestions);

// Estudiantes, estadísticas y certificados
router.get('/students', ctrl.listStudents);
router.get('/statistics', ctrl.getStatistics);
router.get('/certificates', ctrl.listCertificates);
router.patch('/certificates/:id/revoke', ctrl.revokeCertificate);

// Programas de formación, reordenamiento drag-and-drop y Diplomas PDF
router.get('/programs', progCtrl.adminListPrograms);
router.post('/programs', progCtrl.adminCreateProgram);
router.patch('/programs/:id', progCtrl.adminUpdateProgram);
router.patch('/courses/:id/reorder-modules', progCtrl.adminReorderModules);
router.get('/diplomas', progCtrl.adminListDiplomas);
router.get('/users-selectable', progCtrl.adminListSelectableStudents);
router.post('/diplomas/issue', progCtrl.adminIssueDiploma);
router.patch('/diplomas/:id/revoke', progCtrl.adminRevokeDiploma);
router.get('/diplomas/:id/pdf', progCtrl.adminDownloadDiplomaPdf);

module.exports = router;
