// Agente 3: ScamGuard AI
// Detección de patrones de urgencia, extorsión carcelaria y estafas vía WhatsApp/SMS en Costa Rica
// Conectado al servicio centralizado OpenRouter (OPENROUTER_TEXT_MODEL)

const { redactPII } = require('../../utils/piiRedactor');
const { askOpenRouterJson } = require('../openRouterService');
const { analyzeLink } = require('./linkGuard');

async function analyzeScamText({ messageText, channel = 'WHATSAPP' }) {
  const cleanText = redactPII(messageText || '').trim();
  if (!cleanText) {
    return {
      agent: 'scamGuard',
      displayName: 'ScamGuard AI',
      status: 'FAILED',
      provider: 'Motor Heurístico CR',
      riskScore: 0,
      verdict: 'SEGURO',
      findings: ['Mensaje vacío o no proporcionado.'],
      recommendation: 'Pegue el mensaje recibido por WhatsApp, SMS o redes sociales para analizarlo.',
      channel
    };
  }

  const findings = [];
  let riskScore = 0;

  // Patrones frecuentes de estafas en Costa Rica (Llamada carcelaria, falso premio, Hacienda, etc.)
  const scamPatterns = [
    {
      regex: /(llamada.*tripartita|abogado.*contador|firma digital|declaraci[oó]n de impuestos)/i,
      score: 35,
      desc: 'Patrón coincidente con estafa de llamada carcelaria / falso contador exigiendo trámites con firma digital.'
    },
    {
      regex: /(ha ganado.*premio|sorteo k[oö]lbi|veh[ií]culo nuevo|felicitaciones.*ganador)/i,
      score: 40,
      desc: 'Promesa de premios no solicitados con requisito de pago previo de "gastos administrativos" o recargas.'
    },
    {
      regex: /(c[oó]digo.*(envi[eé]|lleg[oó]|recib[ií]|sms|whatsapp|verificaci[oó]n|seguridad|compart|dar|pide)|reenv[ií]eme el sms|pantallazo de su whatsapp|token|otp|clave din[aá]mica|pin de acceso|n[uú]mero desconocido.*c[oó]digo)/i,
      score: 65,
      desc: 'Tentativa flagrante de robo de cuenta de WhatsApp, token bancario o apoderamiento de sesión digital mediante solicitud de código.'
    },
    {
      regex: /(sinpe m[oó]vil|le pagu[eé] de m[aá]s|me equivoqu[eé] en el n[uú]mero)/i,
      score: 30,
      desc: 'Modus operandi de falsa devolución de SINPE Móvil sin acreditación previa en cuenta destino.'
    },
    {
      regex: /(familiar en apuros|estoy en aduanas|maletas retenidas)/i,
      score: 45,
      desc: 'Campaña clásica de la maleta retenida o familiar ficticio en tránsito aduanero.'
    },
    {
      regex: /(ministerio de hacienda|embargo preventivo|multa oij|citaci[oó]n judicial).*(enlace|link|pagar|actualizar|urgente)/i,
      score: 45,
      desc: 'Suplantación de entidades oficiales (Hacienda / OIJ) usando amenazas legales y enlaces externos.'
    },
    {
      regex: /(paquete|encomienda|correos?\s+de\s+costa\s+rica|correo|dhl|fedex|entrega\s+pendiente|recogido\s+tu\s+paquete|aduana)/i,
      score: 40,
      desc: 'Posible estafa de falsa notificación de paquetería o Correos de Costa Rica (smishing).'
    },
    {
      regex: /(ingresa\s+a|entra\s+a|haz\s+clic|haga\s+clic|presiona|visita|abre)\s+.*(este\s+link|este\s+enlace|aqu[ií]|url|https?:\/\/)/i,
      score: 35,
      desc: 'Llamado a la acción sospechoso para ingresar a un enlace externo.'
    },
    {
      regex: /(cuenta\s+(bloqueada|suspendida|restringida)|verificar\s+tu\s+(identidad|cuenta)|actualiza\s+tus\s+datos|bcr|banco\s+nacional|bac\s+credomatic|banco\s+popular|scotiabank).*(link|enlace|urgente|24\s+horas|aqu[ií]|ingresa)/i,
      score: 45,
      desc: 'Suplantación bancaria o de servicios con urgencia artificial para capturar credenciales.'
    },
    {
      regex: /(hola\s+(mam[aá]|pap[aá]|t[ií][ao]|abuel[ao])|se\s+me\s+(cay[oó]|da[nñ][oó]|rob[oó])\s+el\s+(cel|celular|tel[eé]fono)|este\s+es\s+mi\s+n[uú]mero\s+nuevo).*(transferencia|sinpe|plata|dinero|emergencia|pasar|pasarme|favor|devuelvo|\d+\s*mil)/i,
      score: 65,
      desc: 'Estafa clásica de "familiar con número nuevo" solicitando transferencia o SINPE urgente.'
    },
    {
      regex: /(reclutador[a]?|recursos\s+humanos|trabajo\s+remoto).*(tiktok|amazon|youtube|likes|me\s+gusta|d[oó]lares?\s+diarios?|desde\s+tu\s+celular)/i,
      score: 55,
      desc: 'Estafa de falsa oferta laboral por WhatsApp (click-farm de likes en TikTok, YouTube o Amazon).'
    },
    {
      regex: /(invierte|inversi[oó]n|trading|cripto|bitcoin).*(duplica|garantizado|sin\s+riesgo|48\s+horas|24\s+horas|cupos\s+limitados|rendimiento)/i,
      score: 60,
      desc: 'Posible estafa financiera de inversión o trading cripto con ganancias garantizadas sin riesgo.'
    },
    {
      regex: /(peaje|multa|marchamo|cosevi|recargos?).*(pago\s+pendiente|ingresando|enlace|link|https?:\/\/|pagar)/i,
      score: 50,
      desc: 'Posible smishing de falso cobro de peaje, multa o marchamo con enlace fraudulento.'
    }
  ];

  scamPatterns.forEach(pattern => {
    if (pattern.regex.test(cleanText)) {
      riskScore += pattern.score;
      findings.push(pattern.desc);
    }
  });

  // Escaneo cruzado de URLs embebidas dentro del mensaje (LinkGuard)
  const embeddedUrls = (String(messageText || '').match(/https?:\/\/[^\s<>"')]+/gi) || []).slice(0, 3);
  for (const rawEmbeddedUrl of embeddedUrls) {
    const cleanUrl = rawEmbeddedUrl.replace(/[.,;!?]+$/, '');
    try {
      const linkRes = await analyzeLink({ url: cleanUrl });
      if (linkRes && linkRes.riskScore > 0) {
        riskScore = Math.max(riskScore, linkRes.riskScore);
        (linkRes.findings || []).forEach((f) => {
          const tagged = `[Enlace en mensaje] ${f}`;
          if (!findings.includes(tagged)) findings.push(tagged);
        });
      }
    } catch {
      // Continuar si un enlace secundario falla
    }
  }

  // Análisis semántico con OpenRouter (OPENROUTER_TEXT_MODEL)
  let provider = 'Motor Heurístico CR';
  let aiRecommendation = null;

  const aiResult = await askOpenRouterJson({
    systemPrompt: `Eres ScamGuard AI de SafeLink Costa Rica. Analizas mensajes sospechosos (WhatsApp, SMS, redes sociales) ya sanitizados de PII para detectar patrones de urgencia, extorsión carcelaria, falsos funcionarios de Hacienda/OIJ, secuestro de WhatsApp o estafas de SINPE Móvil en Costa Rica.
Responde SOLO en JSON válido: {"riskScore": 0-100, "findings": ["indicador 1"], "recommendation": "orientación preventiva clara sin causar pánico"}.`,
    userPrompt: `Canal: ${channel}\nMensaje sanitizado: ${cleanText}`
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
  const verdict = riskScore > 60 ? 'ALTO_RIESGO' : (riskScore > 20 ? 'POSIBLE_RIESGO' : 'SEGURO');

  return {
    agent: 'scamGuard',
    displayName: 'ScamGuard AI',
    status: 'SUCCESS',
    provider,
    riskScore,
    verdict,
    findings,
    recommendation: aiRecommendation || (riskScore > 20
      ? 'Orientación preventiva: desconfíe de la autenticidad del mensaje. No entregue códigos, no realice transferencias y verifique llamando al número guardado previamente de su contacto.'
      : 'El mensaje analizado no muestra los vectores comunes de manipulación social identificados en el país.'),
    channel
  };
}

module.exports = { analyzeScamText };
