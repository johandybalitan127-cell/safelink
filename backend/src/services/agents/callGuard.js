// Agente 9: CallGuard AI
// Detección de llamadas telefónicas fraudulentas en Costa Rica (llamadas carcelarias, falsos OIJ/Hacienda,
// llamadas tripartitas, secuestro virtual). Acepta transcripción de texto o un adjunto de audio/imagen
// (grabación de llamada, captura del registro de llamadas) analizado con OPENROUTER_AUDIO_MODEL / OPENROUTER_VISION_MODEL.

const { redactPII } = require('../../utils/piiRedactor');
const { askOpenRouterJson, askOpenRouterMultimodalJson, getAudioModel } = require('../openRouterService');

const CALL_PATTERNS = [
  {
    regex: /(llamada.*tripartita|tripartita|conferencia a tres)/i,
    score: 35,
    desc: 'Llamada tripartita: técnica para aislar a la víctima y que no consulte a su banco o familia.'
  },
  {
    regex: /(\bOIJ\b|fiscal[ií]a|juzgado|polic[ií]a judicial|agente judicial|expediente judicial)/i,
    score: 25,
    desc: 'Suplantación de autoridad judicial (OIJ, Fiscalía o Juzgado).'
  },
  {
    regex: /(c[aá]rcel|preso|orden de captura|detenci[oó]n|arresto|le van a meter)/i,
    score: 30,
    desc: 'Amenaza de cárcel o arresto para generar pánico.'
  },
  {
    regex: /(no (le )?(cuelgue|corte|cuelgue la llamada)|no hable con nadie|es confidencial|no le diga a nadie|secreto)/i,
    score: 30,
    desc: 'Instrucción de no colgar o de mantener la llamada en secreto (aislamiento de la víctima).'
  },
  {
    regex: /(transfer|dep[oó]sito|pague|fianza|consignaci[oó]n|garant[ií]a|sinpe)/i,
    score: 30,
    desc: 'Solicitud de pago o transferencia inmediata como fianza o garantía.'
  },
  {
    regex: /(codigo|6\s*digitos|token|otp|clave dinamica|\bpin\b|contrasena|sms)/i,
    score: 45,
    desc: 'Solicitud de códigos de 6 dígitos, SMS, tokens, OTP o claves durante la llamada.'
  },
  {
    regex: /(compra sospechosa|cargo no reconocido|seguridad del banco|departamento de fraudes|bloqueo preventivo)/i,
    score: 35,
    desc: 'Pretexto clásico de falso funcionario de "seguridad del banco" reportando compras sospechosas.'
  },
  {
    regex: /(hacienda|\bbac\b|bncr|\bbcr\b|firma digital|contador|banco)/i,
    score: 15,
    desc: 'Mención de entidad financiera o fiscal (posible suplantación).'
  },
  {
    regex: /(familiar|secuestr|accidente|hospital|extorsi[oó]n|le tengo a su|sobrino|su hijo)/i,
    score: 40,
    desc: 'Posible secuestro virtual o llamada de un familiar en apuros.'
  }
];

const CALL_TASK = `Eres CallGuard AI de SafeLink Costa Rica. Analizas llamadas telefónicas sospechosas para detectar estafas.
Si recibes audio, transcríbelo o resúmelo en español. Si recibes una imagen, describe el registro de llamadas o la pantalla visible.
Señales de alerta: suplantación de OIJ, Fiscalía, Hacienda o bancos; llamadas tripartitas; amenazas de cárcel; pedido de códigos, tokens o transferencias; instrucciones de no colgar o de guardar secreto; secuestro virtual o familiar en apuros; presión emocional o urgencia.
Responde SOLO en JSON válido: {"transcript": "transcripción o descripción breve y sanitizada", "riskScore": 0-100, "findings": ["indicador 1"], "recommendation": "orientación preventiva clara, sin causar pánico"}.`;

