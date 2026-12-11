const {
  listAllProviders,
  setProviderEnabled,
  getProviderSnapshot
} = require('../services/integrations/registry');
const {
  testProviderConnection,
  evaluateRisk
} = require('../services/integrations/riskEngine');

const listIntegrations = (req, res) => {
  const providers = listAllProviders();
  const summary = {
    total: providers.length,
    connected: providers.filter((p) => p.connectionStatus === 'Conectada').length,
    pendingConfig: providers.filter((p) => p.connectionStatus === 'Pendiente de configuración').length,
    disabled: providers.filter((p) => p.connectionStatus === 'Deshabilitada').length,
    errors: providers.filter((p) => ['Error de autenticación', 'Límite de consultas alcanzado', 'Desconectada'].includes(p.connectionStatus)).length
  };
  return res.json({ summary, providers });
};

const testIntegration = async (req, res) => {
  const { id } = req.params;
  const existing = getProviderSnapshot(id);
  if (!existing) {
    return res.status(404).json({ error: 'Integración no encontrada.' });
  }
  const result = await testProviderConnection(id);
  return res.json(result);
};

const toggleIntegration = (req, res) => {
  const { id } = req.params;
  const { enabled } = req.body || {};
  if (typeof enabled !== 'boolean') {
    return res.status(400).json({ error: 'El campo booleano "enabled" es obligatorio.' });
  }
  const updated = setProviderEnabled(id, enabled);
  if (!updated) {
    return res.status(404).json({ error: 'Integración no encontrada.' });
  }
  return res.json({ ok: true, provider: updated });
};

const evaluateWithRiskEngine = async (req, res) => {
  const { contentType, payload, externalConsent = true } = req.body || {};
  if (!contentType || !payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'Los campos "contentType" y "payload" son obligatorios.' });
  }
  const result = await evaluateRisk({ contentType, payload, externalConsent });
  return res.json(result);
};

module.exports = {
  listIntegrations,
  testIntegration,
  toggleIntegration,
  evaluateWithRiskEngine
};
