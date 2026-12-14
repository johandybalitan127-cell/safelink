const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { BlacklistedToken } = require('../models');
const { store } = require('../services/demoStore');

const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production'
  ? (() => { throw new Error('JWT_SECRET debe estar configurado en producción.'); })()
  : 'safelink_cr_dev_jwt_secret_2026!');
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '12h';

// Generador de tokens con identificador único JTI y expiración de 30 minutos
function generateToken(payload) {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    {
      ...payload,
      jti
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
  return { token, jti };
}

// Middleware de verificación estricta con comprobación de revocación (Logout)
async function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      message: 'Token de autorización requerido para acceder a este recurso.'
    });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({
      success: false,
      message: 'Formato de token inválido. Debe ser: Bearer <token>'
    });
  }

  const token = parts[1];

  jwt.verify(token, JWT_SECRET, async (err, decoded) => {
    if (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          code: 'TOKEN_EXPIRED',
          message: 'La sesión ha expirado (límite de 30 minutos). Por favor inicie sesión nuevamente.'
        });
      }
      return res.status(403).json({
        success: false,
        message: 'Token inválido o firma digital no reconocida.'
      });
    }

    // Verificar si el token fue revocado en logout (MySQL o almacén demo)
    if (decoded.jti) {
      if (store.blacklistedTokens.has(decoded.jti)) {
        return res.status(401).json({
          success: false,
          code: 'TOKEN_REVOKED',
          message: 'La sesión ha sido cerrada previamente. Inicie sesión nuevamente.'
        });
      }
      try {
        const revoked = await BlacklistedToken.findOne({ where: { tokenJti: decoded.jti } });
        if (revoked) {
          return res.status(401).json({
            success: false,
            code: 'TOKEN_REVOKED',
            message: 'La sesión ha sido cerrada previamente. Inicie sesión nuevamente.'
          });
        }
      } catch (dbErr) {
        // En caso de problema momentáneo con BD, continuar con verificación criptográfica
      }
    }

    req.user = decoded;
    req.rawToken = token;
    next();
  });
}

// Token opcional para endpoints públicos que pueden beneficiarse del usuario
async function optionalToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    req.user = null;
    return next();
  }
  const parts = authHeader.split(' ');
  if (parts.length === 2 && parts[0] === 'Bearer') {
    try {
      const decoded = jwt.verify(parts[1], JWT_SECRET);
      if (decoded.jti) {
        if (store.blacklistedTokens.has(decoded.jti)) {
          req.user = null;
        } else {
          try {
            const revoked = await BlacklistedToken.findOne({ where: { tokenJti: decoded.jti } });
            req.user = revoked ? null : decoded;
            if (!revoked) req.rawToken = parts[1];
          } catch {
            req.user = decoded;
            req.rawToken = parts[1];
          }
        }
      } else {
        req.user = decoded;
        req.rawToken = parts[1];
      }
    } catch (e) {
      req.user = null;
    }
  }
  next();
}

module.exports = {
  generateToken,
  verifyToken,
  optionalToken,
  JWT_SECRET,
  JWT_EXPIRES_IN
};
