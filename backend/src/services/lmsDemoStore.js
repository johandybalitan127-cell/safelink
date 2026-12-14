/**
 * SafeLink AI - Respaldo en memoria del LMS (Programas, 7 Cursos, Módulos, Lecciones, Evaluaciones y Diplomas)
 * Se activa ÚNICAMENTE cuando ALLOW_DEMO_MODE=true y MySQL no está disponible (ej. despliegue de 1 solo nodo en Railway).
 */

const crypto = require('crypto');
const { store } = require('./demoStore');

const lmsStore = {
  programs: [
    {
      id: 1,
      title: 'Formación en Ciberseguridad y Prevención de Estafas Digitales',
      slug: 'formacion-ciberseguridad-estafas-digitales-cr',
      description: 'Programa integral de formación ciudadana diseñado por Academia Segura de SafeLink AI para prevenir phishing, estafas con SINPE Móvil, ingeniería social y amenazas digitales en Costa Rica.',
      generalObjectives: [
        'Identificar enlaces maliciosos, dominios clonados y correos de phishing.',
        'Reconocer señales de comprobantes SINPE Móvil falsos y aplicar verificación bancaria real.',
        'Detectar ingeniería social en WhatsApp, SMS, llamadas y redes sociales.',
        'Aplicar un protocolo claro de respuesta ante incidentes digitales en Costa Rica.'
      ],
      estimatedHours: 10,
      academicLevel: 'INTEGRAL',
      passingScore: 80,
      finalExamQuestionCount: 30,
      finalExamTimeLimit: 60,
      finalExamMaxAttempts: 3,
      diplomaTitle: 'Diploma de Formación en Ciberseguridad y Prevención de Estafas Digitales',
      academicDirector: 'Dirección Académica — Academia Segura SafeLink AI',
      status: 'PUBLISHED',
      courseIds: [1, 2, 3, 4, 5, 6, 7]
    }
  ],
  courses: [
    {
      id: 1,
      title: 'Fundamentos de ciberseguridad',
      slug: 'curso-1-fundamentos-ciberseguridad',
      shortDescription: 'Bases prácticas de seguridad digital, protección de datos personales y resguardo de cuentas en Costa Rica.',
      category: 'Fundamentos',
      difficulty: 'BASICO',
      estimatedDuration: '90 min',
      instructor: 'Equipo Academia Segura — SafeLink AI',
      status: 'PUBLISHED',
      orderIndex: 1,
      isFeatured: true,
      isSequential: true,
      certificateEnabled: true,
      certificateTitle: 'Certificado en Fundamentos de Ciberseguridad',
      minPassingScore: 80
    },
    {
      id: 2,
      title: 'Detección de enlaces peligrosos',
      slug: 'curso-2-deteccion-enlaces-peligrosos',
      shortDescription: 'Aprende a identificar phishing, dominios fraudulentos, acortadores y analizar enlaces con SafeLink.',
      category: 'Phishing y Enlaces',
      difficulty: 'BASICO',
      estimatedDuration: '90 min',
      instructor: 'Equipo Academia Segura — SafeLink AI',
      status: 'PUBLISHED',
      orderIndex: 2,
      isFeatured: true,
      isSequential: true,
      certificateEnabled: true,
      certificateTitle: 'Certificado en Detección de Enlaces Peligrosos',
      minPassingScore: 80
    },
    {
      id: 3,
      title: 'Prevención de estafas con SINPE Móvil',
      slug: 'curso-3-prevencion-estafas-sinpe-movil',
      shortDescription: 'Identifica señales de comprobantes SINPE Móvil falsos y aplica verificación bancaria real.',
      category: 'SINPE Móvil',
      difficulty: 'INTERMEDIO',
      estimatedDuration: '90 min',
      instructor: 'Equipo Academia Segura — SafeLink AI',
      status: 'PUBLISHED',
      orderIndex: 3,
      isFeatured: true,
      isSequential: true,
      certificateEnabled: true,
      certificateTitle: 'Certificado en Prevención de Estafas con SINPE Móvil',
      minPassingScore: 80
    },
    {
      id: 4,
      title: 'Mensajes fraudulentos e ingeniería social',
      slug: 'curso-4-mensajes-fraudulentos-ingenieria-social',
      shortDescription: 'Detecta manipulación emocional, falsas urgencias y estafas en WhatsApp, SMS y correo.',
      category: 'Ingeniería Social',
      difficulty: 'INTERMEDIO',
      estimatedDuration: '90 min',
      instructor: 'Equipo Academia Segura — SafeLink AI',
      status: 'PUBLISHED',
      orderIndex: 4,
      isFeatured: false,
      isSequential: true,
      certificateEnabled: true,
      certificateTitle: 'Certificado en Ingeniería Social y Mensajes Fraudulentos',
      minPassingScore: 80
    },
    {
      id: 5,
      title: 'Seguridad en redes sociales',
      slug: 'curso-5-seguridad-redes-sociales',
      shortDescription: 'Protege tus perfiles, detecta cuentas falsas y navega con seguridad en redes sociales.',
      category: 'Redes Sociales',
      difficulty: 'BASICO',
      estimatedDuration: '75 min',
      instructor: 'Equipo Academia Segura — SafeLink AI',
      status: 'PUBLISHED',
      orderIndex: 5,
      isFeatured: false,
      isSequential: true,
      certificateEnabled: true,
      certificateTitle: 'Certificado en Seguridad en Redes Sociales',
      minPassingScore: 80
    },
    {
      id: 6,
      title: 'Inteligencia artificial y amenazas digitales',
      slug: 'curso-6-inteligencia-artificial-amenazas-digitales',
      shortDescription: 'Comprende beneficios y límites de la IA, deepfakes, audios manipulados y herramientas de SafeLink.',
      category: 'Inteligencia Artificial',
      difficulty: 'AVANZADO',
      estimatedDuration: '90 min',
      instructor: 'Equipo Academia Segura — SafeLink AI',
      status: 'PUBLISHED',
      orderIndex: 6,
      isFeatured: false,
      isSequential: true,
      certificateEnabled: true,
      certificateTitle: 'Certificado en Inteligencia Artificial y Seguridad Digital',
      minPassingScore: 80
    },
    {
      id: 7,
      title: 'Respuesta ante incidentes digitales',
      slug: 'curso-7-respuesta-incidentes-digitales',
      shortDescription: 'Pasos claros para identificar un incidente, actuar rápido, conservar evidencias y recuperarte.',
      category: 'Respuesta a Incidentes',
      difficulty: 'INTERMEDIO',
      estimatedDuration: '75 min',
      instructor: 'Equipo Academia Segura — SafeLink AI',
      status: 'PUBLISHED',
      orderIndex: 7,
      isFeatured: false,
      isSequential: true,
      certificateEnabled: true,
      certificateTitle: 'Certificado en Respuesta ante Incidentes Digitales',
      minPassingScore: 80
    }
  ],
  modules: [
    { id: 1, courseId: 1, title: 'Introducción a la ciberseguridad', description: 'Conceptos clave y amenazas cotidianas.', orderIndex: 1, status: 'PUBLISHED' },
    { id: 2, courseId: 1, title: 'Protección de información personal', description: 'Datos personales y Ley N.° 8968.', orderIndex: 2, status: 'PUBLISHED' },
    { id: 3, courseId: 1, title: 'Seguridad de cuentas', description: 'Contraseñas seguras y 2FA.', orderIndex: 3, status: 'PUBLISHED' },
    { id: 4, courseId: 2, title: 'Introducción al phishing', description: 'Cómo operan los engaños por enlace.', orderIndex: 1, status: 'PUBLISHED' },
    { id: 5, courseId: 2, title: 'Identificación de enlaces sospechosos', description: 'Dominios clonados y acortadores.', orderIndex: 2, status: 'PUBLISHED' },
    { id: 6, courseId: 2, title: 'Análisis preventivo con LinkGuard', description: 'Uso del analizador de enlaces SafeLink.', orderIndex: 3, status: 'PUBLISHED' },
    { id: 7, courseId: 3, title: 'Introducción a SINPE Móvil', description: 'Uso responsable y límites diarios.', orderIndex: 1, status: 'PUBLISHED' },
    { id: 8, courseId: 3, title: 'Comprobantes falsos', description: 'Señales de manipulación en capturas.', orderIndex: 2, status: 'PUBLISHED' },
    { id: 9, courseId: 3, title: 'Verificación de transferencias', description: 'Confirmación directa en la app del banco.', orderIndex: 3, status: 'PUBLISHED' },
    { id: 10, courseId: 4, title: 'Ingeniería social', description: 'Urgencia artificial y manipulación emocional.', orderIndex: 1, status: 'PUBLISHED' },
    { id: 11, courseId: 4, title: 'Estafas por mensajes', description: 'WhatsApp, SMS y correos falsos.', orderIndex: 2, status: 'PUBLISHED' },
    { id: 12, courseId: 4, title: 'Detección con ScamGuard', description: 'Análisis preventivo de conversaciones.', orderIndex: 3, status: 'PUBLISHED' },
    { id: 13, courseId: 5, title: 'Protección de perfiles', description: 'Privacidad y cuentas falsas.', orderIndex: 1, status: 'PUBLISHED' },
    { id: 14, courseId: 5, title: 'Suplantación de identidad', description: 'Perfiles clonados y falsos contactos.', orderIndex: 2, status: 'PUBLISHED' },
    { id: 15, courseId: 5, title: 'Navegación segura', description: 'Publicaciones sospechosas y dispositivos.', orderIndex: 3, status: 'PUBLISHED' },
    { id: 16, courseId: 6, title: 'IA aplicada a la seguridad', description: 'Beneficios y limitaciones de la IA.', orderIndex: 1, status: 'PUBLISHED' },
    { id: 17, courseId: 6, title: 'Amenazas emergentes', description: 'Deepfakes y audios manipulados.', orderIndex: 2, status: 'PUBLISHED' },
    { id: 18, courseId: 6, title: 'Herramientas de SafeLink', description: 'Cuándo usar cada agente de IA.', orderIndex: 3, status: 'PUBLISHED' },
    { id: 19, courseId: 7, title: 'Identificación de incidentes', description: 'Señales de cuenta comprometida.', orderIndex: 1, status: 'PUBLISHED' },
    { id: 20, courseId: 7, title: 'Qué hacer ante una estafa', description: 'Banco, evidencias y denuncia ante el OIJ.', orderIndex: 2, status: 'PUBLISHED' },
    { id: 21, courseId: 7, title: 'Recuperación y prevención', description: 'Cambio de claves y revisión de sesiones.', orderIndex: 3, status: 'PUBLISHED' }
  ],
  lessons: [
    { id: 1, moduleId: 1, title: 'Qué es la ciberseguridad cotidiana', contentType: 'TEXT', contentHtml: '<p>La ciberseguridad protege tus cuentas bancarias, mensajería y datos personales en Costa Rica.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 2, moduleId: 2, title: 'Datos personales y Ley N.° 8968', contentType: 'TEXT', contentHtml: '<p>Resguarda tu cédula, cuentas IBAN y contraseñas; verifica siempre quién solicita tus datos.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 3, moduleId: 3, title: 'Contraseñas seguras y 2FA', contentType: 'TEXT', contentHtml: '<p>Activa la verificación en dos pasos en WhatsApp, correo y banca en línea.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 4, moduleId: 4, title: 'Señales de advertencia de phishing', contentType: 'TEXT', contentHtml: '<p>Desconfía de correos o SMS que amenazan con bloquear tu cuenta hoy.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 5, moduleId: 5, title: 'Dominios clonados y acortadores', contentType: 'TEXT', contentHtml: '<p>Revisa el dominio raíz exacto antes de ingresar credenciales.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 6, moduleId: 6, title: 'Cómo analizar un enlace en LinkGuard', contentType: 'TEXT', contentHtml: '<p>Pega el enlace sospechoso sin abrirlo en tu navegador y evalúa las señales de riesgo.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 7, moduleId: 7, title: 'Uso seguro de SINPE Móvil', contentType: 'TEXT', contentHtml: '<p>Configura límites diarios prudentes y activa notificaciones bancarias.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 8, moduleId: 8, title: 'Señales de un comprobante SINPE falso', contentType: 'TEXT', contentHtml: '<p><strong>Importante:</strong> Ninguna imagen garantiza por sí sola que la transferencia se realizó; confirma siempre en tu app bancaria oficial.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 9, moduleId: 9, title: 'Confirmación bancaria antes de entregar productos', contentType: 'TEXT', contentHtml: '<p>Revisa tus movimientos acreditados antes de entregar mercadería o hacer devoluciones.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 10, moduleId: 10, title: 'Manipulación emocional y falsas urgencias', contentType: 'TEXT', contentHtml: '<p>Los estafadores apelan al miedo o la prisa para evitar que verifiques.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 11, moduleId: 11, title: 'Video educativo: Cómo detectar estafas digitales', contentType: 'VIDEO', contentHtml: '<p>Aprende a identificar los engaños más frecuentes en WhatsApp, SMS y llamadas.</p>', videoUrl: '/videos/estafas-digitales.mp4', durationMinutes: 8, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 12, moduleId: 12, title: 'Análisis de mensajes con ScamGuard', contentType: 'TEXT', contentHtml: '<p>Pega el mensaje sospechoso en ScamGuard para identificar vectores de engaño.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 13, moduleId: 13, title: 'Privacidad en redes sociales', contentType: 'TEXT', contentHtml: '<p>Limita la información pública de tu perfil y evita exponer documentos.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 14, moduleId: 14, title: 'Perfiles clonados y suplantación', contentType: 'TEXT', contentHtml: '<p>Confirma por llamada directa si un conocido te pide dinero desde un perfil nuevo.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 15, moduleId: 15, title: 'Navegación segura en dispositivos', contentType: 'TEXT', contentHtml: '<p>Mantén tu teléfono actualizado y evita enlaces de sorteos desconocidos.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 16, moduleId: 16, title: 'IA preventiva: beneficios y límites', contentType: 'TEXT', contentHtml: '<p>La IA apoya la detección temprana pero siempre se complementa con verificación oficial.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 17, moduleId: 17, title: 'Deepfakes y audios manipulados', contentType: 'TEXT', contentHtml: '<p>Usa una palabra clave familiar ante llamadas urgentes sospechosas.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 18, moduleId: 18, title: 'Ecosistema de agentes SafeLink AI', contentType: 'TEXT', contentHtml: '<p>LinkGuard, MailGuard, ScamGuard, VisionGuard, OfferGuard y CallGuard trabajan para protegerte.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 19, moduleId: 19, title: 'Señales de compromiso de cuenta', contentType: 'TEXT', contentHtml: '<p>Revisa alertas de inicio de sesión o movimientos desconocidos de inmediato.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 20, moduleId: 20, title: 'Protocolo ante una estafa en Costa Rica', contentType: 'TEXT', contentHtml: '<p>Contacta a tu banco, guarda evidencias y denuncia ante el OIJ (800-8000-645).</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true },
    { id: 21, moduleId: 21, title: 'Recuperación y cierre de sesiones', contentType: 'TEXT', contentHtml: '<p>Cambia tus contraseñas desde un equipo seguro y cierra sesiones abiertas.</p>', durationMinutes: 10, orderIndex: 1, status: 'PUBLISHED', isRequired: true }
  ],
  assessments: [
    {
      id: 1,
      courseId: 1,
      programId: 1,
      isFinalExam: true,
      title: 'Evaluación Final Integral de Ciberseguridad',
      passingScore: 80,
      maxAttempts: 3,
      timeLimitMinutes: 60,
      status: 'PUBLISHED',
      questions: [
        {
          id: 1,
          questionText: '¿Cómo se confirma realmente que recibiste un pago por SINPE Móvil?',
          questionType: 'SINGLE_CHOICE',
          points: 50,
          explanation: 'Solo el movimiento acreditado en tu aplicación bancaria oficial confirma el depósito.',
          options: [
            { id: 1, optionText: 'Verificando el saldo y movimientos directamente en la app oficial del banco', isCorrect: true, orderIndex: 1 },
            { id: 2, optionText: 'Confiando únicamente en la captura enviada por WhatsApp', isCorrect: false, orderIndex: 2 }
          ]
        },
        {
          id: 2,
          questionText: 'Si un desconocido te pide un código de 6 dígitos que llegó a tu SMS, ¿qué debes hacer?',
          questionType: 'SINGLE_CHOICE',
          points: 50,
          explanation: 'Nunca compartas códigos OTP; buscan secuestrar tu cuenta.',
          options: [
            { id: 3, optionText: 'Nunca compartir el código y activar verificación en dos pasos', isCorrect: true, orderIndex: 1 },
            { id: 4, optionText: 'Reenviar el código de inmediato para ayudar', isCorrect: false, orderIndex: 2 }
          ]
        }
      ]
    }
  ],
  enrollments: [
    { id: 1, userId: 3, courseId: 1, status: 'COMPLETED', progressPercent: 100, enrolledAt: new Date().toISOString(), lastActivityAt: new Date().toISOString() },
    { id: 2, userId: 3, courseId: 3, status: 'ACTIVE', progressPercent: 66, enrolledAt: new Date().toISOString(), lastActivityAt: new Date().toISOString() }
  ],
  programEnrollments: [
    { id: 1, userId: 3, programId: 1, status: 'ACTIVE', progressPercent: 28, enrolledAt: new Date().toISOString() }
  ],
  attempts: [],
  certificates: [],
  diplomas: [
    {
      id: 1,
      userId: 3,
      programId: 1,
      diplomaCode: 'SLDP-1-3-CR2026',
      title: 'Diploma de Formación en Ciberseguridad y Prevención de Estafas Digitales',
      studentNameSnapshot: 'Mariana Rojas (Ciudadana)',
      programTitleSnapshot: 'Formación en Ciberseguridad y Prevención de Estafas Digitales',
      hoursSnapshot: 10,
      finalExamScore: 100,
      publicNameConsent: true,
      issuedAt: new Date().toISOString(),
      revoked: false
    }
  ]
};

function nextLmsId(arr) {
  return arr.length === 0 ? 1 : Math.max(...arr.map((x) => Number(x.id) || 0)) + 1;
}

function getCourseWithTree(courseId, hideCorrect = false) {
  const course = lmsStore.courses.find((c) => c.id === Number(courseId));
  if (!course) return null;
  const modules = lmsStore.modules
    .filter((m) => m.courseId === course.id)
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((m) => ({
      ...m,
      lessons: lmsStore.lessons.filter((l) => l.moduleId === m.id).sort((a, b) => a.orderIndex - b.orderIndex)
    }));
  const assessments = lmsStore.assessments
    .filter((a) => a.courseId === course.id && !a.isFinalExam)
    .map((a) => ({
      ...a,
      questions: (a.questions || []).map((q) => ({
        ...q,
        options: (q.options || []).map((o) => (hideCorrect ? { id: o.id, optionText: o.optionText, orderIndex: o.orderIndex } : o))
      }))
    }));
  return {
    ...course,
    modules,
    assessments,
    modulesCount: modules.length,
    lessonsCount: modules.reduce((acc, m) => acc + m.lessons.length, 0),
    enrollmentsCount: lmsStore.enrollments.filter((e) => e.courseId === course.id).length
  };
}

function findDemoUser(userId) {
  return store.users.find((u) => u.id === Number(userId)) || { id: Number(userId), fullName: 'Estudiante SafeLink', email: 'usuario@safelink.cr' };
}

function createDemoDiploma({ userId, programId, title, hours, finalExamScore = 100 }) {
  const student = findDemoUser(userId);
  const program = lmsStore.programs.find((p) => p.id === Number(programId)) || lmsStore.programs[0];
  const code = `SLDP-${program.id}-${student.id}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const dip = {
    id: nextLmsId(lmsStore.diplomas),
    userId: student.id,
    programId: program.id,
    diplomaCode: code,
    title: title || program.diplomaTitle,
    studentNameSnapshot: student.fullName,
    programTitleSnapshot: program.title,
    hoursSnapshot: Number(hours) || program.estimatedHours || 10,
    finalExamScore: Number(finalExamScore) || 100,
    publicNameConsent: true,
    issuedAt: new Date().toISOString(),
    revoked: false
  };
  lmsStore.diplomas.unshift(dip);
  return dip;
}

module.exports = {
  lmsStore,
  nextLmsId,
  getCourseWithTree,
  findDemoUser,
  createDemoDiploma
};
