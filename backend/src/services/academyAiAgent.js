/**
 * SafeLink AI - Agente IA Creador de Módulos, Lecciones y Quizzes (DeepSeek API)
 * Lee DEEPSEEK_API_KEY exclusivamente desde variables de entorno (nunca en código fuente).
 */

const DEEPSEEK_API_URL = process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com/chat/completions';

async function callDeepSeekJson(systemPrompt, userPrompt, timeoutMs = 30000) {
  const apiKey = (process.env.DEEPSEEK_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('DEEPSEEK_API_KEY no está configurada en las variables de entorno del servidor.');
  }

  const candidateModels = [
    process.env.DEEPSEEK_MODEL || 'deepseek-flash',
    'deepseek-flash',
    'deepseek-chat'
  ];

  let lastError = null;
  for (const model of [...new Set(candidateModels)]) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(DEEPSEEK_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          temperature: 0.5,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        }),
        signal: controller.signal
      });

      clearTimeout(timer);
      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        lastError = new Error(`DeepSeek HTTP ${response.status}: ${errText.slice(0, 200)}`);
        continue;
      }

      const data = await response.json();
      const rawContent = data?.choices?.[0]?.message?.content || '';
      const cleaned = rawContent
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
      const parsed = JSON.parse(cleaned);
      return { parsed, model, provider: 'DeepSeek AI' };
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
    }
  }

  throw lastError || new Error('No se pudo obtener respuesta válida de DeepSeek AI.');
}

function normalizeGeneratedQuestion(q, idx) {
  const rawOptions = Array.isArray(q?.options) ? q.options : [];
  const options = rawOptions
    .map((opt) => (typeof opt === 'string' ? opt.trim() : String(opt?.optionText || '').trim()))
    .filter(Boolean)
    .slice(0, 4);

  while (options.length < 4) {
    options.push(`Opción alternativa ${options.length + 1}`);
  }

  let correctIdx = Number(q?.correctIdx);
  if (Number.isNaN(correctIdx) || correctIdx < 0 || correctIdx >= options.length) {
    const foundIdx = rawOptions.findIndex((o) => typeof o === 'object' && o?.isCorrect);
    correctIdx = foundIdx >= 0 ? foundIdx : 0;
  }

  return {
    questionText: String(q?.questionText || `Pregunta ${idx + 1} sobre prevención de estafas digitales`).trim(),
    options,
    correctIdx,
    explanation: String(q?.explanation || 'Verifica siempre por canales oficiales antes de compartir información o dinero.').trim()
  };
}

