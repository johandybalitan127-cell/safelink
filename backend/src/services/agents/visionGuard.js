// Agente 4: VisionGuard OCR & Visión Forense
// Análisis forense de capturas de pantalla de comprobantes de SINPE Móvil (Costa Rica)
// USA OBLIGATORIAMENTE OPENROUTER_VISION_MODEL (Base64 o URL) + Tesseract.js OCR + Reglas BCCR

const { redactPII } = require('../../utils/piiRedactor');
const { askOpenRouterJson, askOpenRouterVisionJson, getVisionModel } = require('../openRouterService');

/**
 * Detecta el MIME type a partir de la firma mágica del archivo de imagen
 */
function detectMimeType(fileBuffer, fallback = 'image/png') {
  if (!fileBuffer || !Buffer.isBuffer(fileBuffer) || fileBuffer.length < 4) return fallback;
  if (fileBuffer[0] === 0x89 && fileBuffer[1] === 0x50 && fileBuffer[2] === 0x4e && fileBuffer[3] === 0x47) return 'image/png';
  if (fileBuffer[0] === 0xff && fileBuffer[1] === 0xd8) return 'image/jpeg';
  if (fileBuffer.slice(0, 4).toString('ascii') === 'RIFF') return 'image/webp';
  return fallback;
}

/**
 * Extrae texto real de una imagen PNG/JPG/WEBP usando Tesseract.js
 */
async function extractTextWithTesseract(fileBuffer) {
  if (!fileBuffer || !Buffer.isBuffer(fileBuffer) || fileBuffer.length < 32) {
    return { ocrUsed: false, extractedText: '', confidence: 0 };
  }

  const isPng = fileBuffer[0] === 0x89 && fileBuffer[1] === 0x50 && fileBuffer[2] === 0x4e && fileBuffer[3] === 0x47;
  const isJpg = fileBuffer[0] === 0xff && fileBuffer[1] === 0xd8;
  const isWebp = fileBuffer.slice(0, 4).toString('ascii') === 'RIFF';

  if (!isPng && !isJpg && !isWebp) {
    return { ocrUsed: false, extractedText: '', confidence: 0 };
  }

  try {
    const Tesseract = require('tesseract.js');
    const { data } = await Tesseract.recognize(fileBuffer, 'spa+eng', {
      logger: () => {}
    });
    return {
      ocrUsed: true,
      extractedText: (data?.text || '').trim(),
      confidence: Math.round(Number(data?.confidence || 0))
    };
  } catch (err) {
    return {
      ocrUsed: false,
      extractedText: '',
      confidence: 0,
      ocrError: err.message
    };
  }
}

