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
  existingModules = [],
  lessonsCount = 2,
  questionsCount = 5
}) {
  const safeLessons = Math.max(1, Math.min(4, Number(lessonsCount) || 2));
  const safeQuestions = Math.max(1, Math.min(12, Number(questionsCount) || 5));
  const existingTitles = (Array.isArray(existingModules) ? existingModules : [])
    .map((m) => (typeof m === 'string' ? m : m?.title))
    .filter(Boolean);

  const systemPrompt = [
    'Eres SafeLink CourseBuilder AI, diseñador instruccional experto en educación digital y cursos interactivos.',
    'REGLA CRÍTICA ANTI-DUPLICADOS: NUNCA repitas ni parafrasees un módulo que ya existe en el curso. Cada módulo nuevo debe cubrir un subtema claramente distinto y progresivo.',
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
    `Módulos YA EXISTENTES (PROHIBIDO repetir estos títulos o temas): ${existingTitles.length > 0 ? existingTitles.join(' | ') : 'Ninguno aún'}`,
    `Tema solicitado para el nuevo módulo: ${topic}`,
    instructions ? `Instrucciones adicionales del administrador: ${instructions}` : '',
    `Genera exactamente ${safeLessons} lecciones educativas claras (usando <p>, <ul>, <li>, <strong>) y un quiz con exactamente ${safeQuestions} preguntas de selección única.`,
    'Cada pregunta debe tener exactamente 4 opciones realistas, variar la posición de correctIdx (0, 1, 2 o 3) e incluir una explicación breve.'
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

async function chatCourseBuilderAgent({
  courseTitle = 'Academia Segura SafeLink AI',
  modules = [],
  currentQuestions = [],
  message = '',
  history = []
}) {
  const systemPrompt = [
    'Eres SafeLink CourseBuilder AI, un asistente conversacional experto en diseño de cursos de ciberseguridad y prevención de estafas digitales en Costa Rica.',
    'Ayudas al administrador a:',
    '1) Crear CURSOS COMPLETOS automáticamente con sus módulos, lecciones y quizzes de 5 o más preguntas (action: "CREATE_COURSE").',
    '2) Crear MÓDULOS completos automáticamente dentro del curso actual con lecciones y quizzes de 5 o más preguntas (action: "CREATE_MODULE").',
    '3) Generar o agregar múltiples preguntas (5, 6, 8, 10+ preguntas, sin límite de 4) con 4 opciones cada una (action: "ADD_QUESTIONS").',
    '4) Escribir las 4 opciones de respuesta, indicar la correcta y la explicación para una pregunta que el administrador escriba o mencione (action: "WRITE_OPTIONS").',
    '5) Conversar o dar ideas pedagógicas (action: "CHAT_ONLY").',
    '',
    'Responde SIEMPRE EXCLUSIVAMENTE en formato JSON válido con esta estructura:',
    '{',
    '  "reply": "Respuesta breve, amable y clara en español explicando lo que hiciste.",',
    '  "action": "CREATE_COURSE" | "CREATE_MODULE" | "ADD_QUESTIONS" | "WRITE_OPTIONS" | "CHAT_ONLY",',
    '  "targetQuestionIndex": 0,',
    '  "courseData": {',
    '    "title": "string",',
    '    "shortDescription": "string",',
    '    "category": "Prevención Digital",',
    '    "difficulty": "BASICO" | "INTERMEDIO" | "AVANZADO",',
    '    "estimatedDuration": "60 min",',
    '    "modules": [',
    '      {',
    '        "moduleTitle": "string",',
    '        "moduleDescription": "string",',
    '        "durationMinutes": 20,',
    '        "lessons": [ { "title": "string", "contentType": "TEXT", "contentHtml": "<p>...</p>", "durationMinutes": 10 } ],',
    '        "quizTitle": "string",',
    '        "passingScore": 80,',
    '        "questions": [ { "questionText": "string", "options": ["op1","op2","op3","op4"], "correctIdx": 0, "explanation": "string" } ]',
    '      }',
    '    ]',
    '  },',
    '  "moduleData": {',
    '    "moduleTitle": "string",',
    '    "moduleDescription": "string",',
    '    "durationMinutes": 20,',
    '    "lessons": [ { "title": "string", "contentType": "TEXT", "contentHtml": "<p>...</p>", "durationMinutes": 10 } ],',
    '    "quizTitle": "string",',
    '    "passingScore": 80,',
    '    "questions": [ { "questionText": "string", "options": ["op1","op2","op3","op4"], "correctIdx": 0, "explanation": "string" } ]',
    '  },',
    '  "questions": [ { "questionText": "string", "options": ["op1","op2","op3","op4"], "correctIdx": 0, "explanation": "string" } ]',
    '}',
    'Reglas:',
    '- REGLA ANTI-DUPLICADOS OBLIGATORIA: Revisa la lista de "Módulos existentes". NUNCA repitas un título ni un tema de módulo que ya exista. En CREATE_COURSE, cada módulo dentro de courseData.modules debe tener un título y enfoque ÚNICO y progresivo (ej. Módulo 1: Fundamentos, Módulo 2: Técnicas prácticas, Módulo 3: Seguridad y casos avanzados), jamás dos módulos repetidos.',
    '- Si el usuario pide crear un CURSO nuevo, usa action="CREATE_COURSE" y llena courseData con al menos 2 módulos DISTINTOS, cada uno con al menos 2 lecciones y un quiz de 5+ preguntas.',
    '- Si el usuario pide crear un MÓDULO, usa action="CREATE_MODULE" y llena moduleData con un tema NUEVO que NO esté en los módulos existentes, con al menos 2 lecciones y al menos 5 preguntas (o la cantidad que pida, hasta 12).',
    '- Si el usuario pide agregar/generar preguntas, usa action="ADD_QUESTIONS" y llena "questions" con la cantidad solicitada (por defecto 5, puede ser 5, 6, 8, 10).',
    '- Si el usuario escribe una pregunta y pide las opciones de respuesta (o pide opciones para "pregunta N"), usa action="WRITE_OPTIONS", pon targetQuestionIndex (0-based; si menciona "pregunta 3" pon 2, si es pregunta nueva pon -1) y pon 1 objeto en "questions" con questionText, 4 options, correctIdx (0-3) y explanation.',
    '- Varía siempre correctIdx entre 0, 1, 2 y 3.'
  ].join('\n');

  const recentHistory = (Array.isArray(history) ? history : [])
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'Administrador' : 'Agente IA'}: ${String(h.text || '').slice(0, 300)}`)
    .join('\n');

  const userPrompt = [
    `Curso actual: ${courseTitle}`,
    `Módulos existentes (${modules.length}): ${modules.map((m, i) => `${i + 1}. ${m.title}`).join(' | ') || 'Ninguno aún'}`,
    `Preguntas actuales en el formulario del quiz (${currentQuestions.length}): ${currentQuestions.map((q, i) => `P${i + 1}: ${q.questionText || '(vacía)'}`).join(' | ') || 'Ninguna'}`,
    recentHistory ? `Historial reciente:\n${recentHistory}` : '',
    `Solicitud actual del administrador: ${String(message).trim()}`
  ].filter(Boolean).join('\n\n');

  const { parsed, model, provider } = await callDeepSeekJson(systemPrompt, userPrompt, 45000);
  const action = ['CREATE_COURSE', 'CREATE_MODULE', 'ADD_QUESTIONS', 'WRITE_OPTIONS', 'CHAT_ONLY'].includes(parsed.action)
    ? parsed.action
    : 'CHAT_ONLY';

  const normalizeMod = (md, fallbackTitle = 'Nuevo módulo generado por IA') => {
    const rawLessons = Array.isArray(md?.lessons) && md.lessons.length > 0
      ? md.lessons
      : [{ title: `Introducción a ${md?.moduleTitle || fallbackTitle}`, contentHtml: `<p>${md?.moduleDescription || 'Contenido educativo.'}</p>`, durationMinutes: 10 }];
    const rawQs = Array.isArray(md?.questions) && md.questions.length > 0 ? md.questions : [];
    return {
      moduleTitle: String(md?.moduleTitle || fallbackTitle).trim(),
      moduleDescription: String(md?.moduleDescription || 'Módulo educativo creado con SafeLink AI.').trim(),
      durationMinutes: Number(md?.durationMinutes) || rawLessons.length * 10,
      lessons: rawLessons.slice(0, 6).map((l, i) => ({
        title: String(l?.title || `Lección ${i + 1}`).trim(),
        contentType: 'TEXT',
        contentHtml: String(l?.contentHtml || `<p>${l?.title || 'Contenido educativo'}</p>`).trim(),
        durationMinutes: Number(l?.durationMinutes) || 10
      })),
      quizTitle: String(md?.quizTitle || `Quiz: ${md?.moduleTitle || fallbackTitle}`).trim(),
      passingScore: Number(md?.passingScore) || 80,
      questions: rawQs.slice(0, 12).map((q, i) => normalizeGeneratedQuestion(q, i))
    };
  };

  let courseData = null;
  if (action === 'CREATE_COURSE' && parsed.courseData) {
    const cd = parsed.courseData;
    const rawMods = Array.isArray(cd.modules) && cd.modules.length > 0
      ? cd.modules
      : [parsed.moduleData || { moduleTitle: `Módulo 1: ${cd.title || 'Fundamentos'}`, moduleDescription: cd.shortDescription || 'Contenido principal.' }];
    const seenKeys = new Set();
    const uniqueMods = [];
    for (let idx = 0; idx < rawMods.length && uniqueMods.length < 5; idx++) {
      const normalized = normalizeMod(rawMods[idx], `Módulo ${idx + 1}`);
      const key = normalized.moduleTitle
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/^modulo\s*\d+\s*[:.-]?\s*/i, '')
        .trim();
      if (key && !seenKeys.has(key)) {
        seenKeys.add(key);
        uniqueMods.push(normalized);
      }
    }
    courseData = {
      title: String(cd.title || 'Nuevo curso generado por IA').trim(),
      shortDescription: String(cd.shortDescription || 'Curso interactivo creado con SafeLink AI.').trim(),
      category: String(cd.category || 'Prevención Digital').trim(),
      difficulty: ['BASICO', 'INTERMEDIO', 'AVANZADO'].includes(cd.difficulty) ? cd.difficulty : 'BASICO',
      estimatedDuration: String(cd.estimatedDuration || '60 min').trim(),
      modules: uniqueMods
    };
  }

  let moduleData = null;
  if (action === 'CREATE_MODULE' && parsed.moduleData) {
    const md = { ...parsed.moduleData };
    if ((!Array.isArray(md.questions) || md.questions.length === 0) && Array.isArray(parsed.questions)) {
      md.questions = parsed.questions;
    }
    moduleData = normalizeMod(md);
  }

  const questions = (Array.isArray(parsed.questions) ? parsed.questions : [])
    .slice(0, 12)
    .map((q, i) => normalizeGeneratedQuestion(q, i));

  return {
    provider,
    model,
    action,
    reply: String(parsed.reply || 'Listo, procesé tu solicitud.').trim(),
    targetQuestionIndex: Number.isInteger(Number(parsed.targetQuestionIndex)) ? Number(parsed.targetQuestionIndex) : -1,
    courseData,
    moduleData,
    questions
  };
}

module.exports = {
  generateModuleWithAI,
  generateQuizQuestionsWithAI,
  chatCourseBuilderAgent
};
