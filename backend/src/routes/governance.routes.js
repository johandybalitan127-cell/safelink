const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authJwt');
const { roleGuard } = require('../middlewares/roleGuard');
const { validateBody } = require('../middlewares/validator');
const governanceController = require('../controllers/governance.controller');

// Políticas de gobernanza (CRUD completo)
router.get('/policies', governanceController.getPolicies);
router.post(
  '/policies',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  validateBody(governanceController.createPolicySchema),
  governanceController.createPolicy
);
router.patch(
  '/policies/:id',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  governanceController.updatePolicy
);
router.delete(
  '/policies/:id',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  governanceController.deletePolicy
);
router.patch(
  '/policies/:id/publish',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  governanceController.publishPolicy
);

// Base de conocimiento RAG (CRUD completo)
router.get('/rag-documents', governanceController.getRagDocuments);
router.post(
  '/rag-documents',
  verifyToken,
  roleGuard(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST']),
  validateBody(governanceController.createRagSchema),
  governanceController.createRagDocument
);
router.patch(
  '/rag-documents/:id',
  verifyToken,
  roleGuard(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST']),
  governanceController.updateRagDocument
);
router.delete(
  '/rag-documents/:id',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  governanceController.deleteRagDocument
);

// Gestión de usuarios CRUD completo (Exclusivo ADMIN)
router.get('/users', verifyToken, roleGuard(['ROLE_ADMIN']), governanceController.getAdminUsers);
router.post(
  '/users',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  validateBody(governanceController.createAdminUserSchema),
  governanceController.createAdminUser
);
router.patch(
  '/users/:id',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  validateBody(governanceController.updateUserStatusSchema),
  governanceController.updateUserAdmin
);
router.delete(
  '/users/:id',
  verifyToken,
  roleGuard(['ROLE_ADMIN']),
  governanceController.deleteAdminUser
);

// Bitácora de auditoría (Exclusivo AUDITOR y ADMIN)
router.get('/audit-logs', verifyToken, roleGuard(['ROLE_AUDITOR', 'ROLE_ADMIN']), governanceController.getAuditLogs);

// Gestión de solicitudes de baja Ley 8968 (Exclusivo ADMIN y AUDITOR)
router.get('/data-deletion-requests', verifyToken, roleGuard(['ROLE_ADMIN', 'ROLE_AUDITOR']), governanceController.getDataDeletionRequests);

module.exports = router;
