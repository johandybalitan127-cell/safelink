const express = require('express');
const multer = require('multer');
const router = express.Router();
const { verifyToken } = require('../middlewares/authJwt');
const { roleGuard } = require('../middlewares/roleGuard');
const ctrl = require('../controllers/adminConfig.controller');

const mediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50 MB para subir a Google Drive
});

// Rutas públicas / de usuario autenticado (consumo en vivo por Dashboard y Academia)
router.get('/daily-tips/active', ctrl.getActiveDailyTip);
router.get('/media/public', ctrl.listMedia);

// Todas las rutas siguientes son EXCLUSIVAS para ROLE_ADMIN
router.use(verifyToken, roleGuard(['ROLE_ADMIN']));

// #7 Biblioteca Multimedia + Google Drive
router.get('/drive/status', ctrl.getDriveStatus);
router.post('/drive/config', ctrl.saveDriveConfiguration);
router.get('/media', ctrl.listMedia);
router.post('/media', mediaUpload.single('file'), ctrl.createMedia);
router.patch('/media/:id', ctrl.updateMedia);
router.delete('/media/:id', ctrl.deleteMedia);

// #6 Solicitudes de Baja Ley 8968
router.patch('/data-deletion-requests/:id/resolve', ctrl.resolveDeletionRequest);

// #5 Consejos de Seguridad del Día
router.get('/daily-tips', ctrl.listDailyTips);
router.post('/daily-tips', ctrl.createDailyTip);
router.patch('/daily-tips/:id', ctrl.updateDailyTip);
router.delete('/daily-tips/:id', ctrl.deleteDailyTip);

// #3 Escenarios de SafeCoach
router.get('/coach-scenarios', ctrl.listCoachScenarios);
router.post('/coach-scenarios', ctrl.createCoachScenario);
router.patch('/coach-scenarios/:id', ctrl.updateCoachScenario);
router.delete('/coach-scenarios/:id', ctrl.deleteCoachScenario);

// #2 Lista Blanca de Dominios Oficiales + Gestión de Agentes IA
router.get('/trusted-domains', ctrl.listTrustedDomains);
router.post('/trusted-domains', ctrl.createTrustedDomain);
router.patch('/trusted-domains/:id', ctrl.updateTrustedDomain);
router.delete('/trusted-domains/:id', ctrl.deleteTrustedDomain);
router.patch('/agents/:id', ctrl.updateSystemAgent);

module.exports = router;
