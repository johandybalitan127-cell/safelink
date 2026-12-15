const { SystemAgent, AuditLog } = require('../models');
const { store, isDbUnavailableError, addAuditLog } = require('../services/demoStore');
const { adminConfigStore, nextConfigId, saveAdminConfigState } = require('../services/adminConfigStore');
const {
  testDriveConnection,
  uploadFileToDrive,
  deleteFileFromDrive,
  buildEmbedUrlFromDriveLink,
  getDriveConfig,
  saveDriveConfig
} = require('../services/googleDriveService');

// ============================================================================
// #7 BIBLIOTECA MULTIMEDIA EDUCATIVA + GOOGLE DRIVE API v3
// ============================================================================
async function getDriveStatus(req, res) {
  const status = await testDriveConnection();
  return res.json({ success: true, data: status });
}

async function saveDriveConfiguration(req, res) {
  try {
    const { appsScriptUrl, clientEmail, privateKey, folderId } = req.body || {};
    saveDriveConfig({ appsScriptUrl, clientEmail, privateKey, folderId });
    const status = await testDriveConnection();
    return res.json({
      success: status.connected,
      message: status.connected
        ? `Google Drive conectado correctamente (${status.folderName}).`
        : status.message,
      data: status
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message || 'No se pudieron guardar las credenciales de Google Drive.'
    });
  }
}

async function listMedia(req, res) {
  return res.json({
    success: true,
    driveConfigured: getDriveConfig().configured,
    data: adminConfigStore.mediaItems
  });
}

async function createMedia(req, res) {
  try {
    const { title, description = '', mediaType = 'VIDEO', category = 'Prevención Digital', externalUrl = '' } = req.body || {};
    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'El título del recurso multimedia es obligatorio.' });
    }

    let source = 'EXTERNAL_URL';
    let driveFileId = null;
    let url = String(externalUrl || '').trim();
    let embedUrl = url;
    let mimeType = null;
    let sizeBytes = null;

    if (req.file) {
      const driveCfg = getDriveConfig();
      if (!driveCfg.configured) {
        return res.status(400).json({
          success: false,
          message: 'Para subir archivos directo a Google Drive primero configura GOOGLE_DRIVE_CLIENT_EMAIL, GOOGLE_DRIVE_PRIVATE_KEY y GOOGLE_DRIVE_FOLDER_ID en Railway (o pega un enlace de Google Drive/YouTube).'
        });
      }
      const uploaded = await uploadFileToDrive({
        buffer: req.file.buffer,
        fileName: req.file.originalname || `recurso-${Date.now()}`,
        mimeType: req.file.mimetype
      });
      source = 'GOOGLE_DRIVE';
      driveFileId = uploaded.driveFileId;
      url = uploaded.viewUrl;
      embedUrl = uploaded.embedUrl;
      mimeType = uploaded.mimeType;
      sizeBytes = uploaded.sizeBytes;
    } else if (url) {
      if (url.includes('drive.google.com')) {
        const parsed = buildEmbedUrlFromDriveLink(url);
        source = 'GOOGLE_DRIVE_LINK';
        driveFileId = parsed.driveFileId;
        url = parsed.viewUrl;
        embedUrl = parsed.embedUrl;
      } else if (url.includes('youtube.com') || url.includes('youtu.be')) {
        source = 'YOUTUBE';
      }
    } else {
      return res.status(400).json({ success: false, message: 'Adjunta un archivo para Google Drive o ingresa una URL de Drive/YouTube/PDF.' });
    }

    const item = {
      id: nextConfigId(adminConfigStore.mediaItems),
      title: String(title).trim(),
      description: String(description || '').trim(),
      mediaType: String(mediaType || 'VIDEO').toUpperCase(),
      source,
      driveFileId,
      url,
      embedUrl,
      mimeType,
      sizeBytes,
      category: String(category || 'Prevención Digital').trim(),
      isPublished: true,
      createdAt: new Date().toISOString()
    };

    adminConfigStore.mediaItems.unshift(item);
    saveAdminConfigState();
    addAuditLog({ userId: req.user?.id || null, action: 'MEDIA_CREATED', resourceType: 'MEDIA', resourceId: item.id, details: { source, title: item.title } });

    return res.status(201).json({ success: true, message: source === 'GOOGLE_DRIVE' ? 'Archivo subido a Google Drive y guardado.' : 'Recurso multimedia guardado.', data: item });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Error guardando recurso multimedia.' });
  }
}

