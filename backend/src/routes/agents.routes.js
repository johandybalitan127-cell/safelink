const express = require('express');
const router = express.Router();
const multer = require('multer');
const { verifyToken, optionalToken } = require('../middlewares/authJwt');
const { roleGuard } = require('../middlewares/roleGuard');
const { validateBody } = require('../middlewares/validator');
const { analysisLimiter } = require('../middlewares/rateLimiter');
const { MAX_ATTACHMENT_BYTES } = require('../services/agents/attachments');
const agentsController = require('../controllers/agents.controller');

// Adjuntos multimedia (imagen o audio) en memoria, sin persistir en disco
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ATTACHMENT_BYTES }
});

// Análisis multimodal de cualquier agente: texto y/o adjunto (campo multipart "attachment")
router.post(
  '/:code/analyze',
  analysisLimiter,
  optionalToken,
  upload.single('attachment'),
  agentsController.analyzeWithAgent
);

// Agente 6: SafeAssistant Chat
router.post('/chat', validateBody(agentsController.chatSchema), agentsController.chatWithAssistant);

// Agente 7: SafeCoach Educativo
router.get('/coach/simulation', agentsController.getCoachSimulation);

// Agente 8: ThreatIntel CR (CRUD completo de Alertas Comunitarias e IoCs)
router.get('/threat-intel/overview', agentsController.getThreatIntelOverview);
router.post(
  '/threat-intel/alerts',
  verifyToken,
  roleGuard(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST']),
  validateBody(agentsController.createAlertSchema),
  agentsController.createCommunityAlert
);
router.patch(
  '/threat-intel/alerts/:id',
  verifyToken,
  roleGuard(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST']),
  agentsController.updateCommunityAlert
);
router.delete(
  '/threat-intel/alerts/:id',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  agentsController.deleteCommunityAlert
);
router.post(
  '/threat-intel/iocs',
  verifyToken,
  roleGuard(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST']),
  agentsController.createIoc
);
router.delete(
  '/threat-intel/iocs/:id',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  agentsController.deleteIoc
);

// Estado general de los 8 Agentes IA en MySQL
router.get('/status', agentsController.getAgentsStatus);

module.exports = router;