function scoreTranscript(transcript) {
  const normalized = String(transcript || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const findings = [];
  let riskScore = 0;
  CALL_PATTERNS.forEach((pattern) => {
    if (pattern.regex.test(transcript) || pattern.regex.test(normalized)) {
      riskScore += pattern.score;
      findings.push(pattern.desc);
    }
  });
  return { riskScore: Math.min(100, riskScore), findings };
}

function verdictFor(riskScore) {
  return riskScore > 60 ? 'ALTO_RIESGO' : (riskScore > 20 ? 'POSIBLE_RIESGO' : 'SEGURO');
}

function clampScore(value) {
  const n = Number(value);
  return Number.isNaN(n) ? null : Math.min(100, Math.max(0, n));
}

function defaultRecommendation(riskScore) {
  return riskScore > 20
    ? 'Cuelgue la llamada. Ninguna autoridad le pedirá transferencias, códigos token ni le exigirá guardar secreto. Llame usted mismo al número oficial de la institución (OIJ: 800-8000-645).'
    : 'La llamada no muestra los patrones habituales de estafa telefónica. Si tiene dudas, verifique llamando a la institución por su número oficial.';
}

/**
 * Analiza una llamada. `transcript` (texto) y/o `attachment` (audio o imagen, de SafeLink attachments.js).
 */
async function analyzeCall({ transcript = '', attachment = null } = {}) {
  const cleanTranscript = redactPII(transcript || '').trim();

  if (!cleanTranscript && !attachment) {
    return {
      agent: 'callGuard',
      displayName: 'CallGuard AI',
      status: 'FAILED',
      provider: 'Motor Heurístico CR',
      riskScore: 0,
      verdict: 'SEGURO',
      findings: ['No se recibió transcripción ni grabación de la llamada.'],
      recommendation: 'Escriba lo que le dijeron en la llamada o adjunte el audio de la grabación.',
      inputSource: 'NONE'
    };
  }

  let provider = 'Motor Heurístico CR';
  let inputSource = attachment ? (attachment.kind === 'audio' ? 'AUDIO' : 'IMAGE') : 'TRANSCRIPT';
  let transcriptText = cleanTranscript;
  let findings = [];
  let riskScore = 0;
  let aiRecommendation = null;
  let aiUsed = false;

  // 1. Heurística sobre la transcripción escrita (si la hay)
  if (cleanTranscript) {
    const heuristic = scoreTranscript(cleanTranscript);
    riskScore = heuristic.riskScore;
    findings = [...heuristic.findings];
  }

  // 2. IA: audio/imagen con modelo multimodal, o transcripción de texto con modelo de texto
  if (attachment) {
    const ai = await askOpenRouterMultimodalJson({
      systemPrompt: CALL_TASK,
      userPrompt: cleanTranscript ? `Contexto escrito del usuario: ${cleanTranscript}` : 'Analice el adjunto de la llamada.',
      attachment
    });
    if (ai.usedOpenRouter && ai.parsed) {
      aiUsed = true;
      provider = `OpenRouter (${ai.model})`;
      applyAiResult(ai.parsed);
    }
  } else if (cleanTranscript) {
    const ai = await askOpenRouterJson({
      systemPrompt: `${CALL_TASK}\nLa entrada es una transcripción escrita ya sanitizada de PII.`,
      userPrompt: `Transcripción de la llamada: ${cleanTranscript}`
    });
    if (ai.usedOpenRouter && ai.parsed) {
      aiUsed = true;
      provider = `OpenRouter (${ai.model})`;
      applyAiResult(ai.parsed);
    }
  }

  function applyAiResult(parsed) {
    const aiScore = clampScore(parsed.riskScore);
    if (aiScore !== null) riskScore = Math.max(riskScore, aiScore);

    if (typeof parsed.transcript === 'string' && parsed.transcript.trim()) {
      transcriptText = redactPII(parsed.transcript.trim()).slice(0, 2000);
      // La transcripción generada también pasa por los patrones de llamada
      const fromAudio = scoreTranscript(transcriptText);
      riskScore = Math.max(riskScore, fromAudio.riskScore);
      fromAudio.findings.forEach((f) => { if (!findings.includes(f)) findings.push(f); });
    }
    if (Array.isArray(parsed.findings)) {
      parsed.findings.forEach((f) => {
        if (typeof f === 'string' && f.trim() && !findings.includes(f.trim())) findings.push(f.trim());
      });
    }
    if (typeof parsed.recommendation === 'string' && parsed.recommendation.trim()) {
      aiRecommendation = parsed.recommendation.trim();
    }
  }

  // Un adjunto sin analizar nunca debe quedar como SEGURO en silencio
  if (attachment && !aiUsed) {
    riskScore = Math.max(riskScore, 45);
    findings.push('No fue posible analizar el adjunto con OpenRouter; verifique la llamada directamente con la institución.');
  }

  riskScore = Math.min(100, riskScore);

  return {
    agent: 'callGuard',
    displayName: 'CallGuard AI',
    status: 'SUCCESS',
    provider,
    riskScore,
    verdict: verdictFor(riskScore),
    findings,
    recommendation: aiRecommendation || defaultRecommendation(riskScore),
    inputSource,
    transcript: transcriptText.slice(0, 500),
    audioModel: attachment?.kind === 'audio' ? getAudioModel() : null
  };
}

module.exports = { analyzeCall, CALL_PATTERNS, scoreTranscript };
