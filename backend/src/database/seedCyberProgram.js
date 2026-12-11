/**
 * SafeLink AI - Seed Idempotente del Programa Principal:
 * "Formación en Ciberseguridad y Prevención de Estafas Digitales"
 * 7 cursos, 21 módulos, lecciones educativas reales contextualizadas a Costa Rica
 * y Evaluación Final Integral de Ciberseguridad (nota mínima 80/100, 60 min, 3 intentos).
 */

const {
  AcademyProgram,
  AcademyProgramCourse,
  AcademyCourse,
  AcademyModule,
  AcademyLesson,
  AcademyAssessment,
  AcademyQuestion,
  AcademyQuestionOption
} = require('../models');
const { runProgramsMigration } = require('./programsMigration');

const PROGRAM_SLUG = 'formacion-ciberseguridad-estafas-digitales-cr';

const COURSES_SPEC = [
  {
    slug: 'curso-1-fundamentos-ciberseguridad',
    title: 'Fundamentos de ciberseguridad',
    shortDescription: 'Bases prácticas de seguridad digital, protección de datos personales y resguardo de cuentas en Costa Rica.',
    category: 'Fundamentos',
    difficulty: 'BASICO',
    estimatedDuration: '90 min',
    certificateTitle: 'Certificado en Fundamentos de Ciberseguridad',
    modules: [
      {
        title: 'Introducción a la ciberseguridad',
        description: 'Qué es la ciberseguridad, su importancia cotidiana y las principales amenazas digitales.',
        lessons: [
          { title: 'Qué es la ciberseguridad y por qué importa en la vida cotidiana', html: '<p>La ciberseguridad protege tus dispositivos, cuentas bancarias, mensajería y datos personales frente a accesos no autorizados y engaños digitales.</p><p>En Costa Rica, la prevención diaria comienza con hábitos simples: verificar antes de hacer clic y nunca compartir credenciales.</p>' },
          { title: 'Principales amenazas digitales actuales', html: '<p>Las amenazas más comunes incluyen phishing por enlaces falsos, ingeniería social por WhatsApp/SMS, comprobantes SINPE Móvil manipulados y suplantación de identidad.</p>' }
        ]
      },
      {
        title: 'Protección de información personal',
        description: 'Datos personales, privacidad digital, identidad digital y resguardo de información confidencial.',
        lessons: [
          { title: 'Datos personales y Ley N.° 8968 en Costa Rica', html: '<p>Tu número de cédula, cuenta IBAN, contraseñas y códigos dinámicos son información sensible. Limita qué compartes en redes y verifica siempre quién solicita tus datos.</p>' },
          { title: 'Identidad digital y privacidad', html: '<p>Revisa los permisos de tus aplicaciones, evita redes Wi-Fi públicas para banca en línea y protege tu correo principal.</p>' }
        ]
      },
      {
        title: 'Seguridad de cuentas',
        description: 'Contraseñas seguras, autenticación de dos factores (2FA), gestores y recuperación segura.',
        lessons: [
          { title: 'Contraseñas seguras y gestores', html: '<p>Utiliza contraseñas únicas de al menos 12 caracteres por servicio. Nunca reutilices tu clave bancaria en redes sociales o sitios externos.</p>' },
          { title: 'Autenticación de dos factores (2FA) y recuperación segura', html: '<p>Activa 2FA en WhatsApp, correo y banca en línea. Recuerda que ningún funcionario legítimo te pedirá nunca tu código OTP por llamada o mensaje.</p>' }
        ]
      }
    ],
    quiz: {
      q: '¿Cuál es la mejor práctica para proteger tus cuentas digitales?',
      correct: 'Usar contraseñas únicas y activar autenticación de dos factores (2FA)',
      wrong: 'Usar la misma contraseña fácil de recordar en todos los bancos y redes'
    }
  },
  {
    slug: 'curso-2-deteccion-enlaces-peligrosos',
    title: 'Detección de enlaces peligrosos',
    shortDescription: 'Aprende a identificar phishing, dominios fraudulentos, acortadores y analizar enlaces con SafeLink.',
    category: 'Phishing y Enlaces',
    difficulty: 'BASICO',
    estimatedDuration: '90 min',
    certificateTitle: 'Certificado en Detección de Enlaces Peligrosos',
    modules: [
      {
        title: 'Introducción al phishing',
        description: 'Qué es el phishing, cómo operan los engaños digitales y sus señales de advertencia.',
        lessons: [
          { title: 'Qué es el phishing y señales de advertencia', html: '<p>El phishing busca engañarte para que entregues claves, tarjetas o firma digital mediante sitios que imitan bancos o entidades públicas.</p>' }
        ]
      },
      {
        title: 'Identificación de enlaces sospechosos',
        description: 'Dominios fraudulentos, URLs engañosas, acortadores y páginas clonadas.',
        lessons: [
          { title: 'Dominios oficiales vs. dominios clonados', html: '<p>Verifica siempre el dominio raíz exacto (por ejemplo, <strong>hacienda.go.cr</strong>). Desconfía de extensiones como <code>.top</code>, <code>.xyz</code> o acortadores enviados por desconocidos.</p>' }
        ]
      },
      {
        title: 'Análisis preventivo con SafeLink',
        description: 'Cómo verificar enlaces usando LinkGuard e interpretar los resultados de riesgo.',
        lessons: [
          { title: 'Uso de LinkGuard y casos prácticos', html: '<p>Pega el enlace sospechoso en LinkGuard sin abrirlo en tu navegador. Recuerda que un resultado de riesgo bajo es orientativo y siempre debes verificar por canales oficiales.</p>' }
        ]
      }
    ],
    quiz: {
      q: 'Si recibes un SMS con un enlace acortado diciendo que tu cuenta bancaria será bloqueada hoy, ¿qué debes hacer?',
      correct: 'No abrir el enlace, analizarlo en LinkGuard y verificar directamente en la app oficial del banco',
      wrong: 'Hacer clic de inmediato e ingresar tu usuario y clave dinámica'
    }
  },
  {
    slug: 'curso-3-prevencion-estafas-sinpe-movil',
    title: 'Prevención de estafas con SINPE Móvil',
    shortDescription: 'Identifica señales de comprobantes SINPE Móvil falsos y aplica verificación bancaria real.',
    category: 'SINPE Móvil',
    difficulty: 'INTERMEDIO',
    estimatedDuration: '90 min',
    certificateTitle: 'Certificado en Prevención de Estafas con SINPE Móvil',
    modules: [
      {
        title: 'Introducción a SINPE Móvil',
        description: 'Funcionamiento general, uso responsable y seguridad en transferencias.',
        lessons: [
          { title: 'Uso responsable de SINPE Móvil', html: '<p>SINPE Móvil permite transferencias inmediatas ligadas a tu número celular. Configura límites diarios prudentes y activa notificaciones de tu banco.</p>' }
        ]
      },
      {
        title: 'Comprobantes falsos',
        description: 'Señales de manipulación, inconsistencias visuales y ejemplos educativos ficticios.',
        lessons: [
          { title: 'Señales de edición en capturas de comprobantes', html: '<p>Revisa tipografías desalineadas, ausencia de número de referencia BCCR, fechas incompletas o presión para entregar un producto sin esperar la acreditación.</p><p><strong>Nota importante:</strong> SafeLink ayuda a detectar inconsistencias visuales mediante VisionGuard, pero no puede confirmar que una transferencia real se realizó únicamente a partir de una imagen.</p>' }
        ]
      },
      {
        title: 'Verificación de transferencias',
        description: 'Confirmación real en banca en línea, prevención comercial y pasos ante fraude.',
        lessons: [
          { title: 'Regla de oro: verifica siempre tu saldo real', html: '<p>Antes de entregar mercadería o devolver dinero por un supuesto "pago de más", ingresa directamente a la aplicación oficial de tu banco y confirma que el dinero esté acreditado.</p>' }
        ]
      }
    ],
    quiz: {
      q: '¿Puede una captura de pantalla o un análisis de imagen confirmar por sí solo que el dinero de un SINPE Móvil llegó a tu cuenta?',
      correct: 'No; siempre debes verificar el movimiento y saldo real directamente en tu aplicación bancaria oficial',
      wrong: 'Sí, si la captura tiene el logo del banco y el monto correcto es 100% real'
    }
  },
  {
    slug: 'curso-4-mensajes-fraudulentos-ingenieria-social',
    title: 'Mensajes fraudulentos e ingeniería social',
    shortDescription: 'Detecta manipulación emocional, falsas urgencias y estafas en WhatsApp, SMS y correo.',
    category: 'Ingeniería Social',
    difficulty: 'INTERMEDIO',
    estimatedDuration: '90 min',
    certificateTitle: 'Certificado en Ingeniería Social y Mensajes Fraudulentos',
    modules: [
      {
        title: 'Ingeniería social',
        description: 'Manipulación emocional, falsas urgencias y suplantación de identidad.',
        lessons: [
          { title: 'Cómo opera la manipulación emocional y la urgencia', html: '<p>Los estafadores crean miedo (embargos, multas, familiares en apuros) o prisa extrema para impedir que pienses con calma o consultes a alguien de confianza.</p>' }
        ]
      },
      {
        title: 'Estafas por mensajes',
        description: 'Modalidades en WhatsApp, SMS, correos electrónicos y redes sociales.',
        lessons: [
          { title: 'Robo de WhatsApp, falsa paquetería y correos de Hacienda', html: '<p>Nunca reenvíes códigos SMS de 6 dígitos ni descargues archivos ejecutables de supuestas facturas o paquetes retenidos.</p>', videoUrl: '/videos/estafas-digitales.mp4', contentType: 'VIDEO' }
        ]
      },
      {
        title: 'Detección y prevención con SafeLink',
        description: 'Uso de ScamGuard y MailGuard para evaluar mensajes sospechosos.',
        lessons: [
          { title: 'Cómo analizar conversaciones con ScamGuard', html: '<p>Copia el mensaje recibido en ScamGuard para identificar indicadores de fraude y recibir pasos preventivos inmediatos.</p>' }
        ]
      }
    ],
    quiz: {
      q: 'Un número desconocido te pide reenviar un código de 6 dígitos que llegó a tu SMS "por error". ¿Qué es?',
      correct: 'Un intento de secuestro de cuenta (WhatsApp o banca); nunca debes compartir ese código',
      wrong: 'Un procedimiento normal de soporte técnico'
    }
  },
  {
    slug: 'curso-5-seguridad-redes-sociales',
    title: 'Seguridad en redes sociales',
    shortDescription: 'Protege tus perfiles, detecta cuentas falsas y navega con seguridad en redes sociales.',
    category: 'Redes Sociales',
    difficulty: 'BASICO',
    estimatedDuration: '75 min',
    certificateTitle: 'Certificado en Seguridad en Redes Sociales',
    modules: [
      {
        title: 'Protección de perfiles',
        description: 'Configuración de privacidad, exposición de datos y cuentas falsas.',
        lessons: [
          { title: 'Configuración de privacidad en perfiles personales', html: '<p>Evita publicar tu ubicación en tiempo real, fotografías de documentos de identidad o rutinas familiares que faciliten la ingeniería social.</p>' }
        ]
      },
      {
        title: 'Suplantación de identidad',
        description: 'Perfiles fraudulentos, falsos contactos y ofertas engañosas.',
        lessons: [
          { title: 'Cómo detectar perfiles clonados y ofertas falsas', html: '<p>Verifica la antigüedad de la cuenta, desconfía de ventas con precios irreales que exigen adelanto por SINPE y confirma por llamada si un amigo te pide dinero.</p>' }
        ]
      },
      {
        title: 'Navegación segura',
        description: 'Publicaciones sospechosas, enlaces fraudulentos y protección de dispositivos.',
        lessons: [
          { title: 'Protección del dispositivo y enlaces en comentarios', html: '<p>Mantén tu sistema operativo actualizado y evita hacer clic en enlaces de sorteos o videos virales publicados por cuentas desconocidas.</p>' }
        ]
      }
    ],
    quiz: {
      q: 'Si un supuesto conocido te escribe desde un perfil nuevo pidiéndote dinero urgente, ¿qué debes hacer?',
      correct: 'Contactarlo por otro canal conocido (llamada directa) antes de transferir dinero',
      wrong: 'Transferir de inmediato por SINPE Móvil para ayudarlo rápido'
    }
  },
  {
    slug: 'curso-6-inteligencia-artificial-amenazas-digitales',
    title: 'Inteligencia artificial y amenazas digitales',
    shortDescription: 'Comprende beneficios y límites de la IA, deepfakes, audios manipulados y herramientas de SafeLink.',
    category: 'Inteligencia Artificial',
    difficulty: 'AVANZADO',
    estimatedDuration: '90 min',
    certificateTitle: 'Certificado en Inteligencia Artificial y Seguridad Digital',
    modules: [
      {
        title: 'Inteligencia artificial aplicada a la seguridad',
        description: 'Qué es la IA, análisis preventivo, beneficios y limitaciones.',
        lessons: [
          { title: 'IA preventiva: capacidades y limitaciones', html: '<p>La IA acelera la detección de patrones de fraude en texto, enlaces e imágenes, pero siempre debe complementarse con criterio humano y verificación oficial.</p>' }
        ]
      },
      {
        title: 'Amenazas digitales emergentes',
        description: 'Deepfakes, audios manipulados, imágenes fraudulentas y suplantación con IA.',
        lessons: [
          { title: 'Clonación de voz y videos sintéticos (Deepfakes)', html: '<p>Establece una palabra clave familiar para emergencias reales y desconfía de llamadas o videos urgentes que soliciten dinero inmediato.</p>' }
        ]
      },
      {
        title: 'Herramientas de SafeLink',
        description: 'LinkGuard, ScamGuard, MailGuard, VisionGuard, OfferGuard y CallGuard.',
        lessons: [
          { title: 'Cuándo usar cada agente de SafeLink AI', html: '<p>Utiliza LinkGuard para URLs, ScamGuard para WhatsApp/SMS, MailGuard para correos, VisionGuard para comprobantes SINPE, OfferGuard para empleos y CallGuard para llamadas.</p>' }
        ]
      }
    ],
    quiz: {
      q: '¿Cómo puedes protegerte frente a una llamada sospechosa que imita la voz de un familiar usando IA?',
      correct: 'Colgar, verificar llamando al número habitual del familiar y usar una palabra clave familiar',
      wrong: 'Obedecer la instrucción de no colgar y enviar dinero por SINPE'
    }
  },
  {
    slug: 'curso-7-respuesta-incidentes-digitales',
    title: 'Respuesta ante incidentes digitales',
    shortDescription: 'Pasos claros para identificar un incidente, actuar rápido, conservar evidencias y recuperarte.',
    category: 'Respuesta a Incidentes',
    difficulty: 'INTERMEDIO',
    estimatedDuration: '75 min',
    certificateTitle: 'Certificado en Respuesta ante Incidentes Digitales',
    modules: [
      {
        title: 'Identificación de incidentes',
        description: 'Señales de compromiso, accesos sospechosos y pérdida de información.',
        lessons: [
          { title: 'Señales tempranas de una cuenta comprometida', html: '<p>Alertas de inicio de sesión desconocidos, mensajes enviados que no escribiste o cargos no reconocidos requieren acción inmediata.</p>' }
        ]
      },
      {
        title: 'Qué hacer ante una estafa',
        description: 'Proteger cuentas, contactar al banco, conservar evidencias y denunciar ante el OIJ.',
        lessons: [
          { title: 'Protocolo de respuesta inmediata en Costa Rica', html: '<p>1) Contacta a tu banco para bloquear tarjetas/accesos. 2) Cambia contraseñas desde un dispositivo seguro. 3) Guarda capturas, números y comprobantes. 4) Denuncia ante el OIJ (línea confidencial 800-8000-645).</p>' }
        ]
      },
      {
        title: 'Recuperación y prevención',
        description: 'Cambio de contraseñas, revisión de dispositivos y prevención futura.',
        lessons: [
          { title: 'Revisión de sesiones activas y fortalecimiento', html: '<p>Cierra todas las sesiones abiertas en WhatsApp Web, correo y redes sociales, actualiza tus claves y activa alertas de seguridad.</p>' }
        ]
      }
    ],
    quiz: {
      q: 'Si sospechas que fuiste víctima de una estafa bancaria en Costa Rica, ¿cuál es el primer paso?',
      correct: 'Contactar inmediatamente al banco oficial, resguardar evidencias y presentar denuncia ante el OIJ',
      wrong: 'Borrar todos los mensajes y esperar varios días para ver si el dinero regresa'
    }
  }
];

