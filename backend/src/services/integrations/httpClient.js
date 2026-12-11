/**
 * SafeLink AI - Capa HTTP segura para integraciones externas
 * Incluye: protección anti-SSRF, sanitización contra prompt injection,
 * caché en memoria con TTL, timeouts, reintentos controlados y circuit breaker.
 */

const cacheStore = new Map();
const circuitBreakers = new Map();

const CIRCUIT_FAILURE_THRESHOLD = 3;
const CIRCUIT_RESET_MS = 60 * 1000;

/**
 * Protección anti-SSRF: bloquea IPs privadas, loopback, link-local y esquemas no HTTP(S).
 */
function isSafePublicUrl(rawUrl) {
  try {
    const str = String(rawUrl || '').trim();
    if (!str || str.length > 2048) return false;
    const normalized = /^https?:\/\//i.test(str) ? str : `https://${str}`;
    const parsed = new URL(normalized);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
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

/**
 * Verifica que una IP IPv4 sea pública (no privada, loopback ni metadatos cloud).
 */
function isPublicIp(ip) {
  const clean = String(ip || '').trim();
  const match = clean.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return false;
  const [a, b, c, d] = match.slice(1).map(Number);
  if ([a, b, c, d].some((n) => n < 0 || n > 255)) return false;
  if (a === 10 || a === 127 || a === 0) return false;
  if (a === 169 && b === 254) return false;
  if (a === 192 && b === 168) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a >= 224) return false;
  return true;
}

/**
 * Detecta si una URL parece contener tokens sensibles o parámetros privados
 * (para evitar enviarla a escáneres públicos como urlscan.io).
 */
function containsSensitiveUrlParams(rawUrl) {
  return /(token=|auth=|session=|key=|password=|secret=|jwt=|code=|otp=|signature=)/i.test(
    String(rawUrl || '')
  );
}

/**
 * Sanitiza contenido no confiable para reducir riesgo de prompt injection.
 */
function sanitizeUntrustedText(text, maxLength = 4000) {
  const raw = String(text || '').replace(/\u0000/g, '').trim();
  return raw.slice(0, maxLength);
}

function getCached(key) {
  const entry = cacheStore.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cacheStore.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value, ttlMs = 5 * 60 * 1000) {
  if (cacheStore.size > 500) {
    const firstKey = cacheStore.keys().next().value;
    cacheStore.delete(firstKey);
  }
  cacheStore.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function clearCache() {
  cacheStore.clear();
}

function isCircuitOpen(providerId) {
  const cb = circuitBreakers.get(providerId);
  if (!cb || !cb.openedAt) return false;
  if (Date.now() - cb.openedAt > CIRCUIT_RESET_MS) {
    circuitBreakers.set(providerId, { failures: 0, openedAt: null });
    return false;
  }
  return true;
}

function recordCircuitSuccess(providerId) {
  circuitBreakers.set(providerId, { failures: 0, openedAt: null });
}

function recordCircuitFailure(providerId) {
  const cb = circuitBreakers.get(providerId) || { failures: 0, openedAt: null };
  cb.failures += 1;
  if (cb.failures >= CIRCUIT_FAILURE_THRESHOLD) {
    cb.openedAt = Date.now();
  }
  circuitBreakers.set(providerId, cb);
}

function resetCircuitBreakers() {
  circuitBreakers.clear();
}

/**
 * Fetch controlado con timeout, reintento ante errores transitorios y circuit breaker.
 */
async function safeFetchJson(providerId, url, options = {}, config = {}) {
  const { timeoutMs = 8000, retries = 1 } = config;

  if (isCircuitOpen(providerId)) {
    const err = new Error(`Circuit breaker activo temporalmente para ${providerId}`);
    err.code = 'CIRCUIT_OPEN';
    throw err;
  }

  let lastError = null;
  const startedAt = Date.now();

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });
      clearTimeout(timer);

      const latencyMs = Date.now() - startedAt;

      if (response.status === 401 || response.status === 403) {
        const err = new Error(`Error de autenticación HTTP ${response.status}`);
        err.status = response.status;
        err.code = 'AUTH_ERROR';
        throw err;
      }

      if (response.status === 429) {
        const err = new Error('Límite de consultas alcanzado (HTTP 429)');
        err.status = 429;
        err.code = 'RATE_LIMITED';
        throw err;
      }

      if (response.status >= 500 && attempt < retries) {
        lastError = new Error(`Error de servidor HTTP ${response.status}`);
        lastError.status = response.status;
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }

      const text = await response.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = { rawText: text };
      }

      if (!response.ok) {
        const err = new Error(`HTTP ${response.status}`);
        err.status = response.status;
        err.data = data;
        throw err;
      }

      recordCircuitSuccess(providerId);
      return { ok: true, status: response.status, latencyMs, data };
    } catch (err) {
      clearTimeout(timer);
      if (err.name === 'AbortError') {
        const timeoutErr = new Error(`Tiempo de espera agotado (${timeoutMs} ms)`);
        timeoutErr.code = 'TIMEOUT';
        lastError = timeoutErr;
      } else {
        lastError = err;
      }

      if (['AUTH_ERROR', 'RATE_LIMITED'].includes(err.code) || attempt >= retries) {
        if (!['AUTH_ERROR', 'RATE_LIMITED'].includes(err.code)) {
          recordCircuitFailure(providerId);
        }
        throw lastError;
      }
      await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
    }
  }

  throw lastError;
}

module.exports = {
  isSafePublicUrl,
  isPublicIp,
  containsSensitiveUrlParams,
  sanitizeUntrustedText,
  getCached,
  setCached,
  clearCache,
  isCircuitOpen,
  recordCircuitSuccess,
  recordCircuitFailure,
  resetCircuitBreakers,
  safeFetchJson
};