async function generateModuleWithAI({
  courseTitle = 'Prevención de Estafas Digitales',
  topic,
  instructions = '',
  lessonsCount = 2,
  questionsCount = 5
}) {
  const safeLessons = Math.max(1, Math.min(4, Number(lessonsCount) || 2));
  const safeQuestions = Math.max(1, Math.min(12, Number(questionsCount) || 5));

  const systemPrompt = [
    'Eres SafeLink CourseBuilder AI, diseñador instruccional experto en ciberseguridad y prevención de estafas digitales en Costa Rica (SINPE Móvil, phishing bancario, ingeniería social, WhatsApp, Ley N.° 8968, OIJ 800-8000-645).',
    'Responde EXCLUSIVAMENTE con un objeto JSON válido sin texto adicional ni bloques markdown.',
    'Estructura exacta requerida:',
    '{',
    '  "moduleTitle": "string",',
    '  "moduleDescription": "string",',
    '  "durationMinutes": 20,',
    '  "lessons": [',
    '    { "title": "string", "contentType": "TEXT", "contentHtml": "<p>...</p>", "durationMinutes": 10 }',
    '  ],',
    '  "quizTitle": "string",',
    '  "passingScore": 80,',
    '  "questions": [',
    '    { "questionText": "string", "options": ["op1", "op2", "op3", "op4"], "correctIdx": 0, "explanation": "string" }',
    '  ]',
    '}'
  ].join('\n');

  const userPrompt = [
    `Curso: ${courseTitle}`,
    `Tema del módulo: ${topic}`,
    instructions ? `Instrucciones adicionales del administrador: ${instructions}` : '',
    `Genera exactamente ${safeLessons} lecciones educativas en español de Costa Rica (con contenido HTML claro usando <p>, <ul>, <li>, <strong>) y un quiz con exactamente ${safeQuestions} preguntas de selección única.`,
    'Cada pregunta debe tener exactamente 4 opciones realistas, variar la posición de correctIdx (0, 1, 2 o 3) e incluir una explicación educativa breve.'
  ].filter(Boolean).join('\n');

  const { parsed, model, provider } = await callDeepSeekJson(systemPrompt, userPrompt);

  const lessons = (Array.isArray(parsed.lessons) ? parsed.lessons : []).slice(0, safeLessons).map((l, i) => ({
    title: String(l?.title || `Lección ${i + 1}: ${topic}`).trim(),
    contentType: 'TEXT',
    contentHtml: String(l?.contentHtml || `<p>Contenido educativo sobre ${topic}.</p>`).trim(),
    durationMinutes: Number(l?.durationMinutes) || 10
  }));

  const questions = (Array.isArray(parsed.questions) ? parsed.questions : [])
    .slice(0, safeQuestions)
    .map((q, i) => normalizeGeneratedQuestion(q, i));

  return {
    provider,
    model,
    moduleTitle: String(parsed.moduleTitle || topic).trim(),
    moduleDescription: String(parsed.moduleDescription || `Módulo educativo sobre ${topic}.`).trim(),
    durationMinutes: Number(parsed.durationMinutes) || safeLessons * 10,
    lessons,
    quizTitle: String(parsed.quizTitle || `Quiz: ${parsed.moduleTitle || topic}`).trim(),
    passingScore: Number(parsed.passingScore) || 80,
    questions
  };
}

async function generateQuizQuestionsWithAI({
  courseTitle = 'Academia Segura SafeLink AI',
  topic = '',
  questionText = '',
  count = 5,
  instructions = ''
}) {
  const modeSingleOptions = Boolean(questionText && String(questionText).trim());
  const safeCount = modeSingleOptions ? 1 : Math.max(1, Math.min(12, Number(count) || 5));

  const systemPrompt = [
    'Eres SafeLink QuizBuilder AI, especialista en evaluaciones de ciberseguridad y prevención de fraudes digitales en Costa Rica.',
    'Responde EXCLUSIVAMENTE con un objeto JSON válido con la clave "questions":',
    '{ "questions": [ { "questionText": "string", "options": ["op1", "op2", "op3", "op4"], "correctIdx": 0, "explanation": "string" } ] }'
  ].join('\n');

  const userPrompt = modeSingleOptions
    ? [
        `Curso: ${courseTitle}`,
        `Pregunta escrita por el administrador: "${questionText.trim()}"`,
        instructions ? `Indicaciones: ${instructions}` : '',
        'Redacta exactamente 4 opciones de respuesta claras y plausibles en español para esta pregunta, indica el índice correcto en correctIdx (0 a 3) y agrega una explicación educativa.'
      ].filter(Boolean).join('\n')
    : [
        `Curso: ${courseTitle}`,
        `Tema o módulo: ${topic || courseTitle}`,
        instructions ? `Indicaciones del administrador: ${instructions}` : '',
        `Genera exactamente ${safeCount} preguntas de selección única en español de Costa Rica, cada una con exactamente 4 opciones, variando el índice de la respuesta correcta (correctIdx de 0 a 3) y una explicación breve.`
      ].filter(Boolean).join('\n');

  const { parsed, model, provider } = await callDeepSeekJson(systemPrompt, userPrompt);
  const rawList = Array.isArray(parsed.questions) ? parsed.questions : [];
  const questions = rawList.slice(0, safeCount).map((q, i) => {
    const norm = normalizeGeneratedQuestion(q, i);
    if (modeSingleOptions) {
      norm.questionText = questionText.trim();
    }
    return norm;
  });

  return { provider, model, questions };
}

module.exports = {
  generateModuleWithAI,
  generateQuizQuestionsWithAI
};
