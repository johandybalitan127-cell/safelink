const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authJwt');
const { roleGuard } = require('../middlewares/roleGuard');
const {
  listIntegrations,
  testIntegration,
  toggleIntegration,
  evaluateWithRiskEngine
} = require('../controllers/integrations.controller');

/**
 * @swagger
 * /api/integrations:
 *   get:
 *     summary: Lista las 24 integraciones externas de ciberseguridad y su estado real (sin exponer API keys)
 *     tags: [Integraciones]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Catálogo de integraciones y resumen de estados
 */
router.get(
  '/',
  verifyToken,
  roleGuard(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST', 'ROLE_AUDITOR']),
  listIntegrations
);

/**
 * @swagger
 * /api/integrations/{id}/test:
 *   post:
 *     summary: Ejecuta una prueba real de conexión contra un proveedor externo (solo ADMIN)
 *     tags: [Integraciones]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Resultado real de la prueba de conexión
 */
router.post(
  '/:id/test',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  testIntegration
);

/**
 * @swagger
 * /api/integrations/{id}/toggle:
 *   patch:
 *     summary: Activa o desactiva una integración externa en tiempo de ejecución (solo ADMIN)
 *     tags: [Integraciones]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Integración actualizada
 */
router.patch(
  '/:id/toggle',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  toggleIntegration
);

/**
 * @swagger
 * /api/integrations/evaluate:
 *   post:
 *     summary: Evalúa contenido mediante el Motor Central de Riesgos seleccionando solo los proveedores necesarios
 *     tags: [Integraciones]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Evaluación estructurada de riesgo con evidencias y limitaciones
 */
router.post('/evaluate', verifyToken, evaluateWithRiskEngine);

module.exports = router;
