const bcrypt = require('bcrypt');
const { z } = require('zod');
const jwt = require('jsonwebtoken');
const { User, Role, UserConsent, AuditLog, BlacklistedToken, DataDeletionRequest } = require('../models');
const { generateToken, JWT_SECRET } = require('../middlewares/authJwt');
const { store, isDbUnavailableError, nextId, addAuditLog } = require('../services/demoStore');
const { dispatchWorkflow } = require('../services/n8nService');

const BCRYPT_SALT_ROUNDS = 12;

// Validador reutilizable de contraseña segura (mayúscula, minúscula, número y signo especial)
const strongPasswordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .regex(/[A-Z]/, 'La contraseña debe incluir al menos una letra mayúscula (A-Z).')
  .regex(/[a-z]/, 'La contraseña debe incluir al menos una letra minúscula (a-z).')
  .regex(/[0-9]/, 'La contraseña debe incluir al menos un número (0-9).')
  .regex(/[^A-Za-z0-9\s]/, 'La contraseña debe incluir al menos un signo o carácter especial (ej. ! @ # $ % _ -).');

// Esquemas de validación Zod
const registerSchema = z.object({
  fullName: z.string().min(3, 'Nombre completo requerido (mínimo 3 caracteres)'),
  email: z.string().email('Correo electrónico inválido'),
  password: strongPasswordSchema,
  phoneNumber: z.string().optional(),
  gender: z.enum(['M', 'F', 'O']).optional()
});

const loginSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(1, 'Contraseña requerida')
});

const updateProfileSchema = z.object({
  fullName: z.string().min(3, 'El nombre completo debe tener al menos 3 caracteres'),
  phoneNumber: z.string().max(20, 'Número telefónico inválido').optional().nullable()
});

const recoverPasswordSchema = z.object({
  email: z.string().email('Correo electrónico inválido')
});

const resetPasswordSchema = z.object({
  resetToken: z.string().min(10, 'Token de recuperación inválido'),
  newPassword: strongPasswordSchema
});

/**
 * Registro de nuevo usuario (Cifrado bcrypt factor 12 + consentimiento Ley 8968)
 */
async function register(req, res) {
  try {
    const { fullName, email, password, phoneNumber, gender } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedGender = ['M', 'F', 'O'].includes(gender) ? gender : null;

    try {
      const existing = await User.findOne({ where: { email: normalizedEmail } });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'El correo electrónico ya se encuentra registrado.'
        });
      }

      const userRole = await Role.findOne({ where: { name: 'ROLE_USER' } });
      if (!userRole) {
        return res.status(503).json({
          success: false,
          message: 'No se puede registrar: falta el rol ROLE_USER en la base de datos.'
        });
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
      const newUser = await User.create({
        roleId: userRole.id,
        fullName: fullName.trim(),
        email: normalizedEmail,
        passwordHash,
        phoneNumber: phoneNumber || null,
        isActive: true
      });

      await UserConsent.create({
        userId: newUser.id,
        policyVersion: 'v1.0',
        consentType: 'data_processing',
        granted: true,
        ipAddress: req.ip || '127.0.0.1'
      });

      const { token } = generateToken({
        id: newUser.id,
        email: newUser.email,
        role: 'ROLE_USER',
        fullName: newUser.fullName
      });

      await AuditLog.create({
        userId: newUser.id,
        action: 'USER_REGISTERED',
        resourceType: 'AUTH_REGISTRATION',
        ipAddress: req.ip || '127.0.0.1'
      });

      // Disparar Workflow 1 (Onboarding y Bienvenida) sin bloquear el registro si n8n/SMTP fallan
      dispatchWorkflow({
        workflowKey: 'ONBOARDING',
        entityType: 'USER',
        entityId: newUser.id,
        payload: { userId: newUser.id, email: newUser.email, fullName: newUser.fullName, role: 'ROLE_USER' },
        fallbackNotification: {
          userId: newUser.id,
          title: '¡Bienvenido a SafeLink!',
          message: 'Gracias por formar parte de SafeLink. Recuerda verificar antes de compartir información o realizar una transferencia.',
          type: 'ONBOARDING',
          severity: 'INFORMATIVA'
        }
      }).catch(() => {});

      return res.status(201).json({
        success: true,
        message: 'Usuario registrado exitosamente con cifrado bcrypt (factor 12).',
        token,
        expiresIn: '30m',
        user: {
          id: newUser.id,
          fullName: newUser.fullName,
          email: newUser.email,
          phoneNumber: newUser.phoneNumber,
          gender: normalizedGender,
          role: 'ROLE_USER'
        }
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const existing = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'El correo electrónico ya se encuentra registrado.'
        });
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
      const newUser = {
        id: nextId(store.users),
        roleId: 3,
        role: 'ROLE_USER',
        fullName: fullName.trim(),
        email: normalizedEmail,
        passwordHash,
        phoneNumber: phoneNumber || null,
        gender: normalizedGender,
        isActive: true,
        createdAt: new Date().toISOString()
      };
      store.users.push(newUser);
      store.userConsents.push({
        id: nextId(store.userConsents),
        userId: newUser.id,
        policyVersion: 'v1.0',
        consentType: 'data_processing',
        granted: true,
        grantedAt: new Date().toISOString()
      });
      addAuditLog({ userId: newUser.id, action: 'USER_REGISTERED', resourceType: 'AUTH_REGISTRATION' });

      const { token } = generateToken({
        id: newUser.id,
        email: newUser.email,
        role: 'ROLE_USER',
        fullName: newUser.fullName
      });

      return res.status(201).json({
        success: true,
        message: 'Usuario registrado exitosamente (Modo Demo en Memoria · bcrypt factor 12).',
        token,
        expiresIn: '30m',
        user: {
          id: newUser.id,
          fullName: newUser.fullName,
          email: newUser.email,
          phoneNumber: newUser.phoneNumber,
          gender: normalizedGender,
          role: 'ROLE_USER'
        }
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al registrar el usuario.',
      error: error.message
    });
  }
}

