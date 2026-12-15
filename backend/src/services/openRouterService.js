/**
 * SafeLink AI - Servicio Centralizado de IA con OpenRouter (SDK oficial `openai`)
 * Soporta modelos de texto (OPENROUTER_TEXT_MODEL) y visión multimodal (OPENROUTER_VISION_MODEL)
 * con sanitización PII previa (Ley 8968 Costa Rica) y fallback automático seguro.
 */

const OpenAI = require('openai');
const { redactPII } = require('../utils/piiRedactor');

const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';
const DEFAULT_DEEPSEEK_BASE_URL = 'https://api.deepseek.com';
const DEFAULT_TEXT_MODEL = 'google/gemma-4-31b-it:free';
const DEFAULT_DEEPSEEK_MODEL = 'deepseek-flash';
const DEFAULT_VISION_MODEL = 'nvidia/nemotron-3.5-super-vl:free';
// Modelo con entrada de audio (input_audio). Verifique en su cuenta de OpenRouter que el modelo esté disponible.
const DEFAULT_AUDIO_MODEL = 'google/gemini-2.5-flash';

let customClientFactory = null;

/**
 * Permite inyectar un cliente simulado en pruebas unitarias Jest sin tocar red
 */
function setOpenRouterClientFactory(factory) {
  customClientFactory = factory;
}

function isUsingDeepSeekFallback() {
  return !(process.env.OPENROUTER_API_KEY || '').trim() && Boolean((process.env.DEEPSEEK_API_KEY || '').trim());
}

function getBaseUrl() {
  if (isUsingDeepSeekFallback()) {
    return (process.env.DEEPSEEK_BASE_URL || DEFAULT_DEEPSEEK_BASE_URL).trim();
  }
  return (process.env.OPENROUTER_BASE_URL || DEFAULT_BASE_URL).trim();
}

function getTextModel() {
  if (isUsingDeepSeekFallback()) {
    return (process.env.DEEPSEEK_MODEL || DEFAULT_DEEPSEEK_MODEL).trim();
  }
  return (process.env.OPENROUTER_TEXT_MODEL || process.env.OPENROUTER_MODEL || DEFAULT_TEXT_MODEL).trim();
}

function getVisionModel() {
  return (process.env.OPENROUTER_VISION_MODEL || DEFAULT_VISION_MODEL).trim();
}

function getAudioModel() {
  return (process.env.OPENROUTER_AUDIO_MODEL || DEFAULT_AUDIO_MODEL).trim();
}

function createClient(timeoutMs = 20000) {
  const openRouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const deepSeekKey = (process.env.DEEPSEEK_API_KEY || '').trim();
  const apiKey = openRouterKey || deepSeekKey;
  if (!apiKey) return null;

  const baseURL = getBaseUrl();

  if (customClientFactory) {
    return customClientFactory({ apiKey, baseURL, timeout: timeoutMs });
  }

  return new OpenAI({
    apiKey,
    baseURL,
    timeout: timeoutMs,
    defaultHeaders: openRouterKey
      ? {
          'HTTP-Referer': process.env.CLIENT_URL || 'http://localhost:5173',
          'X-Title': 'SafeLink AI Costa Rica'
        }
      : undefined
  });
}

/**
 * Extrae y parsea de forma robusta un objeto JSON desde la salida de un modelo LLM
 */
function extractJsonObject(rawText) {
  const cleaned = String(rawText || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('La respuesta del modelo no contiene un objeto JSON válido.');
  }
}

/**
 * Ejecuta una consulta de texto en OpenRouter usando OPENROUTER_TEXT_MODEL
 */