async function seedCybersecurityProgram() {
  await runProgramsMigration();

  let program = await AcademyProgram.findOne({ where: { slug: PROGRAM_SLUG } });
  if (!program) {
    program = await AcademyProgram.create({
      title: 'Formación en Ciberseguridad y Prevención de Estafas Digitales',
      slug: PROGRAM_SLUG,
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
      status: 'PUBLISHED'
    });
  }

  let firstCourseId = null;

  for (let cIdx = 0; cIdx < COURSES_SPEC.length; cIdx++) {
    const spec = COURSES_SPEC[cIdx];
    let course = await AcademyCourse.findOne({ where: { slug: spec.slug } });
    if (!course) {
      course = await AcademyCourse.create({
        title: spec.title,
        slug: spec.slug,
        shortDescription: spec.shortDescription,
        category: spec.category,
        difficulty: spec.difficulty,
        estimatedDuration: spec.estimatedDuration,
        instructor: 'Equipo Academia Segura — SafeLink AI',
        status: 'PUBLISHED',
        orderIndex: cIdx + 1,
        isFeatured: cIdx < 3,
        isSequential: true,
        publishedAt: new Date(),
        certificateEnabled: true,
        certificateTitle: spec.certificateTitle,
        minPassingScore: 80
      });

      for (let mIdx = 0; mIdx < spec.modules.length; mIdx++) {
        const mSpec = spec.modules[mIdx];
        const mod = await AcademyModule.create({
          courseId: course.id,
          title: mSpec.title,
          slug: `${spec.slug}-m${mIdx + 1}`,
          description: mSpec.description,
          durationMinutes: 25,
          status: 'PUBLISHED',
          isPublished: true,
          orderIndex: mIdx + 1
        });

        for (let lIdx = 0; lIdx < mSpec.lessons.length; lIdx++) {
          const lSpec = mSpec.lessons[lIdx];
          await AcademyLesson.create({
            moduleId: mod.id,
            title: lSpec.title,
            contentType: lSpec.contentType || 'TEXT',
            contentHtml: lSpec.html,
            videoUrl: lSpec.videoUrl || null,
            interactiveQuiz: [],
            durationMinutes: 10,
            status: 'PUBLISHED',
            isRequired: true,
            orderIndex: lIdx + 1
          });
        }
      }

      // Evaluación del curso (nota mínima 80/100)
      const assess = await AcademyAssessment.create({
        courseId: course.id,
        title: `Evaluación: ${spec.title}`,
        description: 'Evaluación obligatoria de conocimientos preventivos (nota mínima 80/100).',
        passingScore: 80,
        maxAttempts: 3,
        status: 'PUBLISHED'
      });
      const q = await AcademyQuestion.create({
        assessmentId: assess.id,
        questionText: spec.quiz.q,
        questionType: 'SINGLE_CHOICE',
        points: 100,
        explanation: 'Aplica siempre verificación en canales oficiales y desconfía de solicitudes urgentes.',
        orderIndex: 1
      });
      await AcademyQuestionOption.bulkCreate([
        { questionId: q.id, optionText: spec.quiz.correct, isCorrect: true, orderIndex: 1 },
        { questionId: q.id, optionText: spec.quiz.wrong, isCorrect: false, orderIndex: 2 }
      ]);
    }

    if (!firstCourseId) firstCourseId = course.id;

    await AcademyProgramCourse.findOrCreate({
      where: { programId: program.id, courseId: course.id },
      defaults: { isRequired: true, orderIndex: cIdx + 1 }
    });
  }

  // Evaluación Final Integral del Programa (80/100, 60 min, 3 intentos)
  const existingFinal = await AcademyAssessment.findOne({
    where: { programId: program.id, isFinalExam: true }
  });
  if (!existingFinal && firstCourseId) {
    const finalExam = await AcademyAssessment.create({
      courseId: firstCourseId,
      programId: program.id,
      isFinalExam: true,
      randomizeQuestions: true,
      title: 'Evaluación Final Integral de Ciberseguridad',
      description: 'Evaluación integral que abarca los 7 cursos del programa (nota mínima 80/100, máximo 60 minutos, hasta 3 intentos).',
      passingScore: 80,
      maxAttempts: 3,
      timeLimitMinutes: 60,
      status: 'PUBLISHED'
    });

    const finalQuestions = [
      { q: '¿Qué principio resume mejor la prevención ante enlaces recibidos por SMS o WhatsApp?', ok: 'Verificar el dominio oficial antes de hacer clic y nunca ingresar credenciales desde enlaces desconocidos', bad: 'Abrir el enlace para revisar si el diseño se parece al del banco' },
      { q: 'En Costa Rica, ¿cómo se confirma de forma segura un pago por SINPE Móvil?', ok: 'Verificando el monto acreditado directamente en la aplicación oficial de tu entidad bancaria', bad: 'Aceptando la captura de pantalla que envía el comprador por WhatsApp' },
      { q: 'Si recibes una llamada urgente de un supuesto agente del OIJ pidiendo no colgar y transferir dinero, debes:', ok: 'Colgar inmediatamente y llamar al número oficial de la institución o del OIJ (800-8000-645)', bad: 'Mantener la llamada en secreto y realizar el depósito solicitado' },
      { q: '¿Qué protege la Ley N.° 8968 en Costa Rica?', ok: 'Los derechos de las personas frente al tratamiento de sus datos personales', bad: 'El acceso público irrestricto a contraseñas bancarias' },
      { q: 'Un resultado de "Riesgo bajo" en una herramienta automatizada significa:', ok: 'Una orientación preventiva favorable, pero no garantiza 100% de seguridad absoluta', bad: 'Que puedes compartir tus claves bancarias sin verificar nada más' }
    ];

    for (let i = 0; i < finalQuestions.length; i++) {
      const fq = finalQuestions[i];
      const createdQ = await AcademyQuestion.create({
        assessmentId: finalExam.id,
        questionText: fq.q,
        questionType: 'SINGLE_CHOICE',
        points: 20,
        explanation: 'Recuerda aplicar siempre verificación oficial y principios de ciberseguridad ciudadana.',
        orderIndex: i + 1
      });
      await AcademyQuestionOption.bulkCreate([
        { questionId: createdQ.id, optionText: fq.ok, isCorrect: true, orderIndex: 1 },
        { questionId: createdQ.id, optionText: fq.bad, isCorrect: false, orderIndex: 2 }
      ]);
    }
  }

  return program;
}

if (require.main === module) {
  require('dotenv').config();
  seedCybersecurityProgram()
    .then((p) => {
      console.log(`[Seed] Programa "${p.title}" (id=${p.id}) y sus 7 cursos verificados/creados en MySQL.`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Error:', err.message);
      process.exit(1);
    });
}

module.exports = { seedCybersecurityProgram, PROGRAM_SLUG };
