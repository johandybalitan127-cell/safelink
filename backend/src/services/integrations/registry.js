/**
 * SafeLink AI - Registro central de las 24 integraciones externas de ciberseguridad.
 * Regla de honestidad operativa:
 *  - Nunca marca una API como "Conectada" solo por existir la variable de entorno.
 *  - Nunca expone valores de API keys al frontend.
 */

const STATUS = {
  CONNECTED: 'Conectada',
  DISCONNECTED: 'Desconectada',
  PENDING_CONFIG: 'Pendiente de configuración',
  AUTH_ERROR: 'Error de autenticación',
  RATE_LIMITED: 'Límite de consultas alcanzado',
  DISABLED: 'Deshabilitada'
};

const PROVIDER_DEFINITIONS = [
  // FASE 1 — Prioridad máxima
  {
    id: 'virustotal',
    name: 'VirusTotal',
    category: 'URL Analysis',
    provider: 'VirusTotal (Chronicle / Google)',
    phase: 'FASE 1',
    docsUrl: 'https://docs.virustotal.com/',
    endpoint: 'https://www.virustotal.com/api/v3/',
    envVars: ['VIRUSTOTAL_API_KEY'],
    requiresAuth: true,
    enabledByDefault: true,
    costInfo: 'Plan gratuito (4 req/min, 500 req/día, uso no comercial)',
    quotaInfo: '500 consultas/día (Free)'
  },
  {
    id: 'google_safe_browsing',
    name: 'Google Safe Browsing',
    category: 'URL Analysis',
    provider: 'Google',
    phase: 'FASE 1',
    docsUrl: 'https://developers.google.com/safe-browsing/',
    endpoint: 'https://safebrowsing.googleapis.com/v4/threatMatches:find',
    envVars: ['GOOGLE_SAFE_BROWSING_API_KEY'],
    requiresAuth: true,
    enabledByDefault: true,
    costInfo: 'Gratuito para uso no comercial (Web Risk para uso comercial)',
    quotaInfo: '10,000 consultas/día (uso no comercial)'
  },
  {
    id: 'urlhaus',
    name: 'URLhaus',
    category: 'URL Analysis',
    provider: 'abuse.ch',
    phase: 'FASE 1',
    docsUrl: 'https://urlhaus.abuse.ch/api/',
    endpoint: 'https://urlhaus-api.abuse.ch/v1/',
    envVars: ['URLHAUS_AUTH_KEY'],
    requiresAuth: true,
    enabledByDefault: true,
    costInfo: 'Gratuito con Auth-Key gratuita de abuse.ch',
    quotaInfo: 'Uso razonable comunitario'
  },
  {
    id: 'rdap',
    name: 'RDAP (IANA)',
    category: 'URL Analysis',
    provider: 'ICANN / IANA',
    phase: 'FASE 1',
    docsUrl: 'https://www.icann.org/rdap',
    endpoint: 'https://data.iana.org/rdap/dns.json',
    envVars: [],
    requiresAuth: false,
    enabledByDefault: true,
    costInfo: 'Público y gratuito (sin clave)',
    quotaInfo: 'Según límites del registrador TLD'
  },
  {
    id: 'gemini',
    name: 'Gemini API',
    category: 'Image Analysis',
    provider: 'Google AI',
    phase: 'FASE 1',
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/',
    envVars: ['GEMINI_API_KEY'],
    requiresAuth: true,
    enabledByDefault: true,
    costInfo: 'Nivel gratuito disponible en Google AI Studio / pago por tokens',
    quotaInfo: 'Según modelo y nivel de cuenta'
  },
  {
    id: 'google_cloud_vision',
    name: 'Google Cloud Vision',
    category: 'OCR',
    provider: 'Google Cloud',
    phase: 'FASE 1',
    docsUrl: 'https://cloud.google.com/vision/docs',
    endpoint: 'https://vision.googleapis.com/v1/images:annotate',
    envVars: ['GOOGLE_APPLICATION_CREDENTIALS'],
    requiresAuth: true,
    enabledByDefault: true,
    costInfo: '1,000 unidades/mes gratuitas; luego pago por uso',
    quotaInfo: '1,000 imágenes/mes (Free tier)'
  },
  {
    id: 'cloudflare_turnstile',
    name: 'Cloudflare Turnstile',
    category: 'Security',
    provider: 'Cloudflare',
    phase: 'FASE 1',
    docsUrl: 'https://developers.cloudflare.com/turnstile/',
    endpoint: 'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    envVars: ['TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY'],
    requiresAuth: true,
    enabledByDefault: true,
    costInfo: 'Gratuito (hasta 1M verificaciones/mes en plan Free)',
    quotaInfo: 'Sin costo en plan Free'
  },

  // FASE 2 — Ampliación de capacidades
  {
    id: 'phishtank',
    name: 'PhishTank',
    category: 'URL Analysis',
    provider: 'Cisco Talos / OpenDNS',
    phase: 'FASE 2',
    docsUrl: 'https://phishtank.org/api_info.php',
    endpoint: 'https://checkurl.phishtank.com/checkurl/',
    envVars: ['PHISHTANK_API_KEY'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Gratuito (registro de nuevas claves frecuentemente restringido)',
    quotaInfo: 'Límites por hora según clave'
  },
  {
    id: 'urlscan',
    name: 'urlscan.io',
    category: 'URL Analysis',
    provider: 'urlscan.io',
    phase: 'FASE 2',
    docsUrl: 'https://urlscan.io/docs/api/',
    endpoint: 'https://urlscan.io/api/v1/',
    envVars: ['URLSCAN_API_KEY'],
    requiresAuth: true,
    enabledByDefault: true,
    costInfo: 'Plan gratuito con límites de búsqueda y escaneo privado limitado',
    quotaInfo: 'Prioriza búsquedas existentes sin publicar URLs privadas'
  },
  {
    id: 'abuseipdb',
    name: 'AbuseIPDB',
    category: 'Threat Intelligence',
    provider: 'AbuseIPDB',
    phase: 'FASE 2',
    docsUrl: 'https://docs.abuseipdb.com/',
    endpoint: 'https://api.abuseipdb.com/api/v2/',
    envVars: ['ABUSEIPDB_API_KEY'],
    requiresAuth: true,
    enabledByDefault: true,
    costInfo: 'Plan gratuito (1,000 consultas/día)',
    quotaInfo: '1,000 consultas/día (Free)'
  },
  {
    id: 'ocr_space',
    name: 'OCR.space',
    category: 'OCR',
    provider: 'OCR.space',
    phase: 'FASE 2',
    docsUrl: 'https://ocr.space/ocrapi',
    endpoint: 'https://api.ocr.space/parse/image',
    envVars: ['OCR_SPACE_API_KEY'],
    requiresAuth: true,
    enabledByDefault: true,
    costInfo: 'Plan gratuito (25,000 req/mes, máx. 1 MB por imagen)',
    quotaInfo: '25,000 consultas/mes (Free)'
  },
  {
    id: 'twilio_lookup',
    name: 'Twilio Lookup',
    category: 'Phone Analysis',
    provider: 'Twilio',
    phase: 'FASE 2',
    docsUrl: 'https://www.twilio.com/docs/lookup/v2-api',
    endpoint: 'https://lookups.twilio.com/v2/PhoneNumbers/',
    envVars: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Formato básico gratuito; Line Type Intelligence es de pago',
    quotaInfo: 'Pago por consulta avanzada'
  },
  {
    id: 'alienvault_otx',
    name: 'AlienVault OTX',
    category: 'Threat Intelligence',
    provider: 'LevelBlue / AlienVault',
    phase: 'FASE 2',
    docsUrl: 'https://otx.alienvault.com/api',
    endpoint: 'https://otx.alienvault.com/api/v1/',
    envVars: ['OTX_API_KEY'],
    requiresAuth: true,
    enabledByDefault: true,
    costInfo: 'Gratuito con cuenta OTX',
    quotaInfo: 'Uso comunitario gratuito'
  },
  {
    id: 'deepgram',
    name: 'Deepgram',
    category: 'Audio Analysis',
    provider: 'Deepgram',
    phase: 'FASE 2',
    docsUrl: 'https://developers.deepgram.com/docs',
    endpoint: 'https://api.deepgram.com/v1/listen',
    envVars: ['DEEPGRAM_API_KEY'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Crédito inicial gratuito; luego pago por minuto de audio',
    quotaInfo: 'Según crédito disponible'
  },

  // FASE 3 — Integraciones opcionales
  {
    id: 'openai',
    name: 'OpenAI',
    category: 'Message Analysis',
    provider: 'OpenAI',
    phase: 'FASE 3',
    docsUrl: 'https://platform.openai.com/docs',
    endpoint: 'https://api.openai.com/v1/',
    envVars: ['OPENAI_API_KEY'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Pago por uso (tokens / audio)',
    quotaInfo: 'Según saldo de cuenta'
  },
  {
    id: 'claude',
    name: 'Claude API',
    category: 'Message Analysis',
    provider: 'Anthropic',
    phase: 'FASE 3',
    docsUrl: 'https://platform.claude.com/docs',
    endpoint: 'https://api.anthropic.com/v1/messages',
    envVars: ['ANTHROPIC_API_KEY'],
    requiresAuth: true,
    enabledByDefault: true,
    costInfo: 'Pago por tokens',
    quotaInfo: 'Según nivel de cuenta Anthropic'
  },
  {
    id: 'azure_document_intelligence',
    name: 'Azure AI Document Intelligence',
    category: 'OCR',
    provider: 'Microsoft Azure',
    phase: 'FASE 3',
    docsUrl: 'https://learn.microsoft.com/azure/ai-services/document-intelligence/',
    endpoint: 'AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT',
    envVars: ['AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT', 'AZURE_DOCUMENT_INTELLIGENCE_KEY'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Opcional (F0 gratuito 500 pág/mes; S0 de pago)',
    quotaInfo: '500 páginas/mes en F0'
  },
  {
    id: 'assemblyai',
    name: 'AssemblyAI',
    category: 'Audio Analysis',
    provider: 'AssemblyAI',
    phase: 'FASE 3',
    docsUrl: 'https://www.assemblyai.com/docs',
    endpoint: 'https://api.assemblyai.com/v2/',
    envVars: ['ASSEMBLYAI_API_KEY'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Crédito gratuito inicial; luego pago por hora de audio',
    quotaInfo: 'Proveedor alternativo opcional'
  },
  {
    id: 'numverify',
    name: 'Numverify',
    category: 'Phone Analysis',
    provider: 'APILayer / Numverify',
    phase: 'FASE 3',
    docsUrl: 'https://numverify.com/documentation',
    endpoint: 'https://apilayer.net/api/validate',
    envVars: ['NUMVERIFY_API_KEY'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Plan gratuito limitado (HTTPS requiere plan compatible)',
    quotaInfo: '100 consultas/mes (Free)'
  },
  {
    id: 'hibp',
    name: 'Have I Been Pwned',
    category: 'Threat Intelligence',
    provider: 'Have I Been Pwned',
    phase: 'FASE 3',
    docsUrl: 'https://haveibeenpwned.com/API/v3',
    endpoint: 'https://haveibeenpwned.com/api/v3/',
    envVars: ['HIBP_API_KEY'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Suscripción de pago requerida para API v3',
    quotaInfo: 'Según plan HIBP'
  },
  {
    id: 'ipinfo',
    name: 'IPinfo',
    category: 'Threat Intelligence',
    provider: 'IPinfo',
    phase: 'FASE 3',
    docsUrl: 'https://ipinfo.io/developers',
    endpoint: 'https://ipinfo.io/',
    envVars: ['IPINFO_TOKEN'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Plan gratuito (50,000 req/mes)',
    quotaInfo: '50,000 consultas/mes (Free)'
  },
  {
    id: 'recaptcha',
    name: 'Google reCAPTCHA',
    category: 'Security',
    provider: 'Google',
    phase: 'FASE 3',
    docsUrl: 'https://developers.google.com/recaptcha',
    endpoint: 'https://www.google.com/recaptcha/api/siteverify',
    envVars: ['RECAPTCHA_SITE_KEY', 'RECAPTCHA_SECRET_KEY'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Gratuito hasta 10,000 evaluaciones/mes (Enterprise)',
    quotaInfo: 'Alternativa opcional a Turnstile'
  },
  {
    id: 'resend',
    name: 'Resend',
    category: 'Notifications',
    provider: 'Resend',
    phase: 'FASE 3',
    docsUrl: 'https://resend.com/docs',
    endpoint: 'https://api.resend.com/',
    envVars: ['RESEND_API_KEY'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Plan gratuito (3,000 correos/mes, 100/día)',
    quotaInfo: 'Requiere dominio remitente verificado'
  },
  {
    id: 'whatsapp_cloud',
    name: 'WhatsApp Cloud API',
    category: 'Notifications',
    provider: 'Meta',
    phase: 'FASE 3',
    docsUrl: 'https://developers.facebook.com/docs/whatsapp/cloud-api/',
    endpoint: 'https://graph.facebook.com/v20.0/',
    envVars: ['WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_BUSINESS_ACCOUNT_ID'],
    requiresAuth: true,
    enabledByDefault: false,
    costInfo: 'Pago por conversación según categoría y país (Meta)',
    quotaInfo: 'Solo plantillas aprobadas y con consentimiento'
  }
];

// Estado en memoria por proveedor (métricas reales + estado verificado)
const runtimeState = new Map();

function initRuntimeState() {
  PROVIDER_DEFINITIONS.forEach((def) => {
    if (!runtimeState.has(def.id)) {
      runtimeState.set(def.id, {
        enabled: def.enabledByDefault,
        connectionStatus: null, // Solo pasa a 'Conectada' tras una prueba/consulta real exitosa
        lastQueriedAt: null,
        lastLatencyMs: null,
        totalQueries: 0,
        errorCount: 0,
        lastError: null
      });
    }
  });
}

initRuntimeState();

function isConfigured(def) {
  if (!def.requiresAuth) return true;
  return def.envVars.every((k) => Boolean((process.env[k] || '').trim()));
}

function getEffectiveStatus(def, state) {
  if (!state.enabled) return STATUS.DISABLED;
  if (!isConfigured(def)) return STATUS.PENDING_CONFIG;
  // Nunca marcar como 'Conectada' solo por existir la variable de entorno
  return state.connectionStatus || STATUS.DISCONNECTED;
}

function getProviderMeta(id) {
  return PROVIDER_DEFINITIONS.find((p) => p.id === id) || null;
}

function isProviderActive(id) {
  const def = getProviderMeta(id);
  if (!def) return false;
  const st = runtimeState.get(id);
  return Boolean(st && st.enabled && isConfigured(def));
}

function recordProviderSuccess(id, latencyMs) {
  const st = runtimeState.get(id);
  if (!st) return;
  st.totalQueries += 1;
  st.lastQueriedAt = new Date().toISOString();
  st.lastLatencyMs = typeof latencyMs === 'number' ? latencyMs : st.lastLatencyMs;
  st.connectionStatus = STATUS.CONNECTED;
  st.lastError = null;
}

function recordProviderError(id, err, latencyMs = null) {
  const st = runtimeState.get(id);
  if (!st) return;
  st.totalQueries += 1;
  st.errorCount += 1;
  st.lastQueriedAt = new Date().toISOString();
  if (typeof latencyMs === 'number') st.lastLatencyMs = latencyMs;
  st.lastError = err?.message || 'Error de conexión';

  if (err?.code === 'AUTH_ERROR' || err?.status === 401 || err?.status === 403) {
    st.connectionStatus = STATUS.AUTH_ERROR;
  } else if (err?.code === 'RATE_LIMITED' || err?.status === 429) {
    st.connectionStatus = STATUS.RATE_LIMITED;
  } else {
    st.connectionStatus = STATUS.DISCONNECTED;
  }
}

function setProviderEnabled(id, enabled) {
  const def = getProviderMeta(id);
  if (!def) return null;
  const st = runtimeState.get(id);
  st.enabled = Boolean(enabled);
  return getProviderSnapshot(id);
}

function getProviderSnapshot(id) {
  const def = getProviderMeta(id);
  if (!def) return null;
  const st = runtimeState.get(id);
  const configured = isConfigured(def);
  return {
    id: def.id,
    name: def.name,
    category: def.category,
    provider: def.provider,
    phase: def.phase,
    docsUrl: def.docsUrl,
    endpoint: def.endpoint,
    envVars: def.envVars,
    configured,
    configStatus: configured ? 'Configurada' : 'Pendiente de configuración',
    enabled: st.enabled,
    connectionStatus: getEffectiveStatus(def, st),
    lastQueriedAt: st.lastQueriedAt,
    lastLatencyMs: st.lastLatencyMs,
    totalQueries: st.totalQueries,
    errorCount: st.errorCount,
    lastError: st.lastError,
    quotaInfo: def.quotaInfo,
    costInfo: def.costInfo
  };
}

function listAllProviders() {
  return PROVIDER_DEFINITIONS.map((def) => getProviderSnapshot(def.id));
}

function resetRegistryForTests() {
  runtimeState.clear();
  initRuntimeState();
}

module.exports = {
  STATUS,
  PROVIDER_DEFINITIONS,
  getProviderMeta,
  isConfigured,
  isProviderActive,
  recordProviderSuccess,
  recordProviderError,
  setProviderEnabled,
  getProviderSnapshot,
  listAllProviders,
  resetRegistryForTests
};
