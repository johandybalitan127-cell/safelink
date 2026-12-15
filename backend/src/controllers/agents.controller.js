const { z } = require('zod');
const { handleChat } = require('../services/agents/safeAssistant');
const { getSimulationScenario } = require('../services/agents/safeCoach');
const { getThreatOverview } = require('../services/agents/threatIntel');
const { getTextModel, getVisionModel, getAudioModel } = require('../services/openRouterService');
const { detectAttachment } = require('../services/agents/attachments');
const { runAgentWithAttachment, AGENT_CODES } = require('../services/agents/multimodalAgents');
const { SystemAgent, IocIndicator, CommunityAlert, AnalysisRequest, AuditLog } = require('../models');
const { store, isDbUnavailableError, nextId, addAuditLog } = require('../services/demoStore');

const chatSchema = z.object({
  message: z.string().min(1, 'Escriba un mensaje para consultar a SafeAssistant.'),
  conversationHistory: z.array(z.any()).optional()
});

const createAlertSchema = z.object({
  title: z.string().min(5, 'Título de la alerta requerido'),
  category: z.enum(['SINPE_MOVIL', 'PHISHING_BANCARIO', 'FALSA_OFERTA', 'ESTAFA_HACIENDA', 'LLAMADA_CARCELARIA']),
  severity: z.enum(['INFORMATIVA', 'MODERADA', 'CRITICA']),
  description: z.string().min(10, 'Descripción requerida'),
  recommendedAction: z.string().min(5, 'Acción recomendada requerida'),
  targetInstitutions: z.string().optional()
});

/**
 * Análisis multimodal: POST /api/agents/:code/analyze
 * Acepta texto (campo "text") y/o un adjunto de imagen o audio (multipart "attachment").
 */
async function analyzeWithAgent(req, res) {
  try {
    const { code } = req.params;
    if (!AGENT_CODES.includes(code)) {
      return res.status(404).json({
        success: false,
        message: `Agente desconocido. Opciones: ${AGENT_CODES.join(', ')}.`
      });
    }

    const text = typeof req.body?.text === 'string' ? req.body.text : (req.body?.content || '');
    let attachment = null;
    if (req.file) {
      attachment = detectAttachment(req.file.buffer, req.file.originalname);
    }

    const result = await runAgentWithAttachment({
      code,
      text,
      attachment,
      fileBuffer: req.file ? req.file.buffer : null,
      fileName: req.file ? req.file.originalname : ''
    });

    res.json({ success: true, data: result });
  } catch (error) {
    const status = error.status && error.status < 500 ? error.status : 500;
    res.status(status).json({
      success: false,
      message: status === 500 ? 'Error al analizar con el agente.' : error.message,
      error: error.message
    });
  }
}

/**
 * Chat preventivo 24/7 con SafeAssistant (OpenRouter Texto)
 */
async function chatWithAssistant(req, res) {
  try {
    const { message, conversationHistory } = req.body;
    const result = await handleChat({ message, conversationHistory });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error en SafeAssistant.', error: error.message });
  }
}

/**
 * Escenario interactivo y micro-cápsula educativa (SafeCoach + OpenRouter Texto)
 */
async function getCoachSimulation(req, res) {
  try {
    const { category, difficulty } = req.query;
    const result = await getSimulationScenario({ category, difficulty });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al generar simulación SafeCoach.', error: error.message });
  }
}

/**
 * Inteligencia de amenazas CR con datos en vivo desde MySQL (o Modo Demo) + síntesis ejecutiva OpenRouter
 */