async function askOpenRouter({
  systemPrompt,
  userPrompt,
  history = [],
  model,
  temperature = 0.2,
  timeoutMs = 20000
}) {
  if (process.env.NODE_ENV === 'test' && !customClientFactory && process.env.OPENROUTER_ALLOW_IN_TESTS !== 'true') {
    return {
      usedOpenRouter: false,
      model: null,
      reason: 'Modo test sin cliente simulado (usando heurística local).'
    };
  }

  const client = createClient(timeoutMs);
  const resolvedModel = (model || getTextModel()).trim();

  if (!client) {
    return {
      usedOpenRouter: false,
      model: null,
      reason: 'OPENROUTER_API_KEY no configurada en .env (usando motor heurístico local).'
    };
  }

  // Defensa en profundidad Ley 8968: sanitizar PII antes de enviar a OpenRouter
  const safeUserPrompt = redactPII(userPrompt || '');
  const safeHistory = Array.isArray(history)
    ? history.slice(-6).map(item => ({
        role: item.sender === 'user' || item.role === 'user' ? 'user' : 'assistant',
        content: redactPII(item.text || item.content || '')
      })).filter(m => m.content)
    : [];

  const messages = [
    { role: 'system', content: systemPrompt },
    ...safeHistory,
    { role: 'user', content: safeUserPrompt }
  ];

  // Reintento automático: en DeepSeek usar deepseek-flash / deepseek-chat; en OpenRouter usar openrouter/free
  const deepSeekMode = isUsingDeepSeekFallback();
  const candidateModels = deepSeekMode
    ? [...new Set([resolvedModel, 'deepseek-flash', 'deepseek-chat'])]
    : (resolvedModel === 'openrouter/free'
      ? [resolvedModel]
      : [resolvedModel, 'openrouter/free']);

  let lastError = '';
  for (const currentModel of candidateModels) {
    try {
      const completion = await client.chat.completions.create({
        model: currentModel,
        temperature,
        messages
      });

      const content = completion?.choices?.[0]?.message?.content?.trim();
      if (content) {
        return {
          usedOpenRouter: true,
          model: completion.model || currentModel,
          content
        };
      }
      lastError = 'OpenRouter devolvió una respuesta vacía.';
    } catch (error) {
      lastError = `Error con OpenRouter (${currentModel}): ${error.message}`;
      const status = error?.status || error?.statusCode;
      if (status !== 429 && status !== 503 && status !== 404) {
        break;
      }
    }
  }

  return {
    usedOpenRouter: false,
    model: resolvedModel,
    reason: lastError
  };
}

/**
 * Ejecuta una consulta de texto en OpenRouter y parsea respuesta JSON estructurada
 */
async function askOpenRouterJson({
  systemPrompt,
  userPrompt,
  history = [],
  model,
  temperature = 0.1,
  timeoutMs = 20000
}) {
  const result = await askOpenRouter({
    systemPrompt: `${systemPrompt}\n\nIMPORTANTE: Responde ÚNICAMENTE con un objeto JSON válido, sin explicaciones adicionales ni bloques markdown.`,
    userPrompt,
    history,
    model,
    temperature,
    timeoutMs
  });

  if (!result.usedOpenRouter) {
    return result;
  }

  try {
    const parsed = extractJsonObject(result.content);
    return {
      usedOpenRouter: true,
      model: result.model,
      parsed
    };
  } catch (parseErr) {
    return {
      usedOpenRouter: false,
      model: result.model,
      reason: `No se pudo parsear JSON de OpenRouter: ${parseErr.message}`
    };
  }
}

/**
 * Ejecuta análisis multimodal de imágenes (Base64 o URL) usando OBLIGATORIAMENTE OPENROUTER_VISION_MODEL
 */
