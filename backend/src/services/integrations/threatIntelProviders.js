/**
 * SafeLink AI - Proveedores de Inteligencia de Amenazas e Infraestructura:
 *  - AbuseIPDB (reputación de IPs, sin clasificar por geolocalización)
 *  - AlienVault OTX (IoCs de dominios e IPs)
 *  - Have I Been Pwned (correos filtrados autorizados, nunca contraseñas)
 *  - IPinfo (datos técnicos de red/ASN, sin usar ubicación como prueba de fraude)
 */

const { isPublicIp, getCached, setCached, safeFetchJson } = require('./httpClient');
const { isProviderActive, recordProviderSuccess, recordProviderError } = require('./registry');

async function queryAbuseIpdb(ip) {
  const id = 'abuseipdb';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de ABUSEIPDB_API_KEY' };
  }
  if (!isPublicIp(ip)) {
    return { provider: id, available: false, reason: 'IP privada o inválida bloqueada por política anti-SSRF' };
  }

  const cacheKey = `abuseipdb:${ip}`;
  const cached = getCached(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  try {
    const res = await safeFetchJson(
      id,
      `https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(ip)}&maxAgeInDays=90`,
      {
        method: 'GET',
        headers: { Key: process.env.ABUSEIPDB_API_KEY.trim(), Accept: 'application/json' }
      }
    );
    recordProviderSuccess(id, res.latencyMs);
    const score = Number(res.data?.data?.abuseConfidenceScore || 0);
    const reports = Number(res.data?.data?.totalReports || 0);
    const out = {
      provider: id,
      available: true,
      threatDetected: score >= 50,
      abuseConfidenceScore: score,
      totalReports: reports,
      latencyMs: res.latencyMs,
      evidence: score >= 50
        ? `AbuseIPDB: IP con índice de abuso ${score}/100 (${reports} reportes recientes).`
        : `AbuseIPDB: IP con índice ${score}/100 (${reports} reportes en 90 días).`
    };
    setCached(cacheKey, out);
    return out;
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

async function queryAlienVaultOtx({ domain, ip } = {}) {
  const id = 'alienvault_otx';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de OTX_API_KEY' };
  }

  let endpoint = '';
  let cacheKey = '';
  if (domain) {
    endpoint = `https://otx.alienvault.com/api/v1/indicators/domain/${encodeURIComponent(domain)}/general`;
    cacheKey = `otx:domain:${domain}`;
  } else if (ip && isPublicIp(ip)) {
    endpoint = `https://otx.alienvault.com/api/v1/indicators/IPv4/${encodeURIComponent(ip)}/general`;
    cacheKey = `otx:ip:${ip}`;
  } else {
    return { provider: id, available: false, reason: 'Indicador inválido para AlienVault OTX' };
  }

  const cached = getCached(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  try {
    const res = await safeFetchJson(id, endpoint, {
      method: 'GET',
      headers: { 'X-OTX-API-KEY': process.env.OTX_API_KEY.trim(), Accept: 'application/json' }
    });
    recordProviderSuccess(id, res.latencyMs);
    const pulseCount = Number(res.data?.pulse_info?.count || 0);
    const out = {
      provider: id,
      available: true,
      threatDetected: pulseCount > 0,
      pulseCount,
      latencyMs: res.latencyMs,
      evidence: pulseCount > 0
        ? `AlienVault OTX: indicador presente en ${pulseCount} pulsos de inteligencia de amenazas.`
        : 'AlienVault OTX: sin pulsos activos reportados.'
    };
    setCached(cacheKey, out);
    return out;
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

async function queryHibpEmail(email) {
  const id = 'hibp';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de HIBP_API_KEY' };
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { provider: id, available: false, reason: 'Formato de correo inválido' };
  }

  try {
    const res = await safeFetchJson(
      id,
      `https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(cleanEmail)}?truncateResponse=true`,
      {
        method: 'GET',
        headers: {
          'hibp-api-key': process.env.HIBP_API_KEY.trim(),
          'user-agent': 'SafeLink-AI-CR/2.0'
        }
      }
    );
    recordProviderSuccess(id, res.latencyMs);
    const breaches = Array.isArray(res.data) ? res.data.map((b) => b.Name) : [];
    return {
      provider: id,
      available: true,
      threatDetected: breaches.length > 0,
      breachCount: breaches.length,
      breaches: breaches.slice(0, 10),
      latencyMs: res.latencyMs,
      evidence: `Have I Been Pwned: correo encontrado en ${breaches.length} filtración(es) histórica(s).`
    };
  } catch (err) {
    if (err.status === 404) {
      recordProviderSuccess(id, 0);
      return {
        provider: id,
        available: true,
        threatDetected: false,
        breachCount: 0,
        evidence: 'Have I Been Pwned: sin filtraciones públicas registradas para este correo.'
      };
    }
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

async function queryIpinfo(ip) {
  const id = 'ipinfo';
  if (!isProviderActive(id)) {
    return { provider: id, available: false, reason: 'Deshabilitada o pendiente de IPINFO_TOKEN' };
  }
  if (!isPublicIp(ip)) {
    return { provider: id, available: false, reason: 'IP privada o inválida' };
  }

  const cacheKey = `ipinfo:${ip}`;
  const cached = getCached(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  try {
    const res = await safeFetchJson(
      id,
      `https://ipinfo.io/${encodeURIComponent(ip)}?token=${encodeURIComponent(process.env.IPINFO_TOKEN.trim())}`,
      { method: 'GET', headers: { Accept: 'application/json' } }
    );
    recordProviderSuccess(id, res.latencyMs);
    const out = {
      provider: id,
      available: true,
      threatDetected: false, // La ubicación geográfica nunca es prueba de fraude
      org: res.data?.org || null,
      country: res.data?.country || null,
      latencyMs: res.latencyMs,
      evidence: `IPinfo: red ${res.data?.org || 'desconocida'} (${res.data?.country || 'N/D'}; dato técnico informativo, no indicador de fraude).`
    };
    setCached(cacheKey, out);
    return out;
  } catch (err) {
    recordProviderError(id, err);
    return { provider: id, available: false, error: err.message };
  }
}

module.exports = {
  queryAbuseIpdb,
  queryAlienVaultOtx,
  queryHibpEmail,
  queryIpinfo
};
