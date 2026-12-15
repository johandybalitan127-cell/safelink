const { z } = require('zod');
const { SecurityReport, AuditLog } = require('../models');
const { redactPII } = require('../utils/piiRedactor');
const { generateDocumentationReport } = require('../services/agents/docGenAgent');
const { store, isDbUnavailableError, nextId, addAuditLog } = require('../services/demoStore');

const generateDocSchema = z.object({
  reportType: z.enum(['EJECUTIVO_CIBERSEGURIDAD', 'INCIDENTES_Y_REPORTES', 'AUDITORIA_LEY_8968']).optional(),
  customNotes: z.string().max(600, 'Las notas no deben superar los 600 caracteres').optional()
});

const createReportSchema = z.object({
  incidentType: z.string().min(3, 'Tipo de incidente requerido'),
  suspectEntity: z.string().min(2, 'Entidad o remitente sospechoso requerido').optional(),
  scamEvidence: z.string().min(5, 'Detalle de la evidencia requerido'),
  lossAmountCrc: z.union([z.number(), z.string()]).optional(),
  reporterContact: z.string().optional()
});

const updateStatusSchema = z.object({
  status: z.enum(['RECIBIDO', 'EN_REVISION', 'CONFIRMADO', 'DESCARTADO'])
});

function buildDemoMetricsSnapshot() {
  return {
    totalAnalyses: store.analyses.length,
    highRiskCount: store.analyses.filter((a) => a.verdict === 'ALTO_RIESGO').length,
    mediumRiskCount: store.analyses.filter((a) => a.verdict === 'POSIBLE_RIESGO').length,
    safeCount: store.analyses.filter((a) => a.verdict === 'SEGURO').length,
    totalReports: store.securityReports.length,
    confirmedReports: store.securityReports.filter((r) => r.status === 'CONFIRMADO').length,
    pendingReports: store.securityReports.filter((r) => ['RECIBIDO', 'EN_REVISION'].includes(r.status)).length,
    activeAlertsCount: store.communityAlerts.filter((a) => a.isActive).length,
    blockedThreatsCount: store.auditLogs.filter((l) => l.action === 'THREAT_BLOCKED_DIRECTLY').length,
    consentsCount: store.userConsents.filter((c) => c.granted).length,
    deletionRequestsCount: store.auditLogs.filter((l) => l.action === 'DATA_DELETION_REQUESTED').length,
    topIocs: store.iocs.filter((i) => i.isActive).map((i) => ({
      type: i.iocType,
      value: i.value,
      category: i.threatCategory,
      confidence: i.confidenceLevel,
      timesReported: i.timesReported
    })),
    recentReports: store.securityReports.slice(0, 6).map((r) => ({
      id: r.id,
      type: r.incidentType,
      entity: r.suspectEntity || 'No especificada',
      status: r.status,
      lossCrc: Number(r.lossAmountCrc) || 0
    }))
  };
}

/**
 * Listar reportes ciudadanos desde MySQL (o Modo Demo)
 */
async function getReports(req, res) {
  try {
    try {
      const reports = await SecurityReport.findAll({
        order: [['created_at', 'DESC']],
        limit: 50
      });

      const formatted = reports.map((r) => ({
        id: r.id,
        incidentType: r.incidentType,
        suspectEntity: r.suspectEntity || 'Desconocido',
        scamEvidence: r.scamEvidence,
        lossAmountCrc: Number(r.lossAmountCrc) || 0,
        status: r.status,
        createdAt: r.get('created_at') || r.createdAt
      }));

      return res.json({ success: true, total: formatted.length, data: formatted });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const formatted = store.securityReports.slice(0, 50);
      return res.json({ success: true, total: formatted.length, data: formatted });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al consultar reportes ciudadanos.',
      error: error.message
    });
  }
}

/**
 * Crear un nuevo reporte ciudadano en MySQL (con sanitización PII Ley 8968)
 */
