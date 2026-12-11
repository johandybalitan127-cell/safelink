/**
 * SafeLink AI - Motor Central de Evaluación de Riesgos y Pruebas de Conexión
 * Consolida señales de los proveedores estrictamente necesarios por tipo de contenido.
 * Clasificación estándar:
 *   Riesgo bajo | Riesgo medio | Riesgo alto | Riesgo crítico | Resultado inconcluso
 */

const {
  STATUS,
  getProviderMeta,
  getProviderSnapshot,
  isConfigured,
  isProviderActive,
  recordProviderSuccess,
  recordProviderError
} = require('./registry');
const { safeFetchJson, isPublicIp } = require('./httpClient');
const {
  extractHostname,
  queryVirusTotal,
  queryGoogleSafeBrowsing,
  queryUrlhaus,
  queryPhishTank,
  queryUrlscan,
  queryRdap
} = require('./urlAnalysisProviders');
const {
  queryAbuseIpdb,
  queryAlienVaultOtx,
  queryHibpEmail,
  queryIpinfo
} = require('./threatIntelProviders');
const {
  extractWithGoogleVision,
  extractWithOcrSpace,
  analyzeWithGemini
} = require('./ocrAndVisionProviders');
const {
  analyzeWithOpenAI,
  analyzeWithClaude,
  lookupPhoneTwilio,
  lookupPhoneNumverify
} = require('./messageAndPhoneProviders');
const {
  checkAssemblyAiHealth,
  verifyTurnstileToken,
  verifyRecaptchaToken
} = require('./audioAndSecurityProviders');

const RISK_LEVELS = {
  LOW: 'Riesgo bajo',
  MEDIUM: 'Riesgo medio',
  HIGH: 'Riesgo alto',
  CRITICAL: 'Riesgo crítico',
  INCONCLUSIVE: 'Resultado inconcluso'
};

/**
 * Prueba real de conexión de un proveedor específico (sin marcar "Conectada" solo por tener env var).
 */
