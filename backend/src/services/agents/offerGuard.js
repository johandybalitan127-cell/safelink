// Agente 5: OfferGuard AI
// Detección de ofertas laborales fraudulentas y esquemas piramidales dirigidos a Costa Rica
// Conectado al servicio centralizado OpenRouter (OPENROUTER_TEXT_MODEL)

const { redactPII } = require('../../utils/piiRedactor');
const { askOpenRouterJson } = require('../openRouterService');

async function analyzeJobOffer({ offerText, companyName }) {
  const cleanText = redactPII(offerText || '').trim();
  if (!cleanText) {
    return {
      agent: 'offerGuard',
      displayName: 'OfferGuard AI',
      status: 'FAILED',
      provider: 'Motor Heurístico CR',
      riskScore: 0,
      verdict: 'SEGURO',
      findings: ['Descripción de la oferta vacía o no proporcionada.'],
      recommendation: 'Pegue la oferta laboral o comercial que desea evaluar.',
      companyEvaluated: companyName || 'No indicada'
    };
  }

  const findings = [];
  let riskScore = 0;

  // Modus operandi frecuentes en reclutamiento fraudulento en Costa Rica
  const offerRedFlags = [
    {
      regex: /(pago en d[oó]lares diarios|gan[ae]s?\s+(de\s+)?\$?\d+.*(por\s+d[ií]a|al\s+d[ií]a|diarios)|ingresos? f[aá]ciles?|sin experiencia( previa)?)/i,
      score: 35,
      desc: 'Salario o retribución económica inverosímil para tareas sencillas sin experiencia.'
    },
    {
      regex: /(dar\s+(likes?|me\s+gusta)\s+a\s+videos?|rese[nñ]as?\s+en\s+google\s+maps|evaluar productos de amazon|calificar hoteles|misiones prepagadas|tiktok|youtube)/i,
      score: 45,
      desc: 'Esquema de tareas fraudulentas (Click-farm scam) que exige depósitos para "desbloquear comisiones acumuladas".'
    },
    {
      regex: /(comprar equipo de trabajo|dep[oó]sito.*ex[aá]menes m[eé]dicos|pago de uniforme previo|inversi[oó]n inicial|dep[oó]sito previo|(debe\s+)?depositar.*(sinpe|colones|d[oó]lares|activar|uniforme|plataforma|capacitaci[oó]n))/i,
      score: 55,
      desc: 'Violación laboral y estafa: exigencia de pagos o depósitos previos por SINPE a la persona candidata antes de iniciar labores.'
    },
    {
      regex: /(telegram|contacto (solo|exclusivamente) por (whatsapp|telegram)|sin entrevista formal)/i,
      score: 30,
      desc: 'Canales informales de contratación (Telegram/WhatsApp) que evitan correos corporativos y registros patronales en la CCSS.'
    },
    {
      regex: /(rentabilidad garantizada|duplica tu inversi[oó]n|cripto.*sin riesgo)/i,
      score: 45,
      desc: 'Promesa de rendimientos financieros garantizados típica de esquemas Ponzi o piramidales.'
    }
  ];

  offerRedFlags.forEach(flag => {
    if (flag.regex.test(cleanText)) {
      riskScore += flag.score;
      findings.push(flag.desc);
    }
  });

  // Análisis semántico con OpenRouter (OPENROUTER_TEXT_MODEL)
  let provider = 'Motor Heurístico CR';
  let aiRecommendation = null;

  const aiResult = await askOpenRouterJson({
    systemPrompt: `Eres OfferGuard AI de SafeLink Costa Rica. Detectas ofertas laborales fraudulentas, click-farms, esquemas piramidales y estafas que piden depósitos previos para exámenes médicos, equipo o uniformes.
Responde SOLO en JSON válido: {"riskScore": 0-100, "findings": ["indicio 1"], "recommendation": "orientación preventiva clara"}.`,
    userPrompt: `Empresa mencionada: ${companyName || 'No indicada'}\nOferta sanitizada: ${cleanText}`
  });

  if (aiResult.usedOpenRouter && aiResult.parsed) {
    provider = `OpenRouter (${aiResult.model})`;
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
  const verdict = riskScore >= 60 ? 'ALTO_RIESGO' : (riskScore >= 25 ? 'POSIBLE_RIESGO' : 'SEGURO');

  return {
    agent: 'offerGuard',
    displayName: 'OfferGuard AI',
    status: 'SUCCESS',
    provider,
    riskScore,
    verdict,
    findings,
    recommendation: aiRecommendation || (riskScore > 25
      ? 'Orientación preventiva: ninguna empresa legítima en Costa Rica le solicitará dinero para exámenes o uniforme para poder contratarle. Verifique que la empresa esté registrada en la CCSS.'
      : 'La propuesta laboral no presenta indicios evidentes de fraude, sin embargo verifique siempre el contrato laboral por escrito.'),
    companyEvaluated: companyName || 'No indicada'
  };
}

module.exports = { analyzeJobOffer };
