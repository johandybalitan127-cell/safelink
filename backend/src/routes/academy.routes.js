const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authJwt');
const { requireUser } = require('../middlewares/roleGuard');
const { validateBody } = require('../middlewares/validator');
const academyController = require('../controllers/academy.controller');
const lmsCtrl = require('../controllers/userAcademyLms.controller');
const progCtrl = require('../controllers/programDiploma.controller');

// Endpoints legados compatibles
router.get('/modules', academyController.getModules);
router.get('/lessons/:id', academyController.getLessonById);
router.get('/progress', verifyToken, academyController.getUserProgress);

// Nuevos endpoints LMS del Usuario (Academia Segura)
router.get('/courses', lmsCtrl.listPublishedCourses);
router.get('/courses/:id', lmsCtrl.getPublishedCourseDetail);
router.get('/certificates/verify/:code', lmsCtrl.verifyCertificateByCode);
router.get('/verify-certificate/:code', progCtrl.verifyCertificatePublic);

// Programas de formación y Diplomas PDF
router.get('/programs', progCtrl.userListPrograms);
router.get('/programs/:id', verifyToken, progCtrl.userGetProgramDetail);
router.post('/programs/:id/enroll', verifyToken, requireUser, progCtrl.userEnrollProgram);
router.post('/programs/:id/final-exam/submit', verifyToken, requireUser, progCtrl.userSubmitFinalExam);
router.get('/my-diplomas', verifyToken, requireUser, progCtrl.userListMyDiplomas);
router.get('/diplomas/:id/pdf', verifyToken, requireUser, progCtrl.userDownloadDiplomaPdf);

// Rutas exclusivamente estudiantiles (ROLE_USER) — bloquean ROLE_ADMIN con 403
router.post('/courses/:id/enroll', verifyToken, requireUser, lmsCtrl.enrollInCourse);
router.get('/my-courses', verifyToken, requireUser, lmsCtrl.getMyCourses);
router.get('/my-progress', verifyToken, requireUser, lmsCtrl.getMyProgress);
router.post('/lessons/:id/complete', verifyToken, validateBody(academyController.completeLessonSchema), lmsCtrl.completeLessonLms);
router.post('/assessments/:id/submit', verifyToken, requireUser, lmsCtrl.submitAssessment);
router.get('/my-results', verifyToken, requireUser, lmsCtrl.getMyResults);
router.get('/my-certificates', verifyToken, requireUser, lmsCtrl.getMyCertificates);
router.get('/certificates/:id/download', verifyToken, requireUser, lmsCtrl.downloadCertificate);

module.exports = router;
