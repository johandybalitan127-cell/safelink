/**
 * SafeLink AI - Proveedores de Análisis de URLs y Dominios:
 *  - VirusTotal API v3 (URLs, dominios, IPs y hashes)
 *  - Google Safe Browsing (v4/v5)
 *  - URLhaus (abuse.ch con Auth-Key)
 *  - PhishTank (disponibilidad condicional)
 *  - urlscan.io (prioriza búsqueda de análisis existentes, sin publicar URLs privadas)
 *  - RDAP (ICANN / IANA bootstrap oficial https://data.iana.org/rdap/dns.json)
 */

const {
  isSafePublicUrl,
  isPublicIp,
  containsSensitiveUrlParams,
  getCached,
  setCached,
  safeFetchJson
} = require('./httpClient');
const {
  isProviderActive,
  recordProviderSuccess,
  recordProviderError
} = require('./registry');

function extractHostname(rawUrl) {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    return new URL(normalized).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function encodeVtUrlId(targetUrl) {
  return Buffer.from(String(targetUrl || '').trim())
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * 1. VirusTotal API v3 (URL, dominio, IP o hash SHA-256)
 */
async function queryVirusTotal({ url, domain, ip, hash } = {}) {
  const id = 'virustotal';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de VIRUSTOTAL_API_KEY' };
  }

  const apiKey = process.env.VIRUSTOTAL_API_KEY.trim();
  let endpoint = '';
  let cacheKey = '';

  if (url) {
    if (!isSafePublicUrl(url)) return { provider: id, available: false, reason: 'URL bloqueada por política anti-SSRF' };
    endpoint = `https://www.virustotal.com/api/v3/urls/${encodeVtUrlId(url)}`;
    cacheKey = `vt:url:${url}`;
  } else if (domain) {
    endpoint = `https://www.virustotal.com/api/v3/domains/${encodeURIComponent(domain)}`;
    cacheKey = `vt:domain:${domain}`;
  } else if (ip) {
    if (!isPublicIp(ip)) return { provider: id, available: false, reason: 'IP privada o inválida' };
    endpoint = `https://www.virustotal.com/api/v3/ip_addresses/${encodeURIComponent(ip)}`;
    cacheKey = `vt:ip:${ip}`;
  } else if (hash) {
    endpoint = `https://www.virustotal.com/api/v3/files/${encodeURIComponent(hash)}`;
    cacheKey = `vt:hash:${hash}`;
  } else {
    return { provider: id, available: false, reason: 'Parámetro requerido: url, domain, ip o hash' };
  }

  const cached = getCached(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  try {
    const res = await safeFetchJson(id, endpoint, {
      method: 'GET',
      headers: { 'x-apikey': apiKey, Accept: 'application/json' }
    });
    recordProviderSuccess(id, res.latencyMs);
    const stats = res.data?.data?.attributes?.last_analysis_stats || {};
    const malicious = Number(stats.malicious || 0);
    const suspicious = Number(stats.suspicious || 0);
    const total = malicious + suspicious + Number(stats.harmless || 0) + Number(stats.undetected || 0);
    const result = {
      provider: id,
      available: true,
      threatDetected: malicious > 0 || suspicious > 0,
      malicious,
      suspicious,
      totalEngines: total,
      latencyMs: res.latencyMs,
      evidence: malicious > 0 || suspicious > 0
        ? `VirusTotal: ${malicious} motores maliciosos y ${suspicious} sospechosos de ${total}.`
        : `VirusTotal: 0 detecciones negativas en ${total} motores (no garantiza ausencia total de riesgo).`
    };
    setCached(cacheKey, result);
    return result;
  } catch (err) {
    if (err.status === 404) {
      recordProviderSuccess(id, 0);
      return {
        provider: id,
        available: true,
        threatDetected: false,
        malicious: 0,
        suspicious: 0,
        evidence: 'VirusTotal: sin historial previo para este indicador.'
      };
    }
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

/**
 * 2. Google Safe Browsing (threatMatches:find)
 */
async function queryGoogleSafeBrowsing(targetUrl) {
  const id = 'google_safe_browsing';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de GOOGLE_SAFE_BROWSING_API_KEY' };
  }
  if (!isSafePublicUrl(targetUrl)) {
    return { provider: id, available: false, reason: 'URL bloqueada por política anti-SSRF' };
  }

  const cacheKey = `gsb:${targetUrl}`;
  const cached = getCached(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY.trim();
  const endpoint = `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await safeFetchJson(id, endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client: { clientId: 'safelink-ai-cr', clientVersion: '2.0.0' },
        threatInfo: {
          threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
          platformTypes: ['ANY_PLATFORM'],
          threatEntryTypes: ['URL'],
          threatEntries: [{ url: targetUrl }]
        }
      })
    });
    recordProviderSuccess(id, res.latencyMs);
    const matches = Array.isArray(res.data?.matches) ? res.data.matches : [];
    const threatDetected = matches.length > 0;
    const result = {
      provider: id,
      available: true,
      threatDetected,
      matches: matches.map((m) => m.threatType),
      latencyMs: res.latencyMs,
      evidence: threatDetected
        ? `Google Safe Browsing: amenaza reportada (${matches.map((m) => m.threatType).join(', ')}).`
        : 'Google Safe Browsing: sin coincidencias en listas públicas de phishing/malware.'
    };
    setCached(cacheKey, result);
    return result;
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

/**
 * 3. URLhaus (abuse.ch) con soporte de Auth-Key oficial
 */
async function queryUrlhaus(targetUrl) {
  const id = 'urlhaus';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de URLHAUS_AUTH_KEY' };
  }
  if (!isSafePublicUrl(targetUrl)) {
    return { provider: id, available: false, reason: 'URL bloqueada por política anti-SSRF' };
  }

  const cacheKey = `urlhaus:${targetUrl}`;
  const cached = getCached(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  const authKey = (process.env.URLHAUS_AUTH_KEY || '').trim();
  const endpoint = (process.env.URLHAUS_API_URL || 'https://urlhaus-api.abuse.ch/v1/url/').trim();

  try {
    const res = await safeFetchJson(id, endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
        'Auth-Key': authKey
      },
      body: new URLSearchParams({ url: targetUrl }).toString()
    });
    recordProviderSuccess(id, res.latencyMs);
    const threatDetected = res.data?.query_status === 'ok';
    const result = {
      provider: id,
      available: true,
      threatDetected,
      threatType: res.data?.threat || null,
      latencyMs: res.latencyMs,
      evidence: threatDetected
        ? `URLhaus (abuse.ch): URL reportada (${res.data?.threat || 'malware'}, estado: ${res.data?.url_status || 'activo'}).`
        : 'URLhaus (abuse.ch): sin coincidencias en la base de amenazas.'
    };
    setCached(cacheKey, result);
    return result;
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

/**
 * 4. PhishTank
 */
async function queryPhishTank(targetUrl) {
  const id = 'phishtank';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de PHISHTANK_API_KEY' };
  }
  if (!isSafePublicUrl(targetUrl)) {
    return { provider: id, available: false, reason: 'URL bloqueada por política anti-SSRF' };
  }

  const apiKey = process.env.PHISHTANK_API_KEY.trim();
  try {
    const res = await safeFetchJson(id, 'https://checkurl.phishtank.com/checkurl/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'phishtank/safelink-ai-cr'
      },
      body: new URLSearchParams({
        url: targetUrl,
        format: 'json',
        app_key: apiKey
      }).toString()
    });
    recordProviderSuccess(id, res.latencyMs);
    const inDb = Boolean(res.data?.results?.in_database && res.data?.results?.valid);
    return {
      provider: id,
      available: true,
      threatDetected: inDb,
      latencyMs: res.latencyMs,
      evidence: inDb
        ? 'PhishTank: enlace confirmado en registros comunitarios de phishing.'
        : 'PhishTank: sin registro confirmado de phishing.'
    };
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

/**
 * 5. urlscan.io — prioriza búsqueda de análisis existentes y evita publicar URLs privadas/con tokens
 */
async function queryUrlscan(targetUrl) {
  const id = 'urlscan';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de URLSCAN_API_KEY' };
  }
  if (!isSafePublicUrl(targetUrl)) {
    return { provider: id, available: false, reason: 'URL bloqueada por política anti-SSRF' };
  }
  if (containsSensitiveUrlParams(targetUrl)) {
    return {
      provider: id,
      available: false,
      reason: 'URL omitida en urlscan.io porque contiene posibles tokens o parámetros sensibles.'
    };
  }

  const domain = extractHostname(targetUrl);
  const cacheKey = `urlscan:${domain}`;
  const cached = getCached(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  const apiKey = process.env.URLSCAN_API_KEY.trim();
  const endpoint = `https://urlscan.io/api/v1/search/?q=domain:${encodeURIComponent(domain)}&size=5`;

  try {
    const res = await safeFetchJson(id, endpoint, {
      method: 'GET',
      headers: { 'API-Key': apiKey, Accept: 'application/json' }
    });
    recordProviderSuccess(id, res.latencyMs);
    const results = Array.isArray(res.data?.results) ? res.data.results : [];
    const maliciousCount = results.filter((r) => r?.verdicts?.overall?.malicious).length;
    const out = {
      provider: id,
      available: true,
      threatDetected: maliciousCount > 0,
      scansFound: results.length,
      latencyMs: res.latencyMs,
      evidence: maliciousCount > 0
        ? `urlscan.io: ${maliciousCount} de ${results.length} análisis previos marcaron el dominio como malicioso.`
        : `urlscan.io: ${results.length} análisis públicos previos consultados sin veredicto malicioso.`
    };
    setCached(cacheKey, out);
    return out;
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

/**
 * 7. RDAP (ICANN / IANA bootstrap oficial: https://data.iana.org/rdap/dns.json)
 * No requiere API key. No clasifica un dominio reciente como fraudulento automáticamente.
 */
async function queryRdap(targetUrlOrDomain) {
  const id = 'rdap';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Proveedor RDAP deshabilitado' };
  }

  const domain = extractHostname(targetUrlOrDomain);
  if (!domain || !domain.includes('.') || isPublicIp(domain)) {
    return { provider: id, available: false, reason: 'Dominio inválido para consulta RDAP' };
  }

  const cacheKey = `rdap:${domain}`;
  const cached = getCached(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  try {
    // 1. Obtener bootstrap oficial IANA (cacheado 24h)
    let bootstrap = getCached('iana:rdap:dns');
    if (!bootstrap) {
      const bootRes = await safeFetchJson(id, 'https://data.iana.org/rdap/dns.json', {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });
      bootstrap = bootRes.data;
      setCached('iana:rdap:dns', bootstrap, 24 * 60 * 60 * 1000);
    }

    const parts = domain.split('.');
    const tld = parts[parts.length - 1];
    const rootDomain = parts.length >= 2 ? `${parts[parts.length - 2]}.${tld}` : domain;

    let rdapBase = null;
    if (Array.isArray(bootstrap?.services)) {
      for (const [tlds, servers] of bootstrap.services) {
        if (Array.isArray(tlds) && tlds.includes(tld) && Array.isArray(servers) && servers[0]) {
          rdapBase = servers[0].replace(/\/+$/, '');
          break;
        }
      }
    }

    if (!rdapBase) {
      recordProviderSuccess(id, 0);
      return {
        provider: id,
        available: true,
        threatDetected: false,
        domain: rootDomain,
        evidence: `RDAP (IANA): el TLD ".${tld}" no publica un servidor RDAP en el registro bootstrap de IANA.`
      };
    }

    const res = await safeFetchJson(id, `${rdapBase}/domain/${encodeURIComponent(rootDomain)}`, {
      method: 'GET',
      headers: { Accept: 'application/rdap+json, application/json' }
    });
    recordProviderSuccess(id, res.latencyMs);

    const events = Array.isArray(res.data?.events) ? res.data.events : [];
    const regEvent = events.find((e) => e.eventAction === 'registration');
    const registrationDate = regEvent?.eventDate || null;
    let domainAgeDays = null;
    if (registrationDate) {
      const diffMs = Date.now() - new Date(registrationDate).getTime();
      if (!Number.isNaN(diffMs) && diffMs >= 0) {
        domainAgeDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      }
    }

    const statusList = Array.isArray(res.data?.status) ? res.data.status : [];
    const out = {
      provider: id,
      available: true,
      threatDetected: false, // Nunca clasificar dominio reciente como fraude por sí solo
      isNewlyRegistered: domainAgeDays !== null && domainAgeDays < 30,
      domain: rootDomain,
      registrationDate,
      domainAgeDays,
      status: statusList,
      latencyMs: res.latencyMs,
      evidence: registrationDate
        ? `RDAP (IANA): dominio ${rootDomain} registrado el ${registrationDate.slice(0, 10)} (antigüedad aprox. ${domainAgeDays} días; la antigüedad por sí sola no prueba fraude).`
        : `RDAP (IANA): información pública consultada para ${rootDomain} sin fecha de registro expuesta.`
    };
    setCached(cacheKey, out, 30 * 60 * 1000);
    return out;
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

module.exports = {
  extractHostname,
  queryVirusTotal,
  queryGoogleSafeBrowsing,
  queryUrlhaus,
  queryPhishTank,
  queryUrlscan,
  queryRdap
};
