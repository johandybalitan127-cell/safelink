// Agente 1: MailGuard AI
// Análisis forense de encabezados de correo, remitentes falsos y SPF/DKIM spoofing en Costa Rica
// Conectado al servicio centralizado OpenRouter (OPENROUTER_TEXT_MODEL)

const { redactPII } = require('../../utils/piiRedactor');
const { askOpenRouterJson } = require('../openRouterService');
const { analyzeLink } = require('./linkGuard');

async function analyzeMail({ from, subject, body, headers }) {
  const cleanBody = redactPII(body || '');
  const cleanSubject = redactPII(subject || '');
  const cleanFrom = (from || '').trim();
  const cleanHeaders = typeof headers === 'string' ? redactPII(headers) : (headers ? redactPII(JSON.stringify(headers)) : '');

  if (!cleanFrom && !cleanSubject && !cleanBody.trim() && !cleanHeaders.trim()) {
    return {
      agent: 'mailGuard',
      displayName: 'MailGuard AI',
      status: 'FAILED',
      provider: 'Motor Heurístico CR',
      riskScore: 0,
      verdict: 'SEGURO',
      findings: ['No se proporcionó contenido, asunto ni remitente del correo para analizar.'],
      recommendation: 'Pegue el contenido o los encabezados del correo que desea inspeccionar.',
      crContextApplied: true
    };
  }

  const findings = [];
  let riskScore = 0;

  // 1. Análisis de remitente y suplantación de dominio bancario/estatal de CR
  const legitDomains = [
    'baccredomatic.com', 'bncr.fi.cr', 'bancobcr.com', 'bancopopular.fi.cr',
    'hacienda.go.cr', 'oij.go.cr', 'ccss.sa.cr', 'bccr.fi.cr', 'kolbi.cr'
  ];
  const fromLower = cleanFrom.toLowerCase();

  const domainMatch = fromLower.match(/@([a-zA-Z0-9.-]+)/);
  const senderDomain = domainMatch ? domainMatch[1] : '';

  if (senderDomain) {
    const isOfficialSender = legitDomains.some(
      (d) => senderDomain === d || senderDomain.endsWith(`.${d}`)
    );
    const brandTokens = [
      /(^|[.-])bac([.-]|$)/i, /baccredomatic/i, /bncr/i, /bancobcr/i,
      /bancopopular/i, /hacienda/i, /(^|[.-])oij([.-]|$)/i, /(^|[.-])ccss([.-]|$)/i, /sinpe/i, /kolbi/i
    ];
    const isImpersonating = !isOfficialSender && brandTokens.some((rx) => rx.test(senderDomain));

    if (isImpersonating) {
      riskScore += 45;
      findings.push(`Posible suplantación de dominio (Typosquatting): el remitente "${senderDomain}" se asemeja a una entidad oficial costarricense sin ser el dominio autorizado.`);
    }
  }

  // 2. Revisión forense básica de encabezados SPF / DKIM / DMARC
  if (cleanHeaders) {
    if (/spf=(fail|softfail)/i.test(cleanHeaders)) {
      riskScore += 35;
      findings.push('Fallo en validación SPF detectado en los encabezados del correo (posible spoofing de remitente).');
    }
    if (/dkim=(fail|none)/i.test(cleanHeaders)) {
      riskScore += 25;
      findings.push('Firma criptográfica DKIM ausente o inválida en los encabezados.');
    }
    if (/dmarc=(fail|reject|quarantine)/i.test(cleanHeaders)) {
      riskScore += 25;
      findings.push('Política DMARC fallida en la autenticación del dominio remitente.');
    }
  }

  // 3. Detección de urgencia artificial, robo de credenciales y phishing en Costa Rica
  const urgencyKeywords = [
    { word: /cuenta\s+(suspendida|bloqueada|inhabilitada|restringida|cerrada)/i, weight: 35, label: 'Alerta falsa de bloqueo o suspensión de cuenta' },
    { word: /(urgente|24 horas|2 horas|inmediato|de inmediato|último aviso|ultimo aviso)/i, weight: 20, label: 'Presión temporal para forzar una decisión apresurada' },
    { word: /(contraseñ|contrasen|clave\s*(de\s+acceso|bancaria|din[aá]mica)?|pin\s*(de\s+acceso|de\s+tarjeta)?|token|otp|cvv|c[oó]digo\s+de\s+seguridad|datos\s+de\s+(mi|su|la)\s+tarjeta)/i, weight: 55, label: 'Solicitud ilícita de contraseñas, claves bancarias, PIN o códigos de verificación' },
    { word: /(pide|solicita|mande|env[ií]e|compart|entreg|ingres|actualic).*(contraseñ|contrasen|clave|datos|tarjeta|cuenta|c[oó]digo|pin|dinero|sinpe|c[eé]dula|bamco|banco)/i, weight: 40, label: 'Ingeniería social: solicitud directa de credenciales o datos financieros por correo' },
    { word: /(correo\s+desconocido|remitente\s+desconocido|desconocido).*(pide|mande|env[ií]e|link|enlace|clave|contraseñ|dinero|datos|archivo|adjunto)/i, weight: 30, label: 'Remitente desconocido solicitando información sensible o acciones riesgosas' },
    { word: /(embargo|hacienda|multa\s+oij|citaci[oó]n\s+judicial|factura\s+pendiente|cobro\s+judicial)/i, weight: 35, label: 'Suplantación o amenaza legal/tributaria (Hacienda / OIJ)' },
    { word: /(paquete|encomienda|correos?\s+de\s+costa\s+rica|aduana).*(link|enlace|pagar|ingresa|reclamar|retenido)/i, weight: 40, label: 'Posible phishing de falsa paquetería o aduanas' },
    { word: /(oferta.*entrevista|firmar.*(papel|documento|contrato).*entrevista|entrevista.*(firmar|pagar|depositar))/i, weight: 40, label: 'Posible estafa de oferta laboral falsa: exigir firma de documentos o pagos previos antes de una entrevista presencial' },
    { word: /(firmar.*firma digital|descargar.*contrato|env[ií]e.*c[eé]dula.*entrevista)/i, weight: 35, label: 'Solicitud riesgosa de firma o datos personales antes de validar la empresa' },
    { word: /(pago\s+(fue\s+)?rechazado|actuali(ce|za)\s+(su|tu)\s+m[eé]todo\s+de\s+pago|cancelaci[oó]n\s+de\s+(su|tu)\s+(membres[ií]a|suscripci[oó]n)|renovar\s+suscripci[oó]n)/i, weight: 45, label: 'Phishing de facturación falsa (pago rechazado o cancelación de suscripción)' },
    { word: /(actividad\s+inusual|confirme\s+su\s+identidad|validar?\s+(su|tu)\s+cuenta|buz[oó]n.*(capacidad|lleno|99%|98%)|evitar\s+(perder|el\s+cierre))/i, weight: 45, label: 'Phishing de verificación de identidad o alerta falsa de buzón/cuenta' },
    { word: /(felicidades|ha\s+sido\s+seleccionado|ganador|donaci[oó]n\s+internacional|herencia|loter[ií]a).*(usd|d[oó]lares|\$\s?\d|transferencia|cuenta|reclamar|premio)/i, weight: 55, label: 'Estafa de falso premio, donación internacional o herencia solicitando datos bancarios' },
    { word: /(haciendo\s+clic\s+aqu[ií]|haz\s+clic\s+aqu[ií]|ingrese\s+en\s+https?:\/\/|responda\s+con\s+su\s+nombre.*cuenta)/i, weight: 30, label: 'Llamado a la acción sospechoso para capturar datos o abrir enlace externo' }
  ];

  const fullText = `${cleanSubject} ${cleanBody}`;
  urgencyKeywords.forEach(item => {
    if (item.word.test(fullText)) {
      riskScore += item.weight;
      findings.push(item.label);
    }
  });

  // 3B. Escaneo cruzado automático de cualquier URL embebida dentro del correo (LinkGuard)
  const embeddedUrls = (String(body || '').match(/https?:\/\/[^\s<>"')]+/gi) || []).slice(0, 3);
  for (const rawEmbeddedUrl of embeddedUrls) {
    const cleanUrl = rawEmbeddedUrl.replace(/[.,;!?]+$/, '');
    try {
      const linkRes = await analyzeLink({ url: cleanUrl });
      if (linkRes && linkRes.riskScore > 0) {
        riskScore = Math.max(riskScore, linkRes.riskScore);
        (linkRes.findings || []).forEach((f) => {
          const tagged = `[Enlace en correo] ${f}`;
          if (!findings.includes(tagged)) findings.push(tagged);
        });
      }
    } catch {
      // No bloquear el análisis principal si falla un enlace secundario
    }
  }

  // 4. Análisis forense semántico con OpenRouter (OPENROUTER_TEXT_MODEL)
  let provider = 'Motor Heurístico CR';
  let aiRecommendation = null;

  const aiResult = await askOpenRouterJson({
    systemPrompt: `Eres MailGuard AI de SafeLink Costa Rica. Realizas análisis forense de correos electrónicos (encabezados, SPF/DKIM spoofing, remitentes falsificados y phishing dirigido a bancos de Costa Rica como BAC, BNCR, BCR, Banco Popular o Ministerio de Hacienda).
Responde SOLO en JSON válido: {"riskScore": 0-100, "findings": ["hallazgo forense 1"], "recommendation": "orientación preventiva clara"}.`,
    userPrompt: `Remitente: ${cleanFrom || 'No especificado'}\nAsunto: ${cleanSubject}\nEncabezados: ${cleanHeaders || 'No adjuntos'}\nContenido sanitizado: ${cleanBody}`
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
  const verdict = riskScore > 65 ? 'ALTO_RIESGO' : (riskScore > 25 ? 'POSIBLE_RIESGO' : 'SEGURO');

  return {
    agent: 'mailGuard',
    displayName: 'MailGuard AI',
    status: 'SUCCESS',
    provider,
    riskScore,
    verdict,
    findings,
    recommendation: aiRecommendation || (riskScore > 25
      ? 'Orientación preventiva: no responda a este correo ni acceda a los enlaces suministrados. Llame directamente a los números de servicio al cliente que aparecen al reverso de su tarjeta bancaria.'
      : 'No se detectaron patrones típicos de suplantación en este mensaje. Mantenga las buenas prácticas de navegación.'),
    crContextApplied: true
  };
}

module.exports = { analyzeMail };
