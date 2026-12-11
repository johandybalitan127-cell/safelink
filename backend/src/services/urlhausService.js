/**
 * SafeLink AI - Servicio de Integración con URLhaus (abuse.ch)
 * Consulta en tiempo real si una URL está reportada como distribución de malware/phishing,
 * con protección anti-SSRF, timeout de 5s y diferenciación de estados:
 * THREAT_DETECTED | NO_MATCH | SERVICE_UNAVAILABLE
 */

const URLHAUS_API_URL = (process.env.URLHAUS_API_URL || 'https://urlhaus-api.abuse.ch/v1/url/').trim();

/**
 * Protección anti-SSRF: bloquea IPs privadas, loopback, link-local y esquemas no HTTP(S)
 */
function isSafePublicUrl(rawUrl) {
  try {
    const normalized = rawUrl.includes('://') ? rawUrl : `https://${rawUrl}`;
    const parsed = new URL(normalized);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '::1' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function checkUrl(targetUrl) {
  const checkedAt = new Date().toISOString();
  const cleanUrl = String(targetUrl || '').trim();

  if (!cleanUrl || !isSafePublicUrl(cleanUrl)) {
    return {
      source: 'URLhaus (abuse.ch)',
      status: 'SERVICE_UNAVAILABLE',
      threatDetected: false,
      checkedAt,
      details: ['URL bloqueada por política anti-SSRF o formato inválido.']
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const body = new URLSearchParams({ url: cleanUrl });
    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Accept': 'application/json'
    };
    const authKey = (process.env.URLHAUS_AUTH_KEY || '').trim();
    if (authKey) {
      headers['Auth-Key'] = authKey;
    }
    const response = await fetch(URLHAUS_API_URL, {
      method: 'POST',
      headers,
      body: body.toString(),
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`URLhaus HTTP ${response.status}`);
    }

    const data = await response.json();
    if (data.query_status === 'ok') {
      return {
        source: 'URLhaus (abuse.ch)',
        status: 'THREAT_DETECTED',
        threatDetected: true,
        threatType: data.threat || 'malware_download',
        urlStatus: data.url_status || 'online',
        checkedAt,
        details: [`URLhaus (abuse.ch): URL reportada por amenaza (${data.threat || 'malware/phishing'}, estado: ${data.url_status || 'activo'}).`]
      };
    }

    return {
      source: 'URLhaus (abuse.ch)',
      status: 'NO_MATCH',
      threatDetected: false,
      checkedAt,
      details: ['URLhaus (abuse.ch): Sin coincidencias conocidas en la base de amenazas.']
    };
  } catch (error) {
    return {
      source: 'URLhaus (abuse.ch)',
      status: 'SERVICE_UNAVAILABLE',
      threatDetected: false,
      checkedAt,
      details: [`URLhaus (abuse.ch) no disponible temporalmente (${error.message}).`]
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

module.exports = {
  isSafePublicUrl,
  checkUrl
};