async function analyzeReceipt({ fileBuffer, fileName, mimeType, imageBase64, imageUrl, simulatedText }) {
  const findings = [];
  let riskScore = 0;

  // 1. Preparar imagen en Base64 o URL para OPENROUTER_VISION_MODEL
  const resolvedMime = mimeType || detectMimeType(fileBuffer, 'image/png');
  let resolvedBase64 = imageBase64 || null;
  if (!resolvedBase64 && fileBuffer && Buffer.isBuffer(fileBuffer) && fileBuffer.length > 0) {
    resolvedBase64 = `data:${resolvedMime};base64,${fileBuffer.toString('base64')}`;
  }

  if (!resolvedBase64 && !imageUrl && !String(simulatedText || '').trim()) {
    return {
      agent: 'visionGuard',
      displayName: 'VisionGuard OCR & Vision',
      status: 'FAILED',
      provider: 'Motor Forense SINPE CR',
      riskScore: 0,
      verdict: 'SEGURO',
      findings: ['No se proporcionó imagen de comprobante, URL ni texto de referencia para analizar.'],
      recommendation: 'Adjunte una captura de comprobante SINPE Móvil, pegue su URL o escriba el texto visible.',
      forensicChecks: {
        visionModel: getVisionModel(),
        visionAnalyzed: false,
        inputSource: 'NONE',
        ocrEngine: 'No ejecutado',
        ocrConfidence: 0,
        extractedPreview: '',
        metadataIntegrity: 'INDETERMINADO',
        bccrCompliance: 'NO_APLICA'
      }
    };
  }

  // 2. Intentar extracción OCR local con Tesseract.js si se subió una imagen válida
  const ocrResult = await extractTextWithTesseract(fileBuffer);
  const rawCombined = [ocrResult.extractedText, simulatedText, fileName].filter(Boolean).join(' ');
  const sanitizedOcr = redactPII(ocrResult.extractedText || simulatedText || '');
  const textToScan = rawCombined.toLowerCase();

  if (ocrResult.ocrUsed && ocrResult.extractedText) {
    findings.push(`OCR Tesseract ejecutado (confianza ${ocrResult.confidence}%): texto extraído y sanitizado según Ley 8968.`);
  }

  // 3. Validaciones forenses locales del estándar de comprobante SINPE Móvil de Costa Rica (BCCR)
  const isSinpeContext =
    textToScan.includes('sinpe') ||
    textToScan.includes('banco') ||
    textToScan.includes('comprobante') ||
    textToScan.includes('transferencia') ||
    textToScan.includes('colones') ||
    textToScan.includes('crc') ||
    textToScan.includes('₡') ||
    textToScan.includes('¢');

  // 3.1 Inspección de metadatos binarios de la imagen (editores gráficos / plantillas)
  if (fileBuffer && Buffer.isBuffer(fileBuffer) && fileBuffer.length > 0) {
    const rawHeaderStr = fileBuffer.slice(0, Math.min(fileBuffer.length, 65536)).toString('latin1');
    const editorMatch = rawHeaderStr.match(/(Adobe Photoshop|Canva|PicsArt|GIMP|Figma|Snapseed|InShot|Pixlr|Photopea)/i);
    if (editorMatch) {
      riskScore += 55;
      findings.push(`Se detectaron metadatos de edición gráfica (${editorMatch[1]}) en el archivo del comprobante: alta probabilidad de SINPE falso o manipulado.`);
    }
  }

  // 3.2 Señales de fraude SINPE o ingeniería social en el texto/notas
  if (/(falso|fake|editad|montaje|plantilla|generador|sin acreditar|no\s+(me\s+)?llega|no\s+refleja|pagu[eé]\s+de\s+m[aá]s|devol|me\s+equivoqu[eé]\s+en\s+el\s+n[uú]mero|photoshop|canva)/i.test(textToScan)) {
    riskScore += 50;
    findings.push('Patrón directo de estafa con comprobante SINPE Móvil falso, editado o falsa devolución sin acreditación real.');
  }
  if (/(c[oó]digo.*(lleg[oó]|envi[eé]|sms|whatsapp)|n[uú]mero\s+desconocido.*c[oó]digo)/i.test(textToScan)) {
    riskScore += 55;
    findings.push('Intento de robo de cuenta o suplantación mediante solicitud de código de verificación.');
  }

  if (isSinpeContext) {
    const hasOfficialBank = /(bac|credomatic|bncr|banco\s+nacional|bcr|banco\s+de\s+costa\s+rica|banco\s+popular|davivienda|promerica|scotiabank|lafise|wink|coopenae|mucap|bct|improsa)/i.test(textToScan);
    const hasComprobanteId = /comprobante|referencia|n[uú]m[:.\s]*\d+|\b\d{6,}\b/i.test(textToScan);
    const hasDate = /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\b\d{1,2}:\d{2}\b/.test(textToScan);
    const hasAmount = /crc|¢|₡|colones|\$\d+|\d{1,3}[.,]\d{3}/i.test(textToScan);

    if (!hasOfficialBank) {
      riskScore += 25;
      findings.push('No se identifica el nombre de una entidad bancaria autorizada en Costa Rica (BAC, BNCR, BCR, Popular, etc.).');
    }
    if (!hasComprobanteId) {
      riskScore += 30;
      findings.push('Ausencia de número de comprobante o referencia bancaria auditable de BCCR.');
    }
    if (!hasDate) {
      riskScore += 20;
      findings.push('No se identifica sello de fecha y hora formal del sistema bancario nacional.');
    }
    if (!hasAmount) {
      riskScore += 15;
      findings.push('No se logra identificar un monto monetario legible en colones o dólares.');
    }
    if (ocrResult.ocrUsed && ocrResult.confidence > 0 && ocrResult.confidence < 60) {
      riskScore += 20;
      findings.push(`Baja nitidez o tipografía irregular detectada por OCR (confianza ${ocrResult.confidence}%): posible captura manipulada o recortada.`);
    }
  } else if (!resolvedBase64 && !imageUrl) {
    findings.push('El contenido suministrado no contiene encabezados típicos de un comprobante SINPE Móvil oficial de Costa Rica.');
    riskScore += 30;
  }

  // 4. Análisis Forense Multimodal OBLIGATORIO con OPENROUTER_VISION_MODEL (Base64 o URL)
  let provider = ocrResult.ocrUsed ? 'Tesseract.js OCR + Forense CR' : 'Motor Forense SINPE CR';
  let visionUsed = false;
  let aiRecommendation = null;
  let aiBccrCompliance = null;

  if (resolvedBase64 || imageUrl) {
    const visionResult = await askOpenRouterVisionJson({
      systemPrompt: `Eres VisionGuard AI de SafeLink Costa Rica. Realizas análisis forense visual de capturas de pantalla de comprobantes de pago SINPE Móvil (BAC, BNCR, BCR, Banco Popular, Davivienda, Promerica, Scotiabank, Wink).
Inspecciona tipografía inconsistente, alineación de textos, ausencia de número de comprobante BCCR, sellos de fecha/hora anómalos, edición gráfica o montos alterados.
Responde SOLO en JSON válido: {"riskScore": 0-100, "findings": ["hallazgo forense visual 1"], "recommendation": "orientación preventiva clara", "bccrCompliance": "CONFORME|PARCIAL|SOSPECHOSO"}.`,
      userPrompt: `Archivo: ${fileName || 'comprobante-sinpe.png'}\nNotas/OCR sanitizado: ${sanitizedOcr || 'Inspeccionar directamente la imagen adjunta.'}`,
      imageBase64: resolvedBase64,
      imageUrl,
      mimeType: resolvedMime
    });

    if (visionResult.usedOpenRouter && visionResult.parsed) {
      visionUsed = true;
      provider = `OpenRouter Vision (${visionResult.model})${ocrResult.ocrUsed ? ' + Tesseract OCR' : ''}`;
      const aiScore = Number(visionResult.parsed.riskScore);
      if (!Number.isNaN(aiScore)) {
        riskScore = Math.max(riskScore, Math.min(100, Math.max(0, aiScore)));
      }
      if (Array.isArray(visionResult.parsed.findings)) {
        visionResult.parsed.findings.forEach(f => {
          if (typeof f === 'string' && f.trim() && !findings.includes(f.trim())) {
            findings.push(f.trim());
          }
        });
      }
      if (typeof visionResult.parsed.recommendation === 'string' && visionResult.parsed.recommendation.trim()) {
        aiRecommendation = visionResult.parsed.recommendation.trim();
      }
      if (typeof visionResult.parsed.bccrCompliance === 'string' && visionResult.parsed.bccrCompliance.trim()) {
        aiBccrCompliance = visionResult.parsed.bccrCompliance.trim().toUpperCase();
      }
    } else if (!ocrResult.extractedText && !String(simulatedText || '').trim()) {
      // Imagen sin texto extraído por OCR ni inspección Vision disponible: no marcar como SEGURO silenciosamente
      riskScore = Math.max(riskScore, 45);
      findings.push('No se logró extraer texto legible vía OCR ni validar la imagen mediante OpenRouter Vision; requiere verificación manual en la app bancaria.');
    }
  } else if (sanitizedOcr) {
    // Respaldo semántico cuando solo se aporta texto de comprobante SINPE sin archivo de imagen
    const textResult = await askOpenRouterJson({
      systemPrompt: `Eres VisionGuard AI de SafeLink Costa Rica. Evalúas texto extraído de un supuesto comprobante SINPE Móvil según lineamientos BCCR.
Responde SOLO en JSON válido: {"riskScore": 0-100, "findings": ["hallazgo 1"], "recommendation": "orientación preventiva", "bccrCompliance": "CONFORME|PARCIAL|SOSPECHOSO"}.`,
      userPrompt: `Texto del comprobante sanitizado: ${sanitizedOcr}`
    });
    if (textResult.usedOpenRouter && textResult.parsed) {
      provider = `OpenRouter (${textResult.model}) + Forense SINPE CR`;
      const aiScore = Number(textResult.parsed.riskScore);
      if (!Number.isNaN(aiScore)) {
        riskScore = Math.max(riskScore, Math.min(100, Math.max(0, aiScore)));
      }
      if (Array.isArray(textResult.parsed.findings)) {
        textResult.parsed.findings.forEach(f => {
          if (typeof f === 'string' && f.trim() && !findings.includes(f.trim())) {
            findings.push(f.trim());
          }
        });
      }
      if (typeof textResult.parsed.recommendation === 'string' && textResult.parsed.recommendation.trim()) {
        aiRecommendation = textResult.parsed.recommendation.trim();
      }
      if (typeof textResult.parsed.bccrCompliance === 'string' && textResult.parsed.bccrCompliance.trim()) {
        aiBccrCompliance = textResult.parsed.bccrCompliance.trim().toUpperCase();
      }
    }
  }

  riskScore = Math.min(100, riskScore);
  const verdict = riskScore >= 55 ? 'ALTO_RIESGO' : (riskScore >= 25 ? 'POSIBLE_RIESGO' : 'SEGURO');

  return {
    agent: 'visionGuard',
    displayName: 'VisionGuard OCR & Vision',
    status: 'SUCCESS',
    provider,
    riskScore,
    verdict,
    findings,
    recommendation: aiRecommendation || 'Regla de oro SafeLink: nunca entregue bienes o servicios basándose exclusivamente en capturas de pantalla. Compruebe siempre el saldo disponible en la aplicación oficial de su banco.',
    forensicChecks: {
      visionModel: getVisionModel(),
      visionAnalyzed: visionUsed,
      inputSource: imageUrl ? 'IMAGE_URL' : (resolvedBase64 ? 'IMAGE_BASE64' : 'TEXT_ONLY'),
      ocrEngine: ocrResult.ocrUsed ? 'Tesseract.js (spa+eng)' : 'Fallback sin OCR local',
      ocrConfidence: ocrResult.confidence,
      extractedPreview: sanitizedOcr.slice(0, 160),
      metadataIntegrity: riskScore < 40 ? 'COHERENTE' : 'SOSPECHOSO',
      bccrCompliance: aiBccrCompliance || (isSinpeContext || visionUsed ? 'VERIFICADO_PARCIAL' : 'NO_APLICA')
    }
  };
}

module.exports = { analyzeReceipt, extractTextWithTesseract };
