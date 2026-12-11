/**
 * SafeLink AI - Pruebas Automatizadas de Integraciones Externas (24 APIs)
 * Diferencia explícitamente pruebas unitarias simuladas (mocks) de pruebas de conexión real.
 */

const request = require('supertest');
const app = require('../src/server');
const {
  listAllProviders,
  setProviderEnabled,
  getProviderSnapshot,
  resetRegistryForTests,
  STATUS
} = require('../src/services/integrations/registry');
const {
  isSafePublicUrl,
  isPublicIp,
  containsSensitiveUrlParams,
  clearCache,
  resetCircuitBreakers
} = require('../src/services/integrations/httpClient');
const { queryGoogleSafeBrowsing, queryUrlscan } = require('../src/services/integrations/urlAnalysisProviders');
const { normalizeCostaRicaPhone } = require('../src/services/integrations/messageAndPhoneProviders');
const { evaluateRisk, testProviderConnection, RISK_LEVELS } = require('../src/services/integrations/riskEngine');

describe('SafeLink AI - Integraciones Externas y Motor Central de Riesgos (Unitarias / Mocks)', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    resetRegistryForTests();
    clearCache();
    resetCircuitBreakers();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    delete process.env.GOOGLE_SAFE_BROWSING_API_KEY;
    delete process.env.URLSCAN_API_KEY;
  });

  test('Registro central contiene las 24 APIs y nunca expone valores de API keys ni marca Conectada sin prueba real', () => {
    const providers = listAllProviders();
    expect(providers.length).toBe(24);
    providers.forEach((p) => {
      expect(p).not.toHaveProperty('apiKey');
      expect(p.connectionStatus).not.toBe(STATUS.CONNECTED);
    });
  });

  test('Seguridad anti-SSRF bloquea IPs privadas, loopback, metadatos cloud y URLs con tokens sensibles', () => {
    expect(isSafePublicUrl('http://127.0.0.1:5000/admin')).toBe(false);
    expect(isSafePublicUrl('http://169.254.169.254/latest/meta-data')).toBe(false);
    expect(isSafePublicUrl('http://192.168.1.10')).toBe(false);
    expect(isSafePublicUrl('https://www.hacienda.go.cr')).toBe(true);

    expect(isPublicIp('10.0.0.1')).toBe(false);
    expect(isPublicIp('1.1.1.1')).toBe(true);

    expect(containsSensitiveUrlParams('https://ejemplo.cr/reset?token=abc123')).toBe(true);
    expect(containsSensitiveUrlParams('https://ejemplo.cr/inicio')).toBe(false);
  });

  test('Normalización telefónica prioriza Costa Rica (+506)', () => {
    expect(normalizeCostaRicaPhone('8888-1234')).toBe('+50688881234');
    expect(normalizeCostaRicaPhone('+506 2222 3333')).toBe('+50622223333');
  });

  test('Mock: Respuesta exitosa de Google Safe Browsing detecta amenaza y marca Conectada', async () => {
    process.env.GOOGLE_SAFE_BROWSING_API_KEY = 'mock-gsb-key';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ matches: [{ threatType: 'SOCIAL_ENGINEERING' }] })
    });

    const res = await queryGoogleSafeBrowsing('https://phishing-prueba.example');
    expect(res.available).toBe(true);
    expect(res.threatDetected).toBe(true);
    expect(getProviderSnapshot('google_safe_browsing').connectionStatus).toBe(STATUS.CONNECTED);
  });

  test('Mock: Credencial inválida (401) marca Error de autenticación', async () => {
    process.env.GOOGLE_SAFE_BROWSING_API_KEY = 'bad-key';
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ error: 'Unauthorized' })
    });

    const res = await queryGoogleSafeBrowsing('https://ejemplo.org');
    expect(res.available).toBe(false);
    expect(getProviderSnapshot('google_safe_browsing').connectionStatus).toBe(STATUS.AUTH_ERROR);
  });

  test('Mock: Límite de consultas (429) marca Límite de consultas alcanzado', async () => {
    process.env.GOOGLE_SAFE_BROWSING_API_KEY = 'rate-key';
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      text: async () => JSON.stringify({ error: 'Too Many Requests' })
    });

    const res = await queryGoogleSafeBrowsing('https://ejemplo.org');
    expect(res.available).toBe(false);
    expect(getProviderSnapshot('google_safe_browsing').connectionStatus).toBe(STATUS.RATE_LIMITED);
  });

  test('API deshabilitada no realiza consultas y reporta estado Deshabilitada', async () => {
    process.env.GOOGLE_SAFE_BROWSING_API_KEY = 'mock-key';
    setProviderEnabled('google_safe_browsing', false);
    const snap = getProviderSnapshot('google_safe_browsing');
    expect(snap.connectionStatus).toBe(STATUS.DISABLED);

    const res = await queryGoogleSafeBrowsing('https://ejemplo.org');
    expect(res.available).toBe(false);
  });

  test('urlscan.io omite URLs con tokens o parámetros privados', async () => {
    process.env.URLSCAN_API_KEY = 'mock-urlscan-key';
    const res = await queryUrlscan('https://mi-banco.cr/activar?token=secreto123');
    expect(res.available).toBe(false);
    expect(res.reason).toMatch(/tokens o parámetros sensibles/i);
  });

  test('Motor Central devuelve Resultado inconcluso si no hay consentimiento externo (Ley 8968)', async () => {
    const out = await evaluateRisk({
      contentType: 'URL',
      payload: { url: 'https://ejemplo.org' },
      externalConsent: false
    });
    expect(out.riskLevel).toBe(RISK_LEVELS.INCONCLUSIVE);
    expect(out.apisConsulted).toEqual([]);
    expect(out.limitations.length).toBeGreaterThan(0);
  });

  test('Endpoint /api/integrations exige autenticación (401 sin token)', async () => {
    const res = await request(app).get('/api/integrations');
    expect(res.status).toBe(401);
  });
});

describe('SafeLink AI - Pruebas de Conexión Real (APIs Públicas / Configuradas)', () => {
  test('RDAP (IANA): consulta real contra bootstrap oficial sin API key', async () => {
    const res = await testProviderConnection('rdap');
    expect(res).toHaveProperty('provider');
    expect(['Conectada', 'Desconectada']).toContain(res.provider.connectionStatus);
  }, 15000);
});