/**
 * Autenticación de usuario (Verificación bcrypt + emisión JWT)
 */
async function login(req, res) {
  try {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    try {
      const user = await User.findOne({
        where: { email: normalizedEmail },
        include: [{ model: Role, as: 'role' }]
      });

      if (!user || !user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Credenciales inválidas o cuenta desactivada.'
        });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Credenciales inválidas.'
        });
      }

      const roleName = user.role ? user.role.name : 'ROLE_USER';
      const { token } = generateToken({
        id: user.id,
        email: user.email,
        role: roleName,
        fullName: user.fullName
      });

      await AuditLog.create({
        userId: user.id,
        action: 'USER_LOGIN',
        resourceType: 'AUTH_SESSION',
        ipAddress: req.ip || '127.0.0.1'
      });

      return res.json({
        success: true,
        message: 'Autenticación exitosa.',
        token,
        expiresIn: '30m',
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          phoneNumber: user.phoneNumber,
          role: roleName
        }
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (!user || !user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Credenciales inválidas o cuenta desactivada.'
        });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Credenciales inválidas.'
        });
      }

      const { token } = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName
      });
      addAuditLog({ userId: user.id, action: 'USER_LOGIN', resourceType: 'AUTH_SESSION' });

      return res.json({
        success: true,
        message: 'Autenticación exitosa (Modo Demo en Memoria).',
        token,
        expiresIn: '30m',
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          phoneNumber: user.phoneNumber,
          gender: user.gender || null,
          role: user.role
        }
      });
    }
  } catch (error) {
    const dbError = error.original || error.parent || error;
    if (
      dbError.code === 'ER_ACCESS_DENIED_ERROR' ||
      dbError.code === 'ECONNREFUSED' ||
      dbError.code === 'ETIMEDOUT' ||
      dbError.name === 'SequelizeConnectionError' ||
      dbError.name === 'SequelizeConnectionRefusedError'
    ) {
      return res.status(503).json({
        success: false,
        message: 'No se puede iniciar sesión porque el backend no logra conectarse a MySQL. Revise las credenciales DB_* en backend/.env.'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Error en el proceso de autenticación.',
      error: error.message
    });
  }
}

/**
 * Cierre de sesión y revocación de JWT por JTI
 */