async function createReport(req, res) {
  try {
    const { incidentType, suspectEntity, scamEvidence, lossAmountCrc, reporterContact } = req.body;
    const redactedSuspect = suspectEntity ? redactPII(suspectEntity) : 'Desconocido';
    const redactedEvidence = redactPII(scamEvidence);
    const amount = Math.max(0, Number(lossAmountCrc) || 0);

    try {
      const newReport = await SecurityReport.create({
        userId: req.user ? req.user.id : null,
        reporterContactRedacted: reporterContact ? redactPII(reporterContact) : null,
        incidentType,
        suspectEntity: redactedSuspect,
        scamEvidence: redactedEvidence,
        lossAmountCrc: amount,
        status: 'RECIBIDO'
      });

      await AuditLog.create({
        userId: req.user ? req.user.id : null,
        action: 'SECURITY_REPORT_CREATED',
        resourceType: 'SECURITY_REPORT',
        resourceId: String(newReport.id),
        details: { incidentType, status: 'RECIBIDO' }
      });

      return res.status(201).json({
        success: true,
        message: 'Reporte preventivo guardado en MySQL. Nuestro equipo evaluará los indicadores.',
        data: {
          id: newReport.id,
          incidentType: newReport.incidentType,
          suspectEntity: newReport.suspectEntity,
          scamEvidence: newReport.scamEvidence,
          lossAmountCrc: Number(newReport.lossAmountCrc) || 0,
          status: newReport.status,
          createdAt: newReport.get('created_at') || new Date().toISOString()
        }
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const report = {
        id: nextId(store.securityReports),
        userId: req.user ? req.user.id : null,
        incidentType,
        suspectEntity: redactedSuspect,
        scamEvidence: redactedEvidence,
        lossAmountCrc: amount,
        status: 'RECIBIDO',
        createdAt: new Date().toISOString()
      };
      store.securityReports.unshift(report);
      addAuditLog({
        userId: req.user ? req.user.id : null,
        action: 'SECURITY_REPORT_CREATED',
        resourceType: 'SECURITY_REPORT',
        resourceId: report.id,
        details: { incidentType, status: 'RECIBIDO' }
      });

      return res.status(201).json({
        success: true,
        message: 'Reporte preventivo guardado (Modo Demo en Memoria).',
        data: report
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al guardar el reporte ciudadano.',
      error: error.message
    });
  }
}

/**
 * Actualizar estado de un reporte (Solo ROLE_ADMIN y ROLE_SECURITY_ANALYST)
 */
async function updateReportStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    try {
      const report = await SecurityReport.findByPk(Number(id));
      if (!report) {
        return res.status(404).json({ success: false, message: 'Reporte no encontrado.' });
      }

      report.status = status;
      report.assignedAdminId = req.user ? req.user.id : null;
      await report.save();

      await AuditLog.create({
        userId: req.user ? req.user.id : null,
        action: 'SECURITY_REPORT_STATUS_UPDATED',
        resourceType: 'SECURITY_REPORT',
        resourceId: String(report.id),
        details: { status }
      });

      return res.json({
        success: true,
        message: 'Estado del reporte actualizado en MySQL.',
        data: {
          id: report.id,
          incidentType: report.incidentType,
          suspectEntity: report.suspectEntity,
          scamEvidence: report.scamEvidence,
          status: report.status
        }
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const report = store.securityReports.find((r) => r.id === Number(id));
      if (!report) {
        return res.status(404).json({ success: false, message: 'Reporte no encontrado.' });
      }
      report.status = status;
      addAuditLog({
        userId: req.user ? req.user.id : null,
        action: 'SECURITY_REPORT_STATUS_UPDATED',
        resourceType: 'SECURITY_REPORT',
        resourceId: report.id,
        details: { status }
      });

      return res.json({
        success: true,
        message: 'Estado del reporte actualizado (Modo Demo).',
        data: report
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al actualizar estado del reporte.',
      error: error.message
    });
  }
}

/**
 * Genera documentación automática con IA (SafeDoc AI + OpenRouter + MySQL/Demo)
 */
async function generateAiDocumentation(req, res) {
  try {
    const { reportType = 'EJECUTIVO_CIBERSEGURIDAD', customNotes = '' } = req.body || {};

    let doc;
    try {
      doc = await generateDocumentationReport({
        reportType,
        customNotes,
        authorName: req.user?.fullName || 'Usuario SafeLink AI',
        authorRole: req.user?.role || 'ROLE_USER'
      });

      await AuditLog.create({
        userId: req.user ? req.user.id : null,
        action: 'AI_DOCUMENTATION_REPORT_GENERATED',
        resourceType: 'AI_REPORT_DOC',
        resourceId: doc.docCode,
        details: { reportType: doc.reportType, provider: doc.provider }
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      doc = await generateDocumentationReport({
        reportType,
        customNotes,
        authorName: req.user?.fullName || 'Usuario SafeLink AI',
        authorRole: req.user?.role || 'ROLE_USER',
        metricsOverride: buildDemoMetricsSnapshot()
      });

      addAuditLog({
        userId: req.user ? req.user.id : null,
        action: 'AI_DOCUMENTATION_REPORT_GENERATED',
        resourceType: 'AI_REPORT_DOC',
        resourceId: doc.docCode,
        details: { reportType: doc.reportType, provider: doc.provider }
      });
    }

    res.status(201).json({
      success: true,
      message: 'Documentación automática generada exitosamente con IA.',
      data: doc
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al generar la documentación automática con IA.',
      error: error.message
    });
  }
}

async function deleteReport(req, res) {
  try {
    const id = Number(req.params.id);
    try {
      const report = await SecurityReport.findByPk(id);
      if (!report) return res.status(404).json({ success: false, message: 'Reporte no encontrado.' });
      await report.destroy();
      await AuditLog.create({
        userId: req.user ? req.user.id : null,
        action: 'SECURITY_REPORT_DELETED',
        resourceType: 'SECURITY_REPORT',
        resourceId: String(id),
        details: { incidentType: report.incidentType }
      });
      return res.json({ success: true, message: 'Reporte eliminado correctamente.' });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
      const idx = store.securityReports.findIndex((r) => r.id === id);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Reporte no encontrado.' });
      store.securityReports.splice(idx, 1);
      addAuditLog({ userId: req.user?.id || null, action: 'SECURITY_REPORT_DELETED', resourceType: 'SECURITY_REPORT', resourceId: id });
      return res.json({ success: true, message: 'Reporte eliminado correctamente (Modo Demo).' });
    }
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error al eliminar el reporte.', error: error.message });
  }
}

module.exports = {
  createReportSchema,
  updateStatusSchema,
  generateDocSchema,
  getReports,
  createReport,
  updateReportStatus,
  deleteReport,
  generateAiDocumentation
};