async function getThreatIntelOverview(req, res) {
  try {
    let mappedIoCs = [];
    let mappedAlerts = [];
    let totalScans = 0;

    try {
      const [iocs, alerts, scans] = await Promise.all([
        IocIndicator.findAll({ where: { isActive: true }, order: [['timesReported', 'DESC']], limit: 20 }),
        CommunityAlert.findAll({ where: { isActive: true }, order: [['created_at', 'DESC']], limit: 15 }),
        AnalysisRequest.count()
      ]);

      totalScans = scans;
      mappedIoCs = iocs.map((i) => ({
        id: i.id,
        type: i.iocType,
        value: i.value,
        category: i.threatCategory,
        confidence: i.confidenceLevel,
        timesReported: i.timesReported,
        severity: i.confidenceLevel >= 90 ? 'ALTA' : 'MODERADA'
      }));

      mappedAlerts = alerts.map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        severity: a.severity,
        description: a.description,
        recommendedAction: a.recommendedAction,
        targetInstitutions: a.targetInstitutions,
        createdAt: a.get('created_at') || a.createdAt
      }));
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      totalScans = store.analyses.length;
      mappedIoCs = store.iocs
        .filter((i) => i.isActive)
        .map((i) => ({
          id: i.id,
          type: i.iocType,
          value: i.value,
          category: i.threatCategory,
          confidence: i.confidenceLevel,
          timesReported: i.timesReported,
          severity: i.confidenceLevel >= 90 ? 'ALTA' : 'MODERADA'
        }));

      mappedAlerts = store.communityAlerts.filter((a) => a.isActive);
    }

    const baseOverview = await getThreatOverview({
      iocsSummary: mappedIoCs,
      alertsSummary: mappedAlerts
    });

    const merged = {
      ...baseOverview,
      data: {
        ...baseOverview.data,
        totalScansToday: totalScans || baseOverview.data.totalScansToday,
        crCommunityAlertsActive: mappedAlerts.length,
        latestIoCs: mappedIoCs.length > 0 ? mappedIoCs : baseOverview.data.latestIoCs,
        communityAlerts: mappedAlerts
      }
    };

    res.json({ success: true, data: merged });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al consultar ThreatIntel CR.', error: error.message });
  }
}

/**
 * Publicar nueva alerta comunitaria (Solo ROLE_ADMIN y ROLE_SECURITY_ANALYST)
 */