async function logout(req, res) {
  try {
    const jti = req.user ? req.user.jti : null;
    const exp = req.user ? req.user.exp : null;

    if (jti) {
      store.blacklistedTokens.add(jti);
    }

    try {
      if (jti && req.user) {
        await BlacklistedToken.create({
          tokenJti: jti,
          userId: req.user.id,
          expiresAt: exp ? new Date(exp * 1000) : new Date(Date.now() + 30 * 60 * 1000)
        });
      }
      if (req.user) {
        await AuditLog.create({
          userId: req.user.id,
          action: 'USER_LOGOUT',
          resourceType: 'AUTH_SESSION',
          details: { jtiRevoked: jti }
        });
      }
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
      if (req.user) {
        addAuditLog({ userId: req.user.id, action: 'USER_LOGOUT', resourceType: 'AUTH_SESSION', details: { jtiRevoked: jti } });
      }
    }

    res.json({
      success: true,
      message: 'Sesión cerrada correctamente. Token revocado en lista negra de seguridad.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al cerrar sesión.' });
  }
}

/**
 * Obtener perfil del usuario autenticado
 */
async function getProfile(req, res) {
  try {
    try {
      const user = await User.findByPk(req.user.id, {
        attributes: ['id', 'fullName', 'email', 'phoneNumber', 'roleId', 'created_at'],
        include: [{ model: Role, as: 'role', attributes: ['name', 'description'] }]
      });

      if (!user) {
        return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
      }

      return res.json({
        success: true,
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          phoneNumber: user.phoneNumber,
          role: user.role ? user.role.name : 'ROLE_USER',
          createdAt: user.get('created_at') || user.createdAt
        }
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const user = store.users.find((u) => u.id === req.user.id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
      }
      return res.json({
        success: true,
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          phoneNumber: user.phoneNumber,
          role: user.role,
          createdAt: user.createdAt
        }
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar el perfil.' });
  }
}

/**
 * Actualizar perfil
 */
async function updateProfile(req, res) {
  try {
    const fullName = req.body.fullName.trim();
    const phoneNumber = req.body.phoneNumber ? req.body.phoneNumber.trim() : null;

    try {
      await User.update(
        { fullName, phoneNumber },
        { where: { id: req.user.id } }
      );

      await AuditLog.create({
        userId: req.user.id,
        action: 'PROFILE_UPDATED',
        resourceType: 'USER_RECORD',
        details: { fullName, hasPhone: Boolean(phoneNumber) }
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const user = store.users.find((u) => u.id === req.user.id);
      if (user) {
        user.fullName = fullName;
        user.phoneNumber = phoneNumber;
      }
      addAuditLog({
        userId: req.user.id,
        action: 'PROFILE_UPDATED',
        resourceType: 'USER_RECORD',
        details: { fullName, hasPhone: Boolean(phoneNumber) }
      });
    }

    res.json({
      success: true,
      message: 'Perfil actualizado exitosamente.',
      user: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
        fullName,
        phoneNumber
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al actualizar perfil.' });
  }
}

/**
 * Solicitud de recuperación de contraseña
 */
async function recoverPassword(req, res) {
  try {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    let user = null;

    try {
      user = await User.findOne({ where: { email: normalizedEmail } });
      if (user) {
        await AuditLog.create({
          userId: user.id,
          action: 'PASSWORD_RECOVERY_REQUESTED',
          resourceType: 'AUTH_SECURITY'
        });
      }
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
      user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail) || null;
      if (user) {
        addAuditLog({ userId: user.id, action: 'PASSWORD_RECOVERY_REQUESTED', resourceType: 'AUTH_SECURITY' });
      }
    }

    if (!user) {
      return res.json({
        success: true,
        message: 'Si el correo existe en nuestro sistema, recibirá las instrucciones para restablecer su clave.'
      });
    }

    const resetToken = jwt.sign(
      { id: user.id, email: user.email, purpose: 'PASSWORD_RESET' },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    // El token de recuperación solo se devuelve fuera de producción (entorno de desarrollo/demo).
    // En producción debe entregarse por un canal fuera de banda (correo), que aún no está configurado.
    if (process.env.NODE_ENV === 'production') {
      return res.json({
        success: true,
        message: 'Si el correo existe en nuestro sistema, recibirá las instrucciones para restablecer su clave.'
      });
    }

    res.json({
      success: true,
      message: 'Token temporal generado válidamente por 15 minutos (solo entorno de desarrollo).',
      resetToken
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error en recuperación de contraseña.' });
  }
}

/**
 * Restablecer contraseña con token de recuperación
 */
async function resetPassword(req, res) {
  try {
    const { resetToken, newPassword } = req.body;
    const decoded = jwt.verify(resetToken, JWT_SECRET);

    if (decoded.purpose !== 'PASSWORD_RESET') {
      return res.status(400).json({ success: false, message: 'Token no autorizado para cambio de contraseña.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

    try {
      await User.update({ passwordHash }, { where: { id: decoded.id } });
      await AuditLog.create({
        userId: decoded.id,
        action: 'PASSWORD_RESET_SUCCESSFUL',
        resourceType: 'AUTH_SECURITY'
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
      const user = store.users.find((u) => u.id === decoded.id || u.email === decoded.email);
      if (user) user.passwordHash = passwordHash;
      addAuditLog({ userId: decoded.id, action: 'PASSWORD_RESET_SUCCESSFUL', resourceType: 'AUTH_SECURITY' });
    }

    res.json({
      success: true,
      message: 'Contraseña actualizada exitosamente con bcrypt (factor 12).'
    });
  } catch (err) {
    res.status(400).json({ success: false, message: 'Token inválido o expirado.' });
  }
}

/**
 * Solicitud de baja de datos personales (Cumplimiento estricto Ley 8968: anonimización real + revocación JWT)
 */
async function requestDataDeletion(req, res) {
  try {
    const anonEmail = `deleted_${req.user.id}_${Date.now()}@anon.safelink.cr`;
    const anonName = `Usuario Anonimizado #${req.user.id}`;
    const jti = req.user.jti;

    if (jti) {
      store.blacklistedTokens.add(jti);
    }

    try {
      await User.update(
        {
          fullName: anonName,
          email: anonEmail,
          phoneNumber: null,
          isActive: false
        },
        { where: { id: req.user.id } }
      );

      if (jti) {
        await BlacklistedToken.create({
          tokenJti: jti,
          userId: req.user.id,
          expiresAt: req.user.exp ? new Date(req.user.exp * 1000) : new Date(Date.now() + 30 * 60 * 1000)
        });
      }

      await AuditLog.create({
        userId: req.user.id,
        action: 'DATA_DELETION_REQUESTED',
        resourceType: 'LEGAL_COMPLIANCE_LEY8968',
        details: { anonymized: true, policy: 'Ley 8968 CR' }
      });

      const delEventId = `deletion_${req.user.id}_${Date.now()}`;
      await DataDeletionRequest.create({
        userId: req.user.id,
        eventId: delEventId,
        status: 'COMPLETADA',
        reason: 'Solicitud de derecho al olvido Ley 8968',
        processedAt: new Date()
      }).catch(() => {});

      dispatchWorkflow({
        workflowKey: 'DATA_DELETION',
        entityType: 'DATA_DELETION_REQUEST',
        entityId: req.user.id,
        payload: { requestId: delEventId, userId: req.user.id, status: 'COMPLETADA', eventId: delEventId }
      }).catch(() => {});
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const user = store.users.find((u) => u.id === req.user.id);
      if (user) {
        user.fullName = anonName;
        user.email = anonEmail;
        user.phoneNumber = null;
        user.isActive = false;
      }
      addAuditLog({
        userId: req.user.id,
        action: 'DATA_DELETION_REQUESTED',
        resourceType: 'LEGAL_COMPLIANCE_LEY8968',
        details: { anonymized: true, policy: 'Ley 8968 CR' }
      });
    }

    res.json({
      success: true,
      message: 'Solicitud de baja y derecho al olvido registrada según Ley 8968. Sus datos personales han sido anonimizados.',
      status: 'PROCESADO_EXITOSAMENTE'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al procesar la solicitud de baja.' });
  }
}

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  recoverPasswordSchema,
  resetPasswordSchema,
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  recoverPassword,
  resetPassword,
  requestDataDeletion
};
