// Agente 2: LinkGuard AI
// Inspección de phishing, dominios homógrafos (typosquatting), VirusTotal v3 y razonamiento vía OpenRouter

const virusTotalService = require('../virusTotalService');
const urlhausService = require('../urlhausService');
const { askOpenRouterJson } = require('../openRouterService');
const { queryGoogleSafeBrowsing, queryRdap } = require('../integrations/urlAnalysisProviders');
const { adminConfigStore } = require('../adminConfigStore');

async function analyzeLink({ url }) {
  const findings = [];
  let riskScore = 0;
  const rawUrl = (url || '').trim();

  if (!rawUrl) {
    return {
      agent: 'linkGuard',
      displayName: 'LinkGuard AI',
      status: 'FAILED',
      provider: 'Motor Heurístico CR',
      riskScore: 0,
      verdict: 'SEGURO',
      isBlocked: false,
      findings: ['URL vacía o no proporcionada.']
    };
  }

  // 1. Detección de protocolo inseguro o IP directa
  if (/^http:\/\//i.test(rawUrl)) {
    riskScore += 15;
    findings.push('El enlace utiliza protocolo no cifrado HTTP en lugar del estándar seguro HTTPS.');
  }

  if (/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/.test(rawUrl)) {
    riskScore += 40;
    findings.push('La dirección redirige a una dirección IP numérica directa en lugar de un dominio registrado formalmente.');
  }

  // 2. Correlación de reputación con VirusTotal v3 + URLhaus + Google Safe Browsing + RDAP (IANA)
  const [vtResult, urlhausResult, gsbResult, rdapResult] = await Promise.all([
    virusTotalService.checkUrl(rawUrl),
    urlhausService.checkUrl(rawUrl),
    queryGoogleSafeBrowsing(rawUrl).catch(() => ({ available: false })),
    queryRdap(rawUrl).catch(() => ({ available: false }))
  ]);
  if (vtResult.positives > 0) {
    riskScore += Math.min(50, vtResult.positives * 2);
    findings.push(...vtResult.details);
  }
  if (urlhausResult.threatDetected) {
    riskScore += 55;
    findings.push(...urlhausResult.details);
  }
  if (gsbResult?.available && gsbResult.threatDetected) {
    riskScore += 60;
    findings.push(gsbResult.evidence);
  }
  if (rdapResult?.available && rdapResult.evidence) {
    findings.push(rdapResult.evidence);
  }

  // 3. Detección de caracteres homógrafos, acortadores, TLDs abusados y suplantación de marcas CR/globales
  const officialDomains = [
    'baccredomatic.com', 'bncr.fi.cr', 'bancobcr.com', 'bancopopular.fi.cr',
    'hacienda.go.cr', 'ccss.sa.cr', 'oij.go.cr', 'kolbi.cr', 'correos.go.cr',
    'libertycr.com', 'bccr.fi.cr', 'davivienda.cr', 'scotiabankcr.com',
    'promerica.fi.cr', 'lafise.com', 'ice.go.cr', 'aya.go.cr', 'cnfl.go.cr',
    'mopt.go.cr', 'cosevi.go.cr', 'ins-cr.com',
    'netflix.com', 'paypal.com', 'amazon.com', 'microsoft.com', 'live.com',
    'outlook.com', 'office.com', 'apple.com', 'icloud.com', 'google.com',
    'whatsapp.com', 'wa.me', 'instagram.com', 'facebook.com', 'meta.com',
    'dhl.com', 'fedex.com', 'spotify.com', 'uber.com', 'temu.com', 'binance.com'
  ];

  let hostname = '';
  let pathname = '';
  try {
    const parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
    hostname = parsed.hostname.toLowerCase();
    pathname = (parsed.pathname || '').toLowerCase();
  } catch {
    hostname = rawUrl.toLowerCase().split('/')[0];
  }

  const dynamicTrusted = (adminConfigStore.trustedDomains || [])
    .filter((d) => d.isActive && d.domain)
    .map((d) => d.domain.toLowerCase());
  const allOfficialDomains = [...new Set([...officialDomains, ...dynamicTrusted])];

  const isOfficialDomain = allOfficialDomains.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
  );

  if (hostname.includes('xn--')) {
    riskScore += 45;
    findings.push('Dominio con codificación Punycode (posible ataque de caracteres homógrafos IDN).');
  }

  const shortenerDomains = [
    'bit.ly', 'tinyurl.com', 't.co', 'cutt.ly', 'shorturl.at',
    'rebrand.ly', 'is.gd', 'ow.ly', 'rb.gy', 'goo.gl', 'tiny.cc'
  ];
  if (shortenerDomains.some((s) => hostname === s || hostname.endsWith(`.${s}`))) {
    riskScore += 30;
    findings.push(`Enlace acortado (${hostname}): oculta el dominio real de destino, técnica común en campañas de phishing.`);
  }

  if (!isOfficialDomain) {
    const brandRules = [
      // Entidades financieras y estatales de Costa Rica
      { label: 'BAC Credomatic', regex: /(^|[.-])bac([.-]|$)|baccredomatic|baccr/i },
      { label: 'Banco de Costa Rica (BCR)', regex: /bancobcr|(^|[.-])bcr([.-]|$)/i },
      { label: 'Banco Nacional (BNCR)', regex: /bncr|banconacional/i },
      { label: 'Banco Popular', regex: /bancopopular|(^|[.-])popular([.-]|$)/i },
      { label: 'Promerica / Davivienda / Scotiabank', regex: /promerica|davivienda|scotiabank|lafise/i },
      { label: 'Kölbi / Liberty / ICE', regex: /kolbi|libertycr|liberty-?(cr|factura|pago)/i },
      { label: 'Ministerio de Hacienda', regex: /hacienda/i },
      { label: 'CCSS', regex: /(^|[.-])ccss([.-]|$)/i },
      { label: 'SINPE Móvil', regex: /sinpe/i },
      { label: 'OIJ', regex: /(^|[.-])oij([.-]|$)/i },
      { label: 'Correos de Costa Rica / Paquetería', regex: /correos|paquete|encomienda|aduana/i },
      { label: 'Peajes / Marchamo / COSEVI', regex: /peaje|marchamo|cosevi|multa/i },
      // Marcas globales frecuentemente suplantadas en Costa Rica
      { label: 'Netflix', regex: /netflix/i },
      { label: 'PayPal', regex: /paypal/i },
      { label: 'Amazon', regex: /amazon/i },
      { label: 'Microsoft / Outlook', regex: /microsoft|outlook|office365|onedrive/i },
      { label: 'Apple / iCloud', regex: /apple|icloud/i },
      { label: 'Google / Gmail', regex: /google|gmail/i },
      { label: 'WhatsApp', regex: /whatsapp/i },
      { label: 'Instagram / Facebook / Meta', regex: /instagram|facebook|(^|[.-])meta([.-]|$)/i },
      { label: 'DHL / FedEx', regex: /(^|[.-])dhl([.-]|$)|fedex/i },
      { label: 'Binance / Cripto', regex: /binance|coinbase|crypto-?wallet/i }
    ];

    brandRules.forEach((rule) => {
      if (rule.regex.test(hostname)) {
        riskScore += 45;
        findings.push(`Suplantación de marca/entidad ("${rule.label}") en un dominio no oficial ("${hostname}").`);
      }
    });

    if (/\.(xyz|top|club|info|click|tk|ml|ga|cf|gq|work|site|online|buzz|vip|icu|loan|win|support|live)$/i.test(hostname)) {
      riskScore += 30;
      findings.push(`El dominio ("${hostname}") utiliza una extensión (TLD) frecuentemente abusada en campañas de phishing y estafas.`);
    }

    const hyphenCount = (hostname.match(/-/g) || []).length;
    if (hyphenCount >= 2) {
      riskScore += 20;
      findings.push(`Dominio con múltiples guiones ("${hostname}"), patrón característico de sitios clonados.`);
    }

    const phishingActionRx = /(login|signin|verify|verific|actualiz|update|billing|pago|pagar|pay|reclamar|premio|ganador|soporte|security|seguridad|codigo|token|auth|account|cuenta|suspend|bloque|confirm|identity|identidad)/i;
    if (phishingActionRx.test(hostname) || phishingActionRx.test(pathname)) {
      riskScore += 25;
      findings.push('La dirección incluye términos de captura de credenciales, pagos o verificación urgente en un dominio no oficial.');
    }
  }

  // 4. Análisis semántico de phishing y homógrafos vía OpenRouter (OPENROUTER_TEXT_MODEL)
  let provider = vtResult.source;
  let aiRecommendation = null;

  const aiResult = await askOpenRouterJson({
    systemPrompt: `Eres LinkGuard AI de SafeLink Costa Rica. Evalúas URLs y dominios para detectar phishing, typosquatting, homógrafos y suplantación de entidades costarricenses (BAC Credomatic, BNCR, BCR, Banco Popular, Hacienda, CCSS, Kölbi, SINPE Móvil).
Responde SOLO en JSON válido: {"riskScore": 0-100, "findings": ["indicador técnico 1"], "recommendation": "orientación preventiva clara sin causar pánico"}.`,
    userPrompt: `URL a inspeccionar: ${rawUrl}\nSeñales previas: ${findings.join(' | ') || 'Ninguna aún'}`
  });

  if (aiResult.usedOpenRouter && aiResult.parsed) {
    provider = `OpenRouter (${aiResult.model}) + ${vtResult.source}`;
    const aiScore = Number(aiResult.parsed.riskScore);
    if (!Number.isNaN(aiScore)) {
      riskScore = Math.max(riskScore, Math.min(100, Math.max(0, aiScore)));
    }
    if (Array.isArray(aiResult.parsed.findings)) {
      aiResult.parsed.findings.forEach(f => {
        if (typeof f === 'string' && f.trim() && !findings.includes(f.trim())) {
          findings.push(f.trim());
        }
      });
    }
    if (typeof aiResult.parsed.recommendation === 'string' && aiResult.parsed.recommendation.trim()) {
      aiRecommendation = aiResult.parsed.recommendation.trim();
    }
  }

  riskScore = Math.min(100, riskScore);
  const verdict = riskScore > 60 ? 'ALTO_RIESGO' : (riskScore > 20 ? 'POSIBLE_RIESGO' : 'SEGURO');
  const isBlocked = riskScore >= 65 || verdict === 'ALTO_RIESGO';

  return {
    agent: 'linkGuard',
    displayName: 'LinkGuard AI',
    status: 'SUCCESS',
    provider,
    riskScore,
    verdict,
    isBlocked,
    findings,
    recommendation: aiRecommendation || (riskScore > 20
      ? 'Orientación preventiva: evite hacer clic en este enlace y nunca digite números de cédula, pines o contraseñas en esta página.'
      : 'El dominio evaluado no presenta indicadores de riesgo conocidos en este momento.'),
    vtScans: vtResult.totalScans,
    externalThreatIntel: {
      urlhausStatus: urlhausResult.status,
      checkedAt: urlhausResult.checkedAt
    }
  };
}

module.exports = { analyzeLink };
