/**
 * SafeLink AI - Middlewares RBAC estrictos (Backend)
 * Nunca confiar en el frontend para determinar permisos o propiedad de recursos.
 */

function roleGuard(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Acceso no autenticado.'
      });
    }

    const userRole = req.user.role;
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Acceso restringido. Su rol (${userRole}) no cuenta con los privilegios necesarios.`
      });
    }

    next();
  };
}

const requireAdmin = roleGuard(['ROLE_ADMIN']);
const requireUser = roleGuard(['ROLE_USER']);

function authorizeResourceOwner(getOwnerId) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Acceso no autenticado.' });
      }
      const ownerId = await getOwnerId(req);
      if (ownerId === null || ownerId === undefined) {
        return res.status(404).json({ success: false, message: 'Recurso no encontrado.' });
      }
      if (Number(ownerId) !== Number(req.user.id)) {
        return res.status(403).json({
          success: false,
          message: 'Acceso denegado: no tiene permiso para acceder a recursos de otro usuario.'
        });
      }
      next();
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Error verificando propiedad del recurso.' });
    }
  };
}

module.exports = {
  roleGuard,
  requireAdmin,
  requireUser,
  authorizeResourceOwner
};