async function askOpenRouterVisionJson({
  systemPrompt,
  userPrompt,
  imageBase64,
  imageUrl,
  mimeType = 'image/png',
  temperature = 0.1,
  timeoutMs = 25000
}) {
  if (process.env.NODE_ENV === 'test' && !customClientFactory && process.env.OPENROUTER_ALLOW_IN_TESTS !== 'true') {
    return {
      usedOpenRouter: false,
      model: null,
      reason: 'Modo test sin cliente simulado.'
    };
  }

  const client = createClient(timeoutMs);
  const visionModel = getVisionModel();

  if (!client) {
    return {
      usedOpenRouter: false,
      model: null,
      reason: 'OPENROUTER_API_KEY no configurada en .env.'
    };
  }

  let resolvedImageUrl = null;
  if (imageUrl && /^https?:\/\//i.test(String(imageUrl).trim())) {
    resolvedImageUrl = String(imageUrl).trim();
  } else if (imageBase64) {
    const raw = String(imageBase64).trim();
    resolvedImageUrl = raw.startsWith('data:image/') ? raw : `data:${mimeType};base64,${raw}`;
  }

  if (!resolvedImageUrl) {
    return {
      usedOpenRouter: false,
      model: visionModel,
      reason: 'No se proporcionó imagen en Base64 ni URL válida para VisionGuard.'
    };
  }

  const safePrompt = redactPII(userPrompt || 'Analiza esta captura de comprobante SINPE Móvil de Costa Rica.');

  const candidateModels = visionModel === 'openrouter/free'
    ? [visionModel]
    : [visionModel, 'openrouter/free'];

  let lastError = '';
  for (const currentModel of candidateModels) {
    try {
      const completion = await client.chat.completions.create({
        model: currentModel,
        temperature,
        messages: [
          {
            role: 'system',
            content: `${systemPrompt}\n\nIMPORTANTE: Responde ÚNICAMENTE con un objeto JSON válido, sin explicaciones adicionales ni bloques markdown.`
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: safePrompt },
              { type: 'image_url', image_url: { url: resolvedImageUrl } }
            ]
          }
        ]
      });

      const content = completion?.choices?.[0]?.message?.content?.trim();
      if (!content) {
        lastError = 'OpenRouter Vision devolvió respuesta vacía.';
        continue;
      }

      const parsed = extractJsonObject(content);
      return {
        usedOpenRouter: true,
        model: completion.model || currentModel,
        parsed
      };
    } catch (error) {
      lastError = `Error con OpenRouter Vision (${currentModel}): ${error.message}`;
      const status = error?.status || error?.statusCode;
      if (status !== 429 && status !== 503 && status !== 404) {
        break;
      }
    }
  }

  return {
    usedOpenRouter: false,
    model: visionModel,
    reason: lastError
  };
}

/**
 * Ejecuta análisis multimodal con un adjunto de imagen o audio.
 * - image → OPENROUTER_VISION_MODEL (content part `image_url`)
 * - audio → OPENROUTER_AUDIO_MODEL  (content part `input_audio`; formatos wav, mp3, ogg, flac, m4a)
 * No hace fallback al router gratuito: ese modelo puede no aceptar audio.
 */
async function askOpenRouterMultimodalJson({
  systemPrompt,
  userPrompt,
  attachment,
  temperature = 0.1,
  timeoutMs = 30000
}) {
  if (!attachment || !attachment.kind) {
    return { usedOpenRouter: false, model: null, reason: 'No se recibió adjunto multimodal.' };
  }

  if (process.env.NODE_ENV === 'test' && !customClientFactory && process.env.OPENROUTER_ALLOW_IN_TESTS !== 'true') {
    return { usedOpenRouter: false, model: null, reason: 'Modo test sin cliente simulado.' };
  }

  const client = createClient(timeoutMs);
  const model = attachment.kind === 'audio' ? getAudioModel() : getVisionModel();

  if (!client) {
    return { usedOpenRouter: false, model, reason: 'OPENROUTER_API_KEY no configurada en .env.' };
  }

  const mediaPart = attachment.kind === 'audio'
    ? { type: 'input_audio', input_audio: { data: attachment.base64, format: attachment.format } }
    : { type: 'image_url', image_url: { url: attachment.dataUrl } };

  try {
    const completion = await client.chat.completions.create({
      model,
      temperature,
      messages: [
        {
          role: 'system',
          content: `${systemPrompt}\n\nIMPORTANTE: Responde ÚNICAMENTE con un objeto JSON válido, sin explicaciones adicionales ni bloques markdown.`
        },
        {
          role: 'user',
          content: [{ type: 'text', text: redactPII(userPrompt || '') }, mediaPart]
        }
      ]
    });

    const content = completion?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return { usedOpenRouter: false, model, reason: 'OpenRouter devolvió una respuesta vacía.' };
    }

    return {
      usedOpenRouter: true,
      model: completion.model || model,
      parsed: extractJsonObject(content)
    };
  } catch (error) {
    return { usedOpenRouter: false, model, reason: `Error con OpenRouter (${model}): ${error.message}` };
  }
}

module.exports = {
  DEFAULT_BASE_URL,
  DEFAULT_TEXT_MODEL,
  DEFAULT_VISION_MODEL,
  DEFAULT_AUDIO_MODEL,
  getBaseUrl,
  getTextModel,
  getVisionModel,
  getAudioModel,
  setOpenRouterClientFactory,
  askOpenRouter,
  askOpenRouterJson,
  askOpenRouterVisionJson,
  askOpenRouterMultimodalJson
};
