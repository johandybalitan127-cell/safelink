const express = require('express');
const router = express.Router();
const { verifyToken, optionalToken } = require('../middlewares/authJwt');
const { roleGuard } = require('../middlewares/roleGuard');
const { validateBody } = require('../middlewares/validator');
const reportsController = require('../controllers/reports.controller');

// Listar reportes comunitarios desde MySQL
router.get('/', reportsController.getReports);

// Crear nuevo reporte ciudadano con validación Zod
router.post('/', optionalToken, validateBody(reportsController.createReportSchema), reportsController.createReport);

// Generar documentación automática de reportes con IA (SafeDoc AI + OpenRouter + MySQL)
router.post(
  '/generate-ai-doc',
  optionalToken,
  validateBody(reportsController.generateDocSchema),
  reportsController.generateAiDocumentation
);

// Actualizar estado del reporte (Exclusivo ADMIN y ANALISTA)
router.patch(
  '/:id/status',
  verifyToken,
  roleGuard(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST']),
  validateBody(reportsController.updateStatusSchema),
  reportsController.updateReportStatus
);

// Eliminar reporte (Exclusivo ADMIN)
router.delete(
  '/:id',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  reportsController.deleteReport
);

module.exports = router;