async function testProviderConnection(providerId) {
  const def = getProviderMeta(providerId);
  if (!def) {
    return { ok: false, error: 'Proveedor no encontrado en el registro.' };
  }

  const snapBefore = getProviderSnapshot(providerId);
  if (!snapBefore.enabled) {
    return { ok: false, provider: snapBefore, message: 'Integración deshabilitada. Actívela antes de probar.' };
  }
  if (!isConfigured(def)) {
    return {
      ok: false,
      provider: snapBefore,
      message: `Faltan variables de entorno requeridas: ${def.envVars.join(', ')}`
    };
  }

  try {
    switch (providerId) {
      case 'rdap': {
        const res = await queryRdap('example.com');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'virustotal': {
        const res = await queryVirusTotal({ domain: 'example.com' });
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'google_safe_browsing': {
        const res = await queryGoogleSafeBrowsing('https://example.com');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'urlhaus': {
        const res = await queryUrlhaus('https://example.com');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'phishtank': {
        const res = await queryPhishTank('https://example.com');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'urlscan': {
        const res = await queryUrlscan('https://example.com');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'abuseipdb': {
        const res = await queryAbuseIpdb('1.1.1.1');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'alienvault_otx': {
        const res = await queryAlienVaultOtx({ domain: 'example.com' });
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'ipinfo': {
        const res = await queryIpinfo('1.1.1.1');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'hibp': {
        const res = await queryHibpEmail('test@example.com');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'gemini': {
        const apiKey = process.env.GEMINI_API_KEY.trim();
        const res = await safeFetchJson(providerId, `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`, {
          method: 'GET'
        });
        recordProviderSuccess(providerId, res.latencyMs);
        return { ok: true, provider: getProviderSnapshot(providerId), detail: 'Gemini API respondió correctamente.' };
      }
      case 'openai': {
        const res = await safeFetchJson(providerId, 'https://api.openai.com/v1/models', {
          method: 'GET',
          headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}` }
        });
        recordProviderSuccess(providerId, res.latencyMs);
        return { ok: true, provider: getProviderSnapshot(providerId), detail: 'OpenAI API respondió correctamente.' };
      }
      case 'claude': {
        const res = await safeFetchJson(providerId, 'https://api.anthropic.com/v1/models', {
          method: 'GET',
          headers: {
            'x-api-key': process.env.ANTHROPIC_API_KEY.trim(),
            'anthropic-version': '2023-06-01'
          }
        });
        recordProviderSuccess(providerId, res.latencyMs);
        return { ok: true, provider: getProviderSnapshot(providerId), detail: 'Claude API (Anthropic) verificada correctamente.' };
      }
      case 'twilio_lookup': {
        const res = await lookupPhoneTwilio('+50622222222');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'numverify': {
        const res = await lookupPhoneNumverify('+50622222222');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.evidence || res.error };
      }
      case 'deepgram': {
        const res = await safeFetchJson(providerId, 'https://api.deepgram.com/v1/projects', {
          method: 'GET',
          headers: { Authorization: `Token ${process.env.DEEPGRAM_API_KEY.trim()}` }
        });
        recordProviderSuccess(providerId, res.latencyMs);
        return { ok: true, provider: getProviderSnapshot(providerId), detail: 'Deepgram API respondió correctamente.' };
      }
      case 'assemblyai': {
        const res = await checkAssemblyAiHealth();
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.error || 'AssemblyAI verificada.' };
      }
      case 'resend': {
        const res = await safeFetchJson(providerId, 'https://api.resend.com/domains', {
          method: 'GET',
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}` }
        });
        recordProviderSuccess(providerId, res.latencyMs);
        return { ok: true, provider: getProviderSnapshot(providerId), detail: 'Resend API respondió correctamente.' };
      }
      case 'cloudflare_turnstile': {
        const res = await verifyTurnstileToken('safelink-health-check');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: 'Endpoint siteverify de Cloudflare Turnstile accesible.' };
      }
      case 'recaptcha': {
        const res = await verifyRecaptchaToken('safelink-health-check');
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: 'Endpoint siteverify de reCAPTCHA accesible.' };
      }
      case 'google_cloud_vision': {
        const res = await extractWithGoogleVision({ imageBase64: '' });
        return { ok: Boolean(res.available), provider: getProviderSnapshot(providerId), detail: res.reason || res.error };
      }
      case 'ocr_space':
      case 'azure_document_intelligence':
      case 'whatsapp_cloud':
      default: {
        return {
          ok: false,
          provider: getProviderSnapshot(providerId),
          detail: 'Credenciales presentes; ejecute una prueba funcional específica del servicio cuando habilite producción.'
        };
      }
    }
  } catch (err) {
    recordProviderError(providerId, err);
    return {
      ok: false,
      provider: getProviderSnapshot(providerId),
      detail: err.message
    };
  }
}

/**
 * Motor central de evaluación de riesgos: selecciona únicamente los proveedores relevantes.
 */
async function evaluateRisk({ contentType = 'URL', payload = {}, externalConsent = true } = {}) {
  const analyzedAt = new Date().toISOString();
  const type = String(contentType || 'URL').toUpperCase();
  const evidences = [];
  const apisConsulted = [];
  const apisUnavailable = [];
  const recommendations = [];
  const limitations = [
    'La ausencia de reportes de amenazas en bases externas no garantiza que el contenido sea completamente seguro.',
    'SafeLink ofrece orientación preventiva y no sustituye la verificación directa con su entidad bancaria o autoridades oficiales (OIJ: 800-8000-645).'
  ];

  let threatHits = 0;
  let criticalHits = 0;

  if (!externalConsent) {
    return {
      threatType: type,
      riskLevel: RISK_LEVELS.INCONCLUSIVE,
      evidences: ['Procesamiento externo omitido por falta de consentimiento del usuario (Ley N.° 8968).'],
      apisConsulted: [],
      apisUnavailable: ['Proveedores externos omitidos por preferencia de privacidad'],
      analyzedAt,
      explanation: 'No se consultaron servicios externos porque no se otorgó consentimiento para el procesamiento externo.',
      recommendations: ['Verifique el contenido únicamente por canales oficiales antes de interactuar.'],
      limitations
    };
  }

  if (type === 'URL') {
    const targetUrl = String(payload.url || '').trim();
    const domain = extractHostname(targetUrl);
    const checks = [
      queryVirusTotal({ url: targetUrl }),
      queryGoogleSafeBrowsing(targetUrl),
      queryUrlhaus(targetUrl),
      queryRdap(targetUrl),
      queryUrlscan(targetUrl),
      queryAlienVaultOtx({ domain })
    ];
    if (isPublicIp(domain)) {
      checks.push(queryAbuseIpdb(domain), queryIpinfo(domain));
    }

    const results = await Promise.all(checks);
    results.forEach((r) => {
      if (r.available) {
        apisConsulted.push(r.provider);
        if (r.evidence) evidences.push(r.evidence);
        if (r.threatDetected) {
          threatHits += 1;
          if (['virustotal', 'google_safe_browsing', 'urlhaus'].includes(r.provider)) {
            criticalHits += 1;
          }
        }
      } else {
        apisUnavailable.push({ provider: r.provider, reason: r.reason || r.error || 'No disponible' });
      }
    });

    recommendations.push(
      'No ingrese contraseñas, tokens ni datos de tarjeta en enlaces recibidos por mensajería o correo.',
      'Escriba directamente la dirección oficial de su banco o institución en el navegador.'
    );
  } else if (type === 'MESSAGE') {
    const text = String(payload.text || '').trim();
    // Selección de UN solo proveedor LLM activo para no duplicar costos (Gemini -> Claude -> OpenAI)
    let aiRes = null;
    if (isProviderActive('gemini')) {
      aiRes = await analyzeWithGemini({ text, taskType: 'MESSAGE' });
    } else if (isProviderActive('claude')) {
      aiRes = await analyzeWithClaude({ text, taskType: 'MESSAGE' });
    } else if (isProviderActive('openai')) {
      aiRes = await analyzeWithOpenAI({ text, taskType: 'MESSAGE' });
    } else {
      apisUnavailable.push({ provider: 'llm_message_analyzer', reason: 'Ningún proveedor LLM (Gemini/Claude/OpenAI) está activo y configurado' });
    }

    if (aiRes?.available) {
      apisConsulted.push(aiRes.provider);
      if (Array.isArray(aiRes.parsed?.evidences)) evidences.push(...aiRes.parsed.evidences);
      if (Array.isArray(aiRes.parsed?.recommendations)) recommendations.push(...aiRes.parsed.recommendations);
      const lvl = aiRes.parsed?.riskLevel || '';
      if (/cr[ií]tico/i.test(lvl)) criticalHits += 2;
      else if (/alto/i.test(lvl)) threatHits += 2;
      else if (/medio/i.test(lvl)) threatHits += 1;
    } else if (aiRes) {
      apisUnavailable.push({ provider: aiRes.provider, reason: aiRes.error || aiRes.reason });
    }

    if (recommendations.length === 0) {
      recommendations.push('Nunca comparta códigos SMS, claves dinámicas ni haga clic en enlaces urgentes de desconocidos.');
    }
  } else if (type === 'RECEIPT') {
    limitations.unshift(
      'Ninguna API externa puede confirmar por sí sola que una transferencia SINPE Móvil se realizó realmente. Verifique siempre el saldo en su aplicación bancaria oficial.'
    );
    const imageBase64 = payload.imageBase64 || '';
    // OCR en cascada (no enviar la misma imagen a múltiples proveedores innecesariamente)
    let ocrRes = null;
    if (isProviderActive('google_cloud_vision')) {
      ocrRes = await extractWithGoogleVision({ imageBase64 });
    }
    if ((!ocrRes || !ocrRes.available) && isProviderActive('ocr_space')) {
      ocrRes = await extractWithOcrSpace({ imageBase64 });
    }
    if (ocrRes?.available) {
      apisConsulted.push(ocrRes.provider);
      evidences.push(`OCR (${ocrRes.provider}): campos detectados -> monto: ${ocrRes.fields?.amount || 'N/D'}, fecha: ${ocrRes.fields?.date || 'N/D'}, ref: ${ocrRes.fields?.reference || 'N/D'}.`);
      if (!ocrRes.fields?.reference || !ocrRes.fields?.amount) threatHits += 1;
    } else {
      apisUnavailable.push({ provider: 'ocr_provider', reason: ocrRes?.reason || ocrRes?.error || 'Proveedores OCR externos pendientes de configuración' });
    }

    if (isProviderActive('gemini') && imageBase64) {
      const gemRes = await analyzeWithGemini({ text: payload.notes || '', imageBase64, taskType: 'SINPE_RECEIPT' });
      if (gemRes.available) {
        apisConsulted.push(gemRes.provider);
        if (Array.isArray(gemRes.parsed?.evidences)) evidences.push(...gemRes.parsed.evidences);
        if (/cr[ií]tico|alto/i.test(gemRes.parsed?.riskLevel || '')) threatHits += 2;
      } else {
        apisUnavailable.push({ provider: 'gemini', reason: gemRes.error || gemRes.reason });
      }
    }
    recommendations.push('Confirme el movimiento acreditado directamente en su banca en línea antes de entregar productos o servicios.');
  } else if (type === 'PHONE') {
    const phone = String(payload.phone || '').trim();
    let phoneRes = null;
    if (isProviderActive('twilio_lookup')) {
      phoneRes = await lookupPhoneTwilio(phone);
    } else if (isProviderActive('numverify')) {
      phoneRes = await lookupPhoneNumverify(phone);
    }
    if (phoneRes?.available) {
      apisConsulted.push(phoneRes.provider);
      evidences.push(phoneRes.evidence);
      if (!phoneRes.validFormat) threatHits += 1;
    } else {
      apisUnavailable.push({ provider: 'phone_lookup', reason: phoneRes?.reason || phoneRes?.error || 'Twilio Lookup y Numverify pendientes de configuración' });
    }
    limitations.push('Un número telefónico con formato válido no garantiza que la persona que llama sea confiable.');
    recommendations.push('Cuelgue ante cualquier presión o solicitud de códigos y llame directamente al número oficial de la entidad.');
  } else if (type === 'EMAIL') {
    const hibpRes = await queryHibpEmail(payload.email);
    if (hibpRes.available) {
      apisConsulted.push(hibpRes.provider);
      evidences.push(hibpRes.evidence);
      if (hibpRes.threatDetected) threatHits += 1;
    } else {
      apisUnavailable.push({ provider: 'hibp', reason: hibpRes.reason || hibpRes.error });
    }
    recommendations.push('Active verificación en dos pasos (2FA) y utilice contraseñas únicas para cada servicio.');
  }

  let riskLevel = RISK_LEVELS.INCONCLUSIVE;
  if (criticalHits >= 2) {
    riskLevel = RISK_LEVELS.CRITICAL;
  } else if (criticalHits >= 1 || threatHits >= 2) {
    riskLevel = RISK_LEVELS.HIGH;
  } else if (threatHits === 1) {
    riskLevel = RISK_LEVELS.MEDIUM;
  } else if (apisConsulted.length > 0) {
    riskLevel = RISK_LEVELS.LOW;
  }

  const explanation =
    riskLevel === RISK_LEVELS.INCONCLUSIVE
      ? 'No hubo suficientes proveedores externos disponibles para emitir una clasificación concluyente.'
      : `Clasificación consolidada (${riskLevel}) basada en ${apisConsulted.length} fuente(s) externa(s) consultada(s).`;

  return {
    threatType: type,
    riskLevel,
    evidences,
    apisConsulted,
    apisUnavailable,
    analyzedAt,
    explanation,
    recommendations,
    limitations
  };
}

module.exports = {
  RISK_LEVELS,
  STATUS,
  testProviderConnection,
  evaluateRisk
};
