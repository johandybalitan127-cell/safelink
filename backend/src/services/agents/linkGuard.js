// Agente 2: LinkGuard AI
// Inspección de phishing, dominios homógrafos (typosquatting), VirusTotal v3 y razonamiento vía OpenRouter

const virusTotalService = require('../virusTotalService');
const urlhausService = require('../urlhausService');
const { askOpenRouterJson } = require('../openRouterService');
const { queryGoogleSafeBrowsing, queryRdap } = require('../integrations/urlAnalysisProviders');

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

  // 3. Detección de caracteres homógrafos y Typosquatting bancario de Costa Rica (solo sobre hostname real)
  const officialDomains = [
    'baccredomatic.com', 'bncr.fi.cr', 'bancobcr.com', 'bancopopular.fi.cr',
    'hacienda.go.cr', 'ccss.sa.cr', 'oij.go.cr', 'kolbi.cr',
    'libertycr.com', 'bccr.fi.cr', 'davivienda.cr', 'scotiabankcr.com'
  ];

  let hostname = '';
  try {
    const parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
    hostname = parsed.hostname.toLowerCase();
  } catch {
    hostname = rawUrl.toLowerCase().split('/')[0];
  }

  const isOfficialDomain = officialDomains.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
  );

  if (hostname.includes('xn--')) {
    riskScore += 45;
    findings.push('Dominio con codificación Punycode (posible ataque de caracteres homógrafos IDN).');
  }

  if (!isOfficialDomain) {
    const brandRules = [
      { label: 'bac', regex: /(^|[.-])bac([.-]|$)|baccredomatic|baccr/i },
      { label: 'bancobcr', regex: /bancobcr|bcr-?(seguridad|virtual|login)/i },
      { label: 'bncr', regex: /bncr|banconacional/i },
      { label: 'popular', regex: /bancopopular|(^|[.-])popular([.-]|$)/i },
      { label: 'kolbi', regex: /kolbi/i },
      { label: 'liberty', regex: /libertycr|liberty-?(cr|factura|pago)/i },
      { label: 'hacienda', regex: /hacienda/i },
      { label: 'ccss', regex: /(^|[.-])ccss([.-]|$)/i },
      { label: 'sinpe', regex: /sinpe/i },
      { label: 'oij', regex: /(^|[.-])oij([.-]|$)/i }
    ];

    brandRules.forEach((rule) => {
      if (rule.regex.test(hostname)) {
        riskScore += 35;
        findings.push(`Uso de palabra clave institucional ("${rule.label}") en un dominio ("${hostname}") que no pertenece a los registros oficiales de Costa Rica.`);
      }
    });

    if (/\.(xyz|top|club|info|click|tk|ml)$/i.test(hostname) && riskScore > 0) {
      riskScore += 15;
      findings.push('El dominio utiliza un TLD de alto riesgo frecuentemente asociado a campañas de phishing.');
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