async function createCommunityAlert(req, res) {
  try {
    const { title, category, severity, description, recommendedAction, targetInstitutions } = req.body;

    try {
      const alert = await CommunityAlert.create({
        title: title.trim(),
        category,
        severity,
        description: description.trim(),
        recommendedAction: recommendedAction.trim(),
        targetInstitutions: targetInstitutions || 'Comunidad SafeLink CR',
        isActive: true,
        createdBy: req.user ? req.user.id : null
      });

      await AuditLog.create({
        userId: req.user ? req.user.id : null,
        action: 'COMMUNITY_ALERT_PUBLISHED',
        resourceType: 'COMMUNITY_ALERT',
        resourceId: String(alert.id),
        details: { title, category, severity }
      });

      return res.status(201).json({ success: true, message: 'Alerta comunitaria publicada.', data: alert });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const alert = {
        id: nextId(store.communityAlerts),
        title: title.trim(),
        category,
        severity,
        description: description.trim(),
        recommendedAction: recommendedAction.trim(),
        targetInstitutions: targetInstitutions || 'Comunidad SafeLink CR',
        isActive: true,
        createdAt: new Date().toISOString()
      };
      store.communityAlerts.unshift(alert);
      addAuditLog({
        userId: req.user ? req.user.id : null,
        action: 'COMMUNITY_ALERT_PUBLISHED',
        resourceType: 'COMMUNITY_ALERT',
        resourceId: alert.id,
        details: { title, category, severity }
      });
      return res.status(201).json({ success: true, message: 'Alerta comunitaria publicada (Modo Demo).', data: alert });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al publicar alerta comunitaria.', error: error.message });
  }
}

/**
 * Estado del catálogo de 8 Agentes IA desde MySQL (o Modo Demo) con el modelo OpenRouter asignado
 */
async function getAgentsStatus(req, res) {
  try {
    const textModel = getTextModel();
    const visionModel = getVisionModel();
    let dbAgents = [];

    try {
      dbAgents = await SystemAgent.findAll({ order: [['id', 'ASC']] });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
    }

    const sourceAgents = dbAgents.length > 0 ? dbAgents : store.systemAgents;

    const data = sourceAgents.map((a) => ({
      id: a.id,
      code: a.codeName,
      name: a.displayName,
      status: a.status,
      role: a.description,
      model: a.codeName === 'visionGuard'
        ? visionModel
        : (a.codeName === 'callGuard' ? getAudioModel() : textModel)
    }));

    res.json({
      success: true,
      openRouterConfigured: Boolean((process.env.OPENROUTER_API_KEY || '').trim() || (process.env.DEEPSEEK_API_KEY || '').trim()),
      aiProvider: (process.env.OPENROUTER_API_KEY || '').trim() ? 'OpenRouter' : ((process.env.DEEPSEEK_API_KEY || '').trim() ? 'DeepSeek AI' : 'Heurístico Local'),
      total: data.length,
      data
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al consultar estado de agentes.', error: error.message });
  }
}

async function updateCommunityAlert(req, res) {
  try {
    const id = Number(req.params.id);
    const { title, description, severity, region, isActive } = req.body || {};
    try {
      const alert = await CommunityAlert.findByPk(id);
      if (!alert) return res.status(404).json({ success: false, message: 'Alerta comunitaria no encontrada.' });
      if (title) alert.title = String(title).trim();
      if (description) alert.description = String(description).trim();
      if (severity) alert.severity = String(severity).trim().toUpperCase();
      if (region) alert.region = String(region).trim();
      if (typeof isActive === 'boolean') alert.isActive = isActive;
      await alert.save();
      return res.json({ success: true, message: 'Alerta actualizada.', data: alert });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
      const alert = store.communityAlerts.find((a) => a.id === id);
      if (!alert) return res.status(404).json({ success: false, message: 'Alerta comunitaria no encontrada.' });
      if (title) alert.title = String(title).trim();
      if (description) alert.description = String(description).trim();
      if (severity) alert.severity = String(severity).trim().toUpperCase();
      if (region) alert.region = String(region).trim();
      if (typeof isActive === 'boolean') alert.isActive = isActive;
      return res.json({ success: true, message: 'Alerta actualizada (Modo Demo).', data: alert });
    }
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error al actualizar alerta.', error: error.message });
  }
}

async function deleteCommunityAlert(req, res) {
  try {
    const id = Number(req.params.id);
    try {
      const alert = await CommunityAlert.findByPk(id);
      if (!alert) return res.status(404).json({ success: false, message: 'Alerta comunitaria no encontrada.' });
      await alert.destroy();
      return res.json({ success: true, message: 'Alerta comunitaria eliminada.' });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
      const idx = store.communityAlerts.findIndex((a) => a.id === id);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Alerta comunitaria no encontrada.' });
      store.communityAlerts.splice(idx, 1);
      return res.json({ success: true, message: 'Alerta comunitaria eliminada (Modo Demo).' });
    }
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error al eliminar alerta.', error: error.message });
  }
}

async function createIoc(req, res) {
  try {
    const { iocType = 'DOMAIN', value, threatCategory = 'PHISHING', riskLevel = 'ALTO' } = req.body || {};
    if (!value || !String(value).trim()) {
      return res.status(400).json({ success: false, message: 'El valor del indicador (dominio, URL o teléfono) es obligatorio.' });
    }
    try {
      const ioc = await IocIndicator.create({
        iocType: String(iocType).toUpperCase(),
        value: String(value).trim(),
        threatCategory: String(threatCategory).toUpperCase(),
        riskLevel: String(riskLevel).toUpperCase(),
        occurrencesCount: 1,
        status: 'ACTIVO'
      });
      return res.status(201).json({ success: true, message: 'Indicador IoC registrado.', data: ioc });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
      const ioc = {
        id: nextId(store.iocs),
        iocType: String(iocType).toUpperCase(),
        value: String(value).trim(),
        threatCategory: String(threatCategory).toUpperCase(),
        riskLevel: String(riskLevel).toUpperCase(),
        occurrencesCount: 1,
        status: 'ACTIVO',
        createdAt: new Date().toISOString()
      };
      store.iocs.unshift(ioc);
      return res.status(201).json({ success: true, message: 'Indicador IoC registrado (Modo Demo).', data: ioc });
    }
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error registrando IoC.', error: error.message });
  }
}

async function deleteIoc(req, res) {
  try {
    const id = Number(req.params.id);
    try {
      const ioc = await IocIndicator.findByPk(id);
      if (!ioc) return res.status(404).json({ success: false, message: 'Indicador IoC no encontrado.' });
      await ioc.destroy();
      return res.json({ success: true, message: 'Indicador IoC eliminado.' });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
      const idx = store.iocs.findIndex((i) => i.id === id);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Indicador IoC no encontrado.' });
      store.iocs.splice(idx, 1);
      return res.json({ success: true, message: 'Indicador IoC eliminado (Modo Demo).' });
    }
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error eliminando IoC.', error: error.message });
  }
}

module.exports = {
  chatSchema,
  createAlertSchema,
  analyzeWithAgent,
  chatWithAssistant,
  getCoachSimulation,
  getThreatIntelOverview,
  createCommunityAlert,
  updateCommunityAlert,
  deleteCommunityAlert,
  createIoc,
  deleteIoc,
  getAgentsStatus
};