async function updateMedia(req, res) {
  const id = Number(req.params.id);
  const item = adminConfigStore.mediaItems.find((m) => m.id === id);
  if (!item) return res.status(404).json({ success: false, message: 'Recurso no encontrado.' });
  const { title, description, category, mediaType, isPublished, url } = req.body || {};
  if (title) item.title = String(title).trim();
  if (description !== undefined) item.description = String(description).trim();
  if (category) item.category = String(category).trim();
  if (mediaType) item.mediaType = String(mediaType).toUpperCase();
  if (typeof isPublished === 'boolean') item.isPublished = isPublished;
  if (url) {
    const parsed = String(url).includes('drive.google.com') ? buildEmbedUrlFromDriveLink(url) : { viewUrl: url, embedUrl: url };
    item.url = parsed.viewUrl;
    item.embedUrl = parsed.embedUrl;
  }
  saveAdminConfigState();
  return res.json({ success: true, message: 'Recurso actualizado.', data: item });
}

async function deleteMedia(req, res) {
  const id = Number(req.params.id);
  const idx = adminConfigStore.mediaItems.findIndex((m) => m.id === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Recurso no encontrado.' });
  const [removed] = adminConfigStore.mediaItems.splice(idx, 1);
  if (removed.source === 'GOOGLE_DRIVE' && removed.driveFileId) {
    await deleteFileFromDrive(removed.driveFileId);
  }
  saveAdminConfigState();
  return res.json({ success: true, message: 'Recurso eliminado.' });
}

// ============================================================================
// #5 CONSEJOS DE SEGURIDAD DEL DÍA Y AVISOS GLOBALES
// ============================================================================
async function listDailyTips(req, res) {
  return res.json({ success: true, data: adminConfigStore.dailyTips });
}

async function getActiveDailyTip(req, res) {
  const active = adminConfigStore.dailyTips.filter((t) => t.isActive);
  const tip = active[0] || adminConfigStore.dailyTips[0] || null;
  return res.json({ success: true, data: tip, allActive: active });
}

async function createDailyTip(req, res) {
  const { title, message, category = 'General', priority = 'MEDIA', isActive = true } = req.body || {};
  if (!title || !message) return res.status(400).json({ success: false, message: 'Título y mensaje del consejo son obligatorios.' });
  const tip = {
    id: nextConfigId(adminConfigStore.dailyTips),
    title: String(title).trim(),
    message: String(message).trim(),
    category: String(category).trim(),
    priority: String(priority).toUpperCase(),
    isActive: Boolean(isActive),
    createdAt: new Date().toISOString()
  };
  adminConfigStore.dailyTips.unshift(tip);
  saveAdminConfigState();
  return res.status(201).json({ success: true, message: 'Consejo publicado.', data: tip });
}

async function updateDailyTip(req, res) {
  const id = Number(req.params.id);
  const tip = adminConfigStore.dailyTips.find((t) => t.id === id);
  if (!tip) return res.status(404).json({ success: false, message: 'Consejo no encontrado.' });
  const { title, message, category, priority, isActive } = req.body || {};
  if (title) tip.title = String(title).trim();
  if (message) tip.message = String(message).trim();
  if (category) tip.category = String(category).trim();
  if (priority) tip.priority = String(priority).toUpperCase();
  if (typeof isActive === 'boolean') tip.isActive = isActive;
  saveAdminConfigState();
  return res.json({ success: true, message: 'Consejo actualizado.', data: tip });
}

async function deleteDailyTip(req, res) {
  const id = Number(req.params.id);
  const idx = adminConfigStore.dailyTips.findIndex((t) => t.id === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Consejo no encontrado.' });
  adminConfigStore.dailyTips.splice(idx, 1);
  saveAdminConfigState();
  return res.json({ success: true, message: 'Consejo eliminado.' });
}

// ============================================================================
// #3 BANCO DE ESCENARIOS DE SAFECOACH
// ============================================================================
async function listCoachScenarios(req, res) {
  return res.json({ success: true, data: adminConfigStore.coachScenarios });
}

async function createCoachScenario(req, res) {
  const { title, category = 'PHISHING_BANCARIO', difficulty = 'BASICO', channel = 'WHATSAPP', messagePrompt, redFlags = [], safeAction = '' } = req.body || {};
  if (!title || !messagePrompt) return res.status(400).json({ success: false, message: 'Título y mensaje del escenario son obligatorios.' });
  const parsedFlags = Array.isArray(redFlags)
    ? redFlags.filter(Boolean)
    : String(redFlags || '').split('\n').map((s) => s.trim()).filter(Boolean);
  const item = {
    id: nextConfigId(adminConfigStore.coachScenarios),
    title: String(title).trim(),
    category: String(category).toUpperCase(),
    difficulty: String(difficulty).toUpperCase(),
    channel: String(channel).toUpperCase(),
    messagePrompt: String(messagePrompt).trim(),
    redFlags: parsedFlags,
    safeAction: String(safeAction || '').trim(),
    isActive: true,
    createdAt: new Date().toISOString()
  };
  adminConfigStore.coachScenarios.unshift(item);
  saveAdminConfigState();
  return res.status(201).json({ success: true, message: 'Escenario SafeCoach creado.', data: item });
}

async function updateCoachScenario(req, res) {
  const id = Number(req.params.id);
  const item = adminConfigStore.coachScenarios.find((s) => s.id === id);
  if (!item) return res.status(404).json({ success: false, message: 'Escenario no encontrado.' });
  const { title, category, difficulty, channel, messagePrompt, redFlags, safeAction, isActive } = req.body || {};
  if (title) item.title = String(title).trim();
  if (category) item.category = String(category).toUpperCase();
  if (difficulty) item.difficulty = String(difficulty).toUpperCase();
  if (channel) item.channel = String(channel).toUpperCase();
  if (messagePrompt) item.messagePrompt = String(messagePrompt).trim();
  if (redFlags !== undefined) {
    item.redFlags = Array.isArray(redFlags) ? redFlags.filter(Boolean) : String(redFlags).split('\n').map((s) => s.trim()).filter(Boolean);
  }
  if (safeAction !== undefined) item.safeAction = String(safeAction).trim();
  if (typeof isActive === 'boolean') item.isActive = isActive;
  saveAdminConfigState();
  return res.json({ success: true, message: 'Escenario actualizado.', data: item });
}

async function deleteCoachScenario(req, res) {
  const id = Number(req.params.id);
  const idx = adminConfigStore.coachScenarios.findIndex((s) => s.id === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Escenario no encontrado.' });
  adminConfigStore.coachScenarios.splice(idx, 1);
  saveAdminConfigState();
  return res.json({ success: true, message: 'Escenario eliminado.' });
}

// ============================================================================
// #2 LISTA BLANCA DE DOMINIOS OFICIALES + GESTIÓN DE AGENTES IA
// ============================================================================
async function listTrustedDomains(req, res) {
  return res.json({ success: true, data: adminConfigStore.trustedDomains });
}

async function createTrustedDomain(req, res) {
  const { domain, entityName, category = 'BANCA' } = req.body || {};
  if (!domain || !entityName) return res.status(400).json({ success: false, message: 'Dominio y nombre de entidad son obligatorios.' });
  const cleanDomain = String(domain).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  if (adminConfigStore.trustedDomains.some((d) => d.domain === cleanDomain)) {
    return res.status(409).json({ success: false, message: 'Ese dominio ya está registrado en la lista blanca.' });
  }
  const item = {
    id: nextConfigId(adminConfigStore.trustedDomains),
    domain: cleanDomain,
    entityName: String(entityName).trim(),
    category: String(category).toUpperCase(),
    isActive: true,
    createdAt: new Date().toISOString()
  };
  adminConfigStore.trustedDomains.unshift(item);
  saveAdminConfigState();
  return res.status(201).json({ success: true, message: 'Dominio oficial agregado a la lista blanca.', data: item });
}

async function updateTrustedDomain(req, res) {
  const id = Number(req.params.id);
  const item = adminConfigStore.trustedDomains.find((d) => d.id === id);
  if (!item) return res.status(404).json({ success: false, message: 'Dominio no encontrado.' });
  const { domain, entityName, category, isActive } = req.body || {};
  if (domain) item.domain = String(domain).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  if (entityName) item.entityName = String(entityName).trim();
  if (category) item.category = String(category).toUpperCase();
  if (typeof isActive === 'boolean') item.isActive = isActive;
  saveAdminConfigState();
  return res.json({ success: true, message: 'Dominio actualizado.', data: item });
}

async function deleteTrustedDomain(req, res) {
  const id = Number(req.params.id);
  const idx = adminConfigStore.trustedDomains.findIndex((d) => d.id === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Dominio no encontrado.' });
  adminConfigStore.trustedDomains.splice(idx, 1);
  saveAdminConfigState();
  return res.json({ success: true, message: 'Dominio eliminado de la lista blanca.' });
}

async function updateSystemAgent(req, res) {
  const id = Number(req.params.id);
  const { displayName, description, status } = req.body || {};
  try {
    const agent = await SystemAgent.findByPk(id);
    if (!agent) return res.status(404).json({ success: false, message: 'Agente no encontrado.' });
    if (displayName) agent.displayName = String(displayName).trim();
    if (description) agent.description = String(description).trim();
    if (status && ['ACTIVO', 'PAUSADO', 'MANTENIMIENTO'].includes(status)) agent.status = status;
    await agent.save();
    await AuditLog.create({ userId: req.user?.id || null, action: 'AGENT_UPDATED', resourceType: 'AGENT', resourceId: String(id), details: { status: agent.status } }).catch(() => {});
    return res.json({ success: true, message: 'Agente actualizado.', data: agent });
  } catch (err) {
    if (isDbUnavailableError(err)) {
      const agent = store.systemAgents.find((a) => a.id === id);
      if (!agent) return res.status(404).json({ success: false, message: 'Agente no encontrado.' });
      if (displayName) agent.displayName = String(displayName).trim();
      if (description) agent.description = String(description).trim();
      if (status && ['ACTIVO', 'PAUSADO', 'MANTENIMIENTO'].includes(status)) agent.status = status;
      return res.json({ success: true, message: 'Agente actualizado (Modo Demo).', data: agent });
    }
    return res.status(500).json({ success: false, message: 'Error actualizando agente.', error: err.message });
  }
}

// ============================================================================
// #6 RESOLUCIÓN DE SOLICITUDES DE BAJA (LEY N.° 8968)
// ============================================================================
async function resolveDeletionRequest(req, res) {
  const id = String(req.params.id);
  const { status = 'APROBADA', notes = '' } = req.body || {};
  if (!['PENDIENTE', 'APROBADA', 'RECHAZADA'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Estado inválido (use PENDIENTE, APROBADA o RECHAZADA).' });
  }
  adminConfigStore.deletionResolutions[id] = {
    status,
    notes: String(notes || '').trim(),
    resolvedBy: req.user?.fullName || 'Administrador',
    updatedAt: new Date().toISOString()
  };
  saveAdminConfigState();
  addAuditLog({ userId: req.user?.id || null, action: 'DATA_DELETION_RESOLVED', resourceType: 'DATA_DELETION', resourceId: id, details: { status, notes } });
  return res.json({ success: true, message: `Solicitud marcada como ${status}.`, data: adminConfigStore.deletionResolutions[id] });
}

module.exports = {
  getDriveStatus,
  saveDriveConfiguration,
  listMedia,
  createMedia,
  updateMedia,
  deleteMedia,
  listDailyTips,
  getActiveDailyTip,
  createDailyTip,
  updateDailyTip,
  deleteDailyTip,
  listCoachScenarios,
  createCoachScenario,
  updateCoachScenario,
  deleteCoachScenario,
  listTrustedDomains,
  createTrustedDomain,
  updateTrustedDomain,
  deleteTrustedDomain,
  updateSystemAgent,
  resolveDeletionRequest
};
