/**
 * SafeLink AI - Proveedores de Audio, Seguridad Anti-Bot y Notificaciones:
 *  - Deepgram (transcripción de audio en español)
 *  - AssemblyAI (proveedor alternativo de audio)
 *  - Cloudflare Turnstile (validación backend anti-bots)
 *  - Google reCAPTCHA (alternativa opcional anti-bots)
 *  - Resend (notificaciones por correo)
 *  - WhatsApp Cloud API (alertas preventivas con consentimiento y plantillas)
 */

const { safeFetchJson } = require('./httpClient');
const { isProviderActive, recordProviderSuccess, recordProviderError } = require('./registry');

/**
 * 16. Deepgram (solo audios autorizados por el usuario)
 */
async function transcribeWithDeepgram({ audioBuffer, mimeType = 'audio/mpeg' }) {
  const id = 'deepgram';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de DEEPGRAM_API_KEY' };
  }
  if (!audioBuffer || !Buffer.isBuffer(audioBuffer)) {
    return { provider: id, available: false, reason: 'Buffer de audio requerido' };
  }

  try {
    const res = await safeFetchJson(
      id,
      'https://api.deepgram.com/v1/listen?model=nova-2&language=es&smart_format=true',
      {
        method: 'POST',
        headers: {
          Authorization: `Token ${process.env.DEEPGRAM_API_KEY.trim()}`,
          'Content-Type': mimeType
        },
        body: audioBuffer
      },
      { timeoutMs: 15000 }
    );
    recordProviderSuccess(id, res.latencyMs);
    const transcript = res.data?.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';
    return {
      provider: id,
      available: true,
      transcript,
      latencyMs: res.latencyMs,
      disclaimer: 'La transcripción de audio no confirma la identidad de la persona ni detecta automáticamente voces generadas por IA.'
    };
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

/**
 * 17. AssemblyAI (opcional)
 */
async function checkAssemblyAiHealth() {
  const id = 'assemblyai';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de ASSEMBLYAI_API_KEY' };
  }
  try {
    const res = await safeFetchJson(id, 'https://api.assemblyai.com/v2/transcript?limit=1', {
      method: 'GET',
      headers: { Authorization: process.env.ASSEMBLYAI_API_KEY.trim() }
    });
    recordProviderSuccess(id, res.latencyMs);
    return { provider: id, available: true, latencyMs: res.latencyMs };
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

/**
 * 21. Cloudflare Turnstile (validación backend de token)
 */
async function verifyTurnstileToken(token, remoteIp = '') {
  const id = 'cloudflare_turnstile';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, verified: false, reason: 'Deshabilitada o pendiente de configuración Turnstile' };
  }
  if (!token) {
    return { provider: id, available: true, verified: false, reason: 'Token de Turnstile ausente' };
  }

  try {
    const res = await safeFetchJson(id, 'https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: process.env.TURNSTILE_SECRET_KEY.trim(),
        response: token,
        remoteip: remoteIp || undefined
      })
    });
    recordProviderSuccess(id, res.latencyMs);
    return {
      provider: id,
      available: true,
      verified: Boolean(res.data?.success),
      errorCodes: res.data?.['error-codes'] || [],
      latencyMs: res.latencyMs
    };
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, verified: false, error: err.message };
  }
}

/**
 * 22. Google reCAPTCHA (alternativa opcional a Turnstile)
 */
async function verifyRecaptchaToken(token, remoteIp = '') {
  const id = 'recaptcha';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, verified: false, reason: 'Deshabilitada o pendiente de configuración reCAPTCHA' };
  }
  if (!token) {
    return { provider: id, available: true, verified: false, reason: 'Token reCAPTCHA ausente' };
  }

  try {
    const res = await safeFetchJson(id, 'https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret: process.env.RECAPTCHA_SECRET_KEY.trim(),
        response: token,
        remoteip: remoteIp || ''
      }).toString()
    });
    recordProviderSuccess(id, res.latencyMs);
    return {
      provider: id,
      available: true,
      verified: Boolean(res.data?.success),
      latencyMs: res.latencyMs
    };
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, verified: false, error: err.message };
  }
}

/**
 * 23. Resend (envío de alertas de seguridad por correo)
 */
async function sendSecurityEmailResend({ to, subject, html, from }) {
  const id = 'resend';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de RESEND_API_KEY' };
  }
  try {
    const res = await safeFetchJson(id, 'https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: from || process.env.RESEND_FROM_EMAIL || 'alertas@safelink.cr',
        to: Array.isArray(to) ? to : [to],
        subject,
        html
      })
    });
    recordProviderSuccess(id, res.latencyMs);
    return { provider: id, available: true, id: res.data?.id || null, latencyMs: res.latencyMs };
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

/**
 * 24. WhatsApp Cloud API (solo plantillas aprobadas con consentimiento)
 */
async function sendWhatsAppTemplateAlert({ toPhone, templateName = 'safelink_security_alert', languageCode = 'es' }) {
  const id = 'whatsapp_cloud';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de credenciales WhatsApp Cloud API' };
  }
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID.trim();
  const token = process.env.WHATSAPP_ACCESS_TOKEN.trim();
  try {
    const res = await safeFetchJson(id, `https://graph.facebook.com/v20.0/${encodeURIComponent(phoneId)}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: toPhone,
        type: 'template',
        template: { name: templateName, language: { code: languageCode } }
      })
    });
    recordProviderSuccess(id, res.latencyMs);
    return { provider: id, available: true, messageId: res.data?.messages?.[0]?.id || null, latencyMs: res.latencyMs };
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

module.exports = {
  transcribeWithDeepgram,
  checkAssemblyAiHealth,
  verifyTurnstileToken,
  verifyRecaptchaToken,
  sendSecurityEmailResend,
  sendWhatsAppTemplateAlert
};
