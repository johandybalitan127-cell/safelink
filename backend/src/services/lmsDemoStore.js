/**
 * SafeLink AI - Respaldo en memoria del LMS (Programas, 7 Cursos, Módulos, Lecciones, Evaluaciones y Diplomas)
 * Se activa ÚNICAMENTE cuando ALLOW_DEMO_MODE=true y MySQL no está disponible (ej. despliegue de 1 solo nodo en Railway).
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { store } = require('./demoStore');

const LMS_STATE_FILE = path.join(__dirname, '../../uploads/lms-state.json');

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
    // CURSO 1: Fundamentos de ciberseguridad
    {
      id: 1,
      moduleId: 1,
      title: 'Qué es la ciberseguridad cotidiana',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. ¿Qué protege la ciberseguridad en tu vida diaria?</h4>',
        '<p>La ciberseguridad tiene como objetivo principal <strong>proteger tus cuentas bancarias, dispositivos, mensajería y datos personales contra accesos no autorizados, robos y fraudes digitales</strong>.</p>',
        '<h4>2. ¿Por qué los estafadores crean sensación de urgencia?</h4>',
        '<p>Una de las tácticas más frecuentes en Costa Rica es generar miedo o prisa extrema (por ejemplo, avisos falsos de cierre de cuenta en minutos). Lo hacen <strong>para evitar que verifiques la información con calma</strong>.</p>',
        '<h4>3. Puntos clave para estudiar antes del quiz</h4>',
        '<ul>',
        '<li><strong>Wi-Fi públicas abiertas:</strong> evita ingresar a la banca en línea desde redes públicas sin cifrado, ya que terceros pueden interceptar el tráfico o redirigirte a portales falsos. Usa tus datos móviles o una red de confianza.</li>',
        '<li><strong>Premios inesperados:</strong> desconfía de correos o mensajes que anuncian premios sin haber participado; no abras enlaces ni envíes cédula o cuentas bancarias.</li>',
        '<li><strong>Contraseñas seguras:</strong> utiliza frases largas y únicas (mínimo 12 caracteres con letras, números y símbolos), distintas para cada servicio.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 2,
      moduleId: 2,
      title: 'Datos personales y Ley N.° 8968',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Protección legal en Costa Rica</h4>',
        '<p>En Costa Rica, la <strong>Ley N.° 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales</strong> resguarda tu privacidad y regula cómo las organizaciones pueden recopilar y usar tu información.</p>',
        '<h4>2. Resguardo de identidad digital</h4>',
        '<p>Nunca envíes fotografías de tu <strong>cédula de identidad, cuentas IBAN, tarjetas ni contraseñas</strong> a desconocidos por WhatsApp o redes sociales, aunque digan representar a un banco o institución. Esos datos se utilizan para suplantar tu identidad o abrir cuentas fraudulentas.</p>',
        '<h4>3. Puntos clave para estudiar antes del quiz</h4>',
        '<ul>',
        '<li>La <strong>Ley N.° 8968</strong> protege tus datos personales en Costa Rica.</li>',
        '<li>Evita hacer trámites bancarios en redes <strong>Wi-Fi públicas abiertas</strong>.</li>',
        '<li>Desconfía de <strong>premios o sorteos inesperados</strong> que soliciten datos personales o pagos previos.</li>',
        '<li>Crea <strong>contraseñas largas y únicas</strong> (no uses tu cédula ni nombres obvios).</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 3,
      moduleId: 3,
      title: 'Contraseñas seguras y verificación en dos pasos (2FA)',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Doble barrera para tus cuentas</h4>',
        '<p>La mejor práctica para proteger tu banca en línea, correo y WhatsApp es <strong>combinar contraseñas únicas y largas con la verificación en dos pasos (2FA)</strong>. Así, aunque alguien descubra tu clave, no podrá ingresar sin el segundo factor.</p>',
        '<h4>2. Códigos de 6 dígitos (OTP / SMS)</h4>',
        '<p><strong>Ningún banco, ministerio ni soporte técnico legítimo te pedirá dictar un código de 6 dígitos</strong> que llegó a tu celular por SMS o WhatsApp. Si alguien te lo solicita, corta la comunicación de inmediato: intentan secuestrar tu cuenta.</p>',
        '<h4>3. Puntos clave para estudiar antes del quiz</h4>',
        '<ul>',
        '<li>Activa <strong>2FA</strong> en WhatsApp, correo electrónico y aplicaciones bancarias.</li>',
        '<li><strong>Jamás compartas códigos OTP</strong> de 6 dígitos con terceros.</li>',
        '<li>Usa contraseñas distintas en cada cuenta, con letras, números y símbolos.</li>',
        '<li>No uses Wi-Fi públicas abiertas para transacciones bancarias y desconfía de premios inesperados.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    // CURSO 2: Detección de enlaces peligrosos
    {
      id: 4,
      moduleId: 4,
      title: 'Señales de advertencia de phishing',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. ¿Qué es el phishing?</h4>',
        '<p>El <strong>phishing</strong> es un engaño digital mediante el cual los atacantes <strong>suplantan a instituciones legítimas</strong> (bancos, Correos de Costa Rica, Hacienda, CCSS) para robar contraseñas, códigos bancarios o dinero.</p>',
        '<h4>2. Señales clásicas de advertencia</h4>',
        '<ul>',
        '<li><strong>Amenazas urgentes:</strong> mensajes que advierten bloqueo inmediato de tu cuenta e incluyen un enlace externo para "verificar" tus datos.</li>',
        '<li><strong>Dominio principal sospechoso:</strong> revisa siempre el dominio exacto justo antes de la primera barra <code>/</code> (por ejemplo, <code>bcr-premios-cr.info</code> NO es oficial).</li>',
        '<li><strong>Mito del candado HTTPS:</strong> el candado HTTPS solo cifra la conexión; <strong>muchos sitios de phishing también tienen candado HTTPS</strong>, por lo que no garantiza que la página sea legítima.</li>',
        '</ul>',
        '<p><strong>Regla de oro:</strong> nunca hagas clic en enlaces sospechosos; analízalos primero en <strong>LinkGuard</strong> y entra manualmente al sitio oficial de tu banco.</p>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 5,
      moduleId: 5,
      title: 'Dominios clonados y acortadores de enlaces',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Cómo leer una dirección web (URL)</h4>',
        '<p>Antes de ingresar credenciales, inspecciona siempre el <strong>dominio principal exacto antes de la primera barra "/"</strong>. En Costa Rica, las entidades oficiales utilizan dominios verificados como <code>.fi.cr</code> (bancos) o <code>.go.cr</code> (instituciones públicas).</p>',
        '<h4>2. Ejemplos de suplantación</h4>',
        '<ul>',
        '<li><strong>Sospechoso:</strong> <code>https://bncr-verificacion-urgente-cr.xyz/login</code> o <code>bcr-premios-cr.info</code> (dominios genéricos no oficiales).</li>',
        '<li><strong>Enlaces acortados (bit.ly, tinyurl):</strong> ten mucha precaución cuando provienen de desconocidos porque <strong>ocultan el destino real del sitio web</strong>.</li>',
        '<li><strong>Candado HTTPS:</strong> recuerda que sitios fraudulentos también pueden tener candado HTTPS; no es prueba de autenticidad.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 6,
      moduleId: 6,
      title: 'Cómo analizar un enlace en LinkGuard',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Análisis preventivo antes de hacer clic</h4>',
        '<p>Si recibes un enlace dudoso por SMS, correo o WhatsApp, <strong>cópialo sin abrirlo en tu navegador y pégalo en LinkGuard de SafeLink AI</strong> para evaluar señales de phishing, dominios clonados y reputación.</p>',
        '<h4>2. Interpretación responsable de resultados</h4>',
        '<ul>',
        '<li>Un resultado de <strong>"riesgo bajo" NO garantiza al 100 % que el sitio sea seguro</strong>: siempre debes verificar el origen y nunca entregar claves ni tokens sin confirmar en el canal oficial.</li>',
        '<li>Revisa el <strong>dominio principal antes de la primera barra "/"</strong> y no te confíes únicamente del candado HTTPS.</li>',
        '<li>Ante dominios como <code>bcr-premios-cr.info</code>, no hagas clic y consulta directamente en la página oficial de tu banco.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    // CURSO 3: Prevención de estafas con SINPE Móvil
    {
      id: 7,
      moduleId: 7,
      title: 'Uso seguro de SINPE Móvil',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Medidas preventivas esenciales</h4>',
        '<p>SINPE Móvil es una herramienta muy práctica en Costa Rica, pero debes protegerla configurando <strong>límites diarios prudentes</strong> y manteniendo activas las <strong>notificaciones bancarias</strong> de cada movimiento.</p>',
        '<h4>2. Recibir un SINPE Móvil nunca requiere enlaces</h4>',
        '<ul>',
        '<li><strong>Para recibir dinero por SINPE Móvil jamás debes abrir enlaces ni digitar usuario, contraseña o token bancario.</strong></li>',
        '<li>Si llega un SMS diciendo que tu SINPE Móvil fue bloqueado con un enlace, ignóralo y consulta directamente en la app o línea oficial de tu banco.</li>',
        '<li><strong>Devoluciones falsas:</strong> nunca devuelvas dinero de un supuesto "SINPE equivocado" sin verificar primero en tu app bancaria que el depósito real esté acreditado.</li>',
        '<li>Puedes usar <strong>VisionGuard OCR &amp; Vision</strong> para inspeccionar capturas sospechosas, confirmando siempre luego en tu app bancaria.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 8,
      moduleId: 8,
      title: 'Señales de un comprobante SINPE falso',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Una captura de pantalla NO confirma un pago</h4>',
        '<p><strong>Importante:</strong> Ninguna imagen o captura de pantalla puede confirmar por sí sola que una transferencia SINPE Móvil se realizó realmente. Existen aplicaciones que generan comprobantes falsos en segundos; <strong>solo tu aplicación bancaria oficial confirma el depósito</strong>.</p>',
        '<h4>2. Señales visuales de manipulación</h4>',
        '<ul>',
        '<li>Tipografías inconsistentes, mala alineación de montos o fechas, errores ortográficos y, sobre todo, <strong>ausencia del depósito reflejado en tu cuenta bancaria</strong>.</li>',
        '<li>Nunca abras enlaces en SMS que aseguren que tu SINPE fue bloqueado.</li>',
        '<li>Desconfía de solicitudes urgentes de devolución por supuestos "SINPE equivocados".</li>',
        '<li>Apóyate en <strong>VisionGuard OCR &amp; Vision</strong> para detectar señales de fraude visual, pero confirma siempre el saldo real en tu banco.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 9,
      moduleId: 9,
      title: 'Confirmación bancaria antes de entregar productos',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Protocolo para comercios y ventas personales</h4>',
        '<p>Si vendes un artículo y el comprador te envía un comprobante SINPE pidiendo entregar de inmediato a un mensajero o Uber Flash, <strong>verifica primero el saldo acreditado directamente en tu app bancaria oficial antes de entregar el producto</strong>.</p>',
        '<h4>2. Estafa de la "transferencia de más por error"</h4>',
        '<ul>',
        '<li>Si alguien afirma que te transfirió de más por error y exige que devuelvas la diferencia ya, <strong>revisa tus movimientos reales en el banco y no devuelvas nada si el dinero no está acreditado</strong>.</li>',
        '<li>Ignora cualquier SMS con enlace sobre bloqueos de SINPE Móvil.</li>',
        '<li>Utiliza <strong>VisionGuard OCR &amp; Vision</strong> como apoyo para revisar comprobantes sospechosos, complementado siempre con tu app bancaria.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    // CURSO 4: Mensajes fraudulentos e ingeniería social
    {
      id: 10,
      moduleId: 10,
      title: 'Manipulación emocional y falsas urgencias',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. ¿Qué es la ingeniería social?</h4>',
        '<p>La <strong>ingeniería social</strong> es la manipulación psicológica que utilizan los estafadores (apelando al miedo, la urgencia extrema o promesas irreales de dinero fácil) para que la víctima entregue datos o realice pagos voluntariamente.</p>',
        '<h4>2. Modalidades frecuentes en Costa Rica</h4>',
        '<ul>',
        '<li><strong>Falso funcionario:</strong> supuestos empleados de Hacienda, bancos, CCSS o municipalidad exigiendo actualizar datos o trámites de Firma Digital en llamada.</li>',
        '<li><strong>Llamada tripartita / falso contador municipal:</strong> modalidad clásica de estafa carcelaria; <strong>cuelga de inmediato</strong>.</li>',
        '<li><strong>Presión para no colgar:</strong> los estafadores te piden no colgar mientras haces gestiones para mantenerte bajo presión e impedir que consultes con un familiar o con tu banco real.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 11,
      moduleId: 11,
      title: 'Video educativo: Estafas por WhatsApp, SMS y correo',
      contentType: 'VIDEO',
      contentHtml: [
        '<h4>1. Engaños frecuentes en mensajería</h4>',
        '<p>Observa el video educativo y repasa las señales clave de estafas por SMS, WhatsApp y llamadas en Costa Rica:</p>',
        '<ul>',
        '<li><strong>SMS de paquete retenido (Correos):</strong> nunca abras el enlace ni ingreses datos de tarjeta; verifica únicamente en el sitio o línea oficial.</li>',
        '<li><strong>Familiar desde "número nuevo" pidiendo SINPE urgente:</strong> llama directamente al número habitual de tu familiar para confirmar antes de transferir.</li>',
        '<li><strong>Llamada tripartita con falso contador municipal:</strong> es una modalidad clásica de estafa; cuelga de inmediato.</li>',
        '<li><strong>Presión para no colgar y manipulación emocional:</strong> desconfía siempre del miedo, la urgencia extrema o promesas irreales.</li>',
        '</ul>'
      ].join(''),
      videoUrl: '/videos/estafas-digitales.mp4',
      durationMinutes: 8,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 12,
      moduleId: 12,
      title: 'Análisis de mensajes con ScamGuard',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Cómo usar ScamGuard de SafeLink AI</h4>',
        '<p><strong>ScamGuard</strong> analiza el texto de mensajes sospechosos recibidos por WhatsApp, SMS o redes sociales para detectar patrones de estafa, suplantación e ingeniería social.</p>',
        '<h4>2. Buenas prácticas al analizar y reportar</h4>',
        '<ul>',
        '<li><strong>Nunca compartas tus claves, pines ni códigos personales</strong> al reportar o analizar un mensaje; pega únicamente el texto sospechoso recibido.</li>',
        '<li>Cuelga de inmediato ante llamadas tripartitas de supuestos contadores municipales o funcionarios que te impiden colgar.</li>',
        '<li>Reconoce detonantes emocionales como miedo, urgencia extrema o promesas irreales de dinero fácil.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    // CURSO 5: Seguridad en redes sociales
    {
      id: 13,
      moduleId: 13,
      title: 'Privacidad en redes sociales',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Qué evitar publicar de forma abierta</h4>',
        '<p>Configura tus perfiles en modo privado y evita exponer <strong>documentos de identidad, ubicación en tiempo real, boletos con QR o datos familiares sensibles</strong>.</p>',
        '<h4>2. Blindaje de tus cuentas sociales</h4>',
        '<ul>',
        '<li>Activa la <strong>autenticación en dos pasos (2FA)</strong> y revisa periódicamente las <strong>sesiones activas</strong> para detectar y cerrar accesos desconocidos a tiempo.</li>',
        '<li><strong>Compras en Marketplace:</strong> desconfía de precios irrealmente bajos y presión para pagar adelantos por SINPE sin garantías.</li>',
        '<li><strong>Etiquetas en videos sospechosos ("¿Eres tú el de este video?"):</strong> no abras el enlace, reporta la publicación y avisa a tu contacto que su cuenta puede estar comprometida.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 14,
      moduleId: 14,
      title: 'Perfiles clonados y suplantación',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Señales de un perfil clonado</h4>',
        '<p>Los perfiles falsos suelen ser <strong>cuentas recién creadas, con pocas publicaciones y solicitudes urgentes de dinero o enlaces sospechosos</strong>. Confirma siempre por llamada directa al número real de tu conocido.</p>',
        '<h4>2. Falsas ofertas laborales y compras en línea</h4>',
        '<ul>',
        '<li><strong>Ofertas laborales que piden depósito previo:</strong> ningún empleo legítimo cobra adelantos; desconfía, no deposites dinero y analiza la oferta con <strong>OfferGuard</strong>.</li>',
        '<li><strong>Marketplace:</strong> evita adelantos SINPE ante precios sospechosamente bajos.</li>',
        '<li>No abras enlaces de etiquetas tipo "¿Eres tú el de este video?" y revisa tus sesiones activas periódicamente.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 15,
      moduleId: 15,
      title: 'Navegación segura en dispositivos',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Actualizaciones de seguridad</h4>',
        '<p>Mantener actualizados tu teléfono y navegador es vital porque <strong>las actualizaciones corrigen fallos de seguridad que pueden explotar sitios maliciosos</strong>.</p>',
        '<h4>2. Riesgo de archivos APK desconocidos</h4>',
        '<ul>',
        '<li>Nunca instales aplicaciones (<strong>archivos APK</strong>) enviadas por WhatsApp desde desconocidos: <strong>pueden instalar malware capaz de robar códigos bancarios y controlar tu equipo</strong>.</li>',
        '<li>En Marketplace, desconfía de precios irrealmente bajos con presión para adelantos SINPE.</li>',
        '<li>Evita enlaces en etiquetas sospechosas de video y revisa con frecuencia las sesiones activas de tus redes.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    // CURSO 6: Inteligencia artificial y amenazas digitales
    {
      id: 16,
      moduleId: 16,
      title: 'IA preventiva: beneficios y límites',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Rol de la inteligencia artificial en SafeLink AI</h4>',
        '<p>La IA preventiva ayuda a <strong>detectar patrones de riesgo rápidamente para apoyar decisiones más seguras</strong> frente a enlaces, mensajes, comprobantes y llamadas.</p>',
        '<h4>2. Limitaciones y uso responsable</h4>',
        '<ul>',
        '<li>La IA es un <strong>apoyo preventivo y NO sustituye la confirmación en canales bancarios oficiales</strong>.</li>',
        '<li><strong>Nunca compartas contraseñas, códigos bancarios, pines ni documentos privados sensibles</strong> en herramientas de IA públicas no verificadas.</li>',
        '<li><strong>Audios clonados (deepfakes):</strong> si un audio sospechoso pide dinero urgente, no transfieras y llama al número habitual de tu familiar para verificar.</li>',
        '<li>Recuerda que <strong>MailGuard AI</strong> es el agente especializado en analizar correos electrónicos sospechosos y remitentes falsificados.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 17,
      moduleId: 17,
      title: 'Deepfakes y audios manipulados',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Defensa familiar contra clonación de voz</h4>',
        '<p>Con herramientas de IA, los estafadores pueden imitar voces conocidas. Para proteger a tu familia, <strong>acuerden una palabra clave familiar y devuelvan siempre la llamada al número real</strong> antes de enviar dinero.</p>',
        '<h4>2. Límites de las transcripciones</h4>',
        '<ul>',
        '<li>Una transcripción automática <strong>ayuda a detectar patrones de fraude, pero NO certifica la identidad real</strong> de quien habla.</li>',
        '<li>Ante un audio extraño por WhatsApp pidiendo dinero urgente, no transfieras y llama directamente al número habitual del familiar.</li>',
        '<li>No subas contraseñas, códigos bancarios ni documentos privados a herramientas públicas de IA, y utiliza <strong>MailGuard AI</strong> para revisar correos sospechosos.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 18,
      moduleId: 18,
      title: 'Ecosistema de agentes SafeLink AI',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Qué agente usar según la amenaza</h4>',
        '<ul>',
        '<li><strong>CallGuard AI:</strong> especializado en analizar llamadas sospechosas y guiones de estafa telefónica (llamada carcelaria, falso OIJ/Hacienda, llamada tripartita).</li>',
        '<li><strong>VisionGuard OCR &amp; Vision:</strong> especializado en revisar capturas de comprobantes SINPE Móvil y detectar inconsistencias visuales.</li>',
        '<li><strong>MailGuard AI:</strong> analiza correos electrónicos sospechosos y remitentes falsificados.</li>',
        '<li><strong>LinkGuard AI y ScamGuard AI:</strong> evalúan enlaces peligrosos y mensajes de ingeniería social.</li>',
        '</ul>',
        '<h4>2. Reglas de oro con IA</h4>',
        '<p>Ante audios sospechosos pidiendo dinero urgente, llama siempre al número habitual del familiar, y nunca ingreses contraseñas ni códigos bancarios en herramientas públicas de IA.</p>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    // CURSO 7: Respuesta ante incidentes digitales
    {
      id: 19,
      moduleId: 19,
      title: 'Señales de compromiso de cuenta',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Cómo detectar una cuenta comprometida</h4>',
        '<p>Son señales claras de compromiso recibir <strong>alertas de inicio de sesión desde dispositivos desconocidos</strong> o notar mensajes y movimientos que tú no realizaste.</p>',
        '<h4>2. Primeros pasos de reacción inmediata</h4>',
        '<ul>',
        '<li>Si ingresaste tu clave bancaria en una página falsa, <strong>contacta de inmediato a tu banco por su línea oficial y cambia tus claves desde otro equipo seguro</strong>.</li>',
        '<li>Si expusiste datos de tu tarjeta, <strong>bloquéala de inmediato</strong> en tu app bancaria o línea oficial y monitorea tus movimientos.</li>',
        '<li><strong>Conserva todas las evidencias:</strong> capturas de pantalla, números telefónicos, enlaces, comprobantes y fechas exactas para el banco y el OIJ.</li>',
        '<li>Al recuperar un correo comprometido, <strong>revisa correos de recuperación alternos y reglas de reenvío ocultas</strong> que el atacante pudo haber dejado.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 20,
      moduleId: 20,
      title: 'Protocolo ante una estafa en Costa Rica',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Línea confidencial del OIJ en Costa Rica</h4>',
        '<p>Ante un intento de estafa o delito informático en Costa Rica, puedes orientarte y reportar información en la línea confidencial del <strong>OIJ: 800-8000-645</strong> y presentar la denuncia formal correspondiente.</p>',
        '<h4>2. Pasos del protocolo de respuesta</h4>',
        '<ul>',
        '<li><strong>Bloqueo inmediato:</strong> si diste datos de tu tarjeta en una página falsa, bloquéala de inmediato en tu banco oficial y revisa movimientos.</li>',
        '<li><strong>Conservación de evidencias:</strong> guarda capturas de pantalla, números telefónicos, enlaces exactos, comprobantes y fechas; son clave para el reclamo bancario y la denuncia ante el OIJ.</li>',
        '<li><strong>Revisión posterior de seguridad:</strong> al recuperar tu correo, verifica que el atacante no haya dejado correos alternos ni reenvíos ocultos.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    },
    {
      id: 21,
      moduleId: 21,
      title: 'Recuperación y cierre de sesiones',
      contentType: 'TEXT',
      contentHtml: [
        '<h4>1. Cómo asegurar tu cuenta tras cambiar la contraseña</h4>',
        '<p>Cambiar una contraseña comprometida no basta por sí solo: debes <strong>cerrar todas las sesiones abiertas en otros dispositivos y activar la verificación en dos pasos (2FA)</strong> para expulsar cualquier acceso activo.</p>',
        '<h4>2. Prevención continua y hábitos seguros</h4>',
        '<ul>',
        '<li><strong>Bloquea tarjetas comprometidas de inmediato</strong> desde el canal oficial de tu banco.</li>',
        '<li><strong>Guarda todas las evidencias</strong> (capturas, teléfonos, enlaces, comprobantes y fechas) para denuncias ante el OIJ.</li>',
        '<li><strong>Revisa filtros y correos de recuperación</strong> para asegurarte de que no existan reenvíos ocultos.</li>',
        '<li>Fomenta en familia el hábito de <strong>verificar siempre antes de hacer clic o transferir dinero</strong>.</li>',
        '</ul>'
      ].join(''),
      durationMinutes: 10,
      orderIndex: 1,
      status: 'PUBLISHED',
      isRequired: true
    }
  ],
  assessments: [
    {
      id: 1,
      courseId: 1,
      moduleId: null,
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
    },
    ...[
      // Curso 1: Fundamentos de ciberseguridad
      {
        m: 1, c: 1, title: 'Quiz Módulo 1: Introducción a la ciberseguridad',
        qs: [
          { t: '¿Cuál es el objetivo principal de la ciberseguridad en la vida cotidiana?', e: 'Protege tus cuentas, dispositivos y datos personales frente a robos y fraudes digitales.', opts: ['Proteger cuentas, dispositivos y datos personales contra accesos no autorizados', 'Acelerar la velocidad del Wi-Fi doméstico', 'Evitar actualizar el sistema operativo'] },
          { t: '¿Por qué los ciberdelincuentes suelen crear sensación de urgencia?', e: 'La urgencia busca que actúes por impulso sin verificar la autenticidad del mensaje.', opts: ['Para evitar que verifiques la información con calma', 'Porque las entidades bancarias cierran cuentas en 5 minutos por SMS', 'Para mejorar la atención al cliente'] }
        ]
      },
      {
        m: 2, c: 1, title: 'Quiz Módulo 2: Protección de información personal',
        qs: [
          { t: '¿Qué ley costarricense protege a las personas frente al tratamiento de sus datos personales?', e: 'La Ley N.° 8968 regula la protección de la persona frente al tratamiento de sus datos personales en Costa Rica.', opts: ['Ley N.° 8968 de Protección de Datos Personales', 'Ley de Tránsito', 'Código de Comercio únicamente'] },
          { t: '¿Es seguro enviar foto de tu cédula y número de cuenta IBAN a un desconocido por WhatsApp?', e: 'Nunca debes compartir documentos de identidad ni datos bancarios con contactos no verificados.', opts: ['No, esos datos pueden usarse para suplantar tu identidad o estafarte', 'Sí, siempre que digan ser de un banco', 'Sí, si la foto se envía en modo temporal'] }
        ]
      },
      {
        m: 3, c: 1, title: 'Quiz Módulo 3: Seguridad de cuentas',
        qs: [
          { t: '¿Cuál es la mejor práctica para proteger tus cuentas bancarias y de WhatsApp?', e: 'Usar contraseñas únicas y largas junto con autenticación de dos factores (2FA) bloquea la mayoría de intrusiones.', opts: ['Activar verificación en dos pasos (2FA) y usar contraseñas únicas', 'Usar la misma fecha de nacimiento en todas las apps', 'Anotar la clave en el estado de WhatsApp'] },
          { t: 'Si un supuesto funcionario te pide dictarle el código de 6 dígitos que llegó a tu celular, ¿qué haces?', e: 'Ninguna entidad legítima te pedirá un código de verificación por llamada o chat.', opts: ['Cortar la comunicación y jamás compartir el código', 'Dictárselo rápido para evitar bloqueos', 'Reenviarlo por correo'] }
        ]
      },
      // Curso 2: Detección de enlaces peligrosos
      {
        m: 4, c: 2, title: 'Quiz Módulo 1: Introducción al phishing',
        qs: [
          { t: '¿Qué es el phishing?', e: 'El phishing es un engaño que suplanta a entidades confiables para robar contraseñas, códigos o dinero.', opts: ['Un engaño que suplanta instituciones legítimas para robar datos o dinero', 'Una actualización oficial del navegador', 'Un antivirus gratuito'] },
          { t: '¿Cuál es una señal típica de un correo o SMS de phishing?', e: 'Amenazas urgentes con enlaces externos para "desbloquear" tu cuenta son señales clásicas de phishing.', opts: ['Amenaza de bloqueo inmediato con un enlace para "verificar tu cuenta"', 'Un recordatorio general sin enlaces ni solicitud de claves', 'Un aviso dentro de tu app bancaria oficial'] }
        ]
      },
      {
        m: 5, c: 2, title: 'Quiz Módulo 2: Identificación de enlaces sospechosos',
        qs: [
          { t: '¿Cuál de estos dominios corresponde a una dirección sospechosa de suplantación bancaria?', e: 'Los dominios oficiales de bancos en Costa Rica no usan subdominios improvisados en dominios genéricos ni guiones extraños.', opts: ['https://bncr-verificacion-urgente-cr.xyz/login', 'https://www.bncr.fi.cr', 'https://www.hacienda.go.cr'] },
          { t: '¿Por qué debes tener precaución con enlaces acortados (bit.ly, tinyurl) de desconocidos?', e: 'Los acortadores ocultan el dominio real al que serás redirigido.', opts: ['Porque ocultan el destino real del sitio web', 'Porque no funcionan en teléfonos celulares', 'Porque siempre son seguros'] }
        ]
      },
      {
        m: 6, c: 2, title: 'Quiz Módulo 3: Análisis preventivo con LinkGuard',
        qs: [
          { t: '¿Qué debes hacer antes de abrir un enlace sospechoso recibido por SMS o WhatsApp?', e: 'Puedes copiar el enlace sin abrirlo y analizarlo primero en LinkGuard de SafeLink AI.', opts: ['Copiar el enlace sin abrirlo y analizarlo en LinkGuard', 'Hacer clic para ver si pide contraseña', 'Reenviarlo a todos tus contactos para preguntar'] },
          { t: 'Si un enlace obtiene resultado de "riesgo bajo", ¿garantiza al 100 % que es seguro?', e: 'Ninguna herramienta garantiza seguridad absoluta; siempre verifica el dominio oficial y nunca ingreses claves en sitios dudosos.', opts: ['No, siempre debes verificar el origen y nunca entregar claves sin confirmar', 'Sí, puedes ingresar tu pin y token sin revisar nada', 'Sí, significa que el banco lo aprobó'] }
        ]
      },
      // Curso 3: Prevención de estafas con SINPE Móvil
      {
        m: 7, c: 3, title: 'Quiz Módulo 1: Introducción a SINPE Móvil',
        qs: [
          { t: '¿Qué medida preventiva reduce el impacto de un fraude con SINPE Móvil?', e: 'Configurar un límite diario acorde a tu uso y activar notificaciones bancarias te alerta de inmediato.', opts: ['Configurar límites diarios prudentes y activar alertas bancarias', 'Desactivar las notificaciones del banco', 'Compartir tu pin de cajero con familiares'] },
          { t: '¿Necesitas ingresar a un enlace externo para recibir un SINPE Móvil?', e: 'Para recibir un SINPE Móvil jamás debes abrir enlaces ni ingresar tu usuario y contraseña bancaria.', opts: ['No, recibir un SINPE Móvil nunca requiere abrir enlaces ni digitar claves', 'Sí, siempre llega un link para "aceptar" el dinero', 'Solo si el monto supera ₡50 000'] }
        ]
      },
      {
        m: 8, c: 3, title: 'Quiz Módulo 2: Comprobantes falsos de SINPE Móvil',
        qs: [
          { t: '¿Puede una imagen o captura de pantalla confirmar por sí sola que te hicieron un SINPE Móvil?', e: 'Las capturas se pueden editar o generar con apps falsas; solo tu app bancaria oficial confirma el depósito.', opts: ['No, las capturas pueden ser editadas; debes revisar tu app bancaria', 'Sí, si tiene el logo del banco y un número de referencia', 'Sí, si la persona insiste en que ya salió'] },
          { t: '¿Qué señal visual suele delatar un comprobante SINPE Móvil manipulado?', e: 'Tipografías distintas, alineación irregular, fechas incoherentes o falta de reflejo en tu cuenta son alertas clave.', opts: ['Tipografías inconsistentes, mala alineación y ausencia del depósito en tu cuenta', 'Que el monto esté en colones', 'Que el comprobante sea de día hábil'] }
        ]
      },
      {
        m: 9, c: 3, title: 'Quiz Módulo 3: Verificación de transferencias',
        qs: [
          { t: 'Vendes un artículo y el comprador envía un comprobante SINPE pidiendo entregar ya al mensajero. ¿Qué haces?', e: 'Nunca entregues un producto hasta confirmar el dinero acreditado directamente en tu banca en línea.', opts: ['Verificar primero el saldo acreditado en mi app bancaria antes de entregar', 'Entregar el producto de inmediato para no hacer esperar al mensajero', 'Pedirle otra captura de pantalla'] },
          { t: 'Si alguien dice que te transfirió "de más por error" y pide que le devuelvas la diferencia ya, ¿qué debes hacer?', e: 'Es una estafa frecuente: verifica en tu banco real que el dinero realmente exista antes de mover fondos.', opts: ['Revisar mis movimientos reales en el banco y no devolver nada si no está acreditado', 'Devolver la diferencia inmediatamente por SINPE', 'Enviar mi clave temporal para que lo reverse'] }
        ]
      },
      // Curso 4: Mensajes fraudulentos e ingeniería social
      {
        m: 10, c: 4, title: 'Quiz Módulo 1: Ingeniería social',
        qs: [
          { t: '¿En qué consiste la ingeniería social?', e: 'Manipula emociones como miedo, urgencia o confianza para que la víctima entregue datos o realice pagos.', opts: ['Manipulación psicológica para que entregues información o dinero voluntariamente', 'Un fallo físico del cable de internet', 'Una configuración de Bluetooth'] },
          { t: '¿Cuál es un ejemplo clásico de ingeniería social en Costa Rica?', e: 'El "falso funcionario" (banco, Hacienda, CCSS o municipalidad) que exige trámites urgentes por llamada.', opts: ['Un supuesto funcionario de Hacienda o banco que exige actualizar datos en llamada', 'Un amigo que te saluda en persona', 'Una factura emitida en el supermercado'] }
        ]
      },
      {
        m: 11, c: 4, title: 'Quiz Módulo 2: Estafas por WhatsApp, SMS y correo',
        qs: [
          { t: 'Recibes un SMS diciendo que tu paquete de Correos está retenido y debes pagar en un enlace. ¿Qué haces?', e: 'Los enlaces en SMS de paquetes retenidos son una modalidad muy común de robo de tarjetas.', opts: ['No abrir el enlace y verificar únicamente en el sitio oficial o línea oficial', 'Ingresar los datos de mi tarjeta para liberar el paquete', 'Responder el SMS con mi dirección y cédula'] },
          { t: 'Un supuesto familiar te escribe desde un "número nuevo" pidiendo un SINPE urgente. ¿Qué es lo correcto?', e: 'Siempre llama al número habitual del familiar o verifica por otro canal antes de transferir.', opts: ['Llamar directamente al número habitual del familiar para confirmar', 'Transferir de inmediato por ser una emergencia', 'Pedirle una foto de perfil'] }
        ]
      },
      {
        m: 12, c: 4, title: 'Quiz Módulo 3: Detección con ScamGuard',
        qs: [
          { t: '¿Cómo te ayuda ScamGuard de SafeLink AI ante un mensaje sospechoso?', e: 'ScamGuard analiza el texto para detectar urgencia artificial, suplantación y patrones de estafa en Costa Rica.', opts: ['Analiza el texto para detectar patrones de estafa e ingeniería social', 'Responde automáticamente al estafador desde tu WhatsApp', 'Bloquea tu línea telefónica'] },
          { t: '¿Debes enviar información sensible (claves o pines) al reportar un mensaje sospechoso?', e: 'Nunca incluyas contraseñas, pines ni códigos privados; solo el mensaje sospechoso recibido.', opts: ['No, nunca compartas tus claves ni códigos personales', 'Sí, para que el análisis sea más rápido', 'Solo el número de PIN de la tarjeta'] }
        ]
      },
      // Curso 5: Seguridad en redes sociales
      {
        m: 13, c: 5, title: 'Quiz Módulo 1: Protección de perfiles',
        qs: [
          { t: '¿Qué información conviene evitar publicar de forma abierta en redes sociales?', e: 'Evita exponer ubicación en tiempo real, fotos de cédula, placas, boletos con QR o rutinas diarias.', opts: ['Documentos de identidad, ubicación en tiempo real y datos familiares sensibles', 'Artículos de prevención de estafas', 'Consejos generales de estudio'] },
          { t: '¿Qué configuración ayuda a proteger tu cuenta de Instagram o Facebook contra robos?', e: 'La autenticación en dos pasos (2FA) con app autenticadora protege tu perfil aunque filtren tu contraseña.', opts: ['Activar autenticación en dos pasos (2FA) y revisar inicios de sesión', 'Poner el perfil público con contraseña corta', 'Aceptar cualquier solicitud de amistad'] }
        ]
      },
      {
        m: 14, c: 5, title: 'Quiz Módulo 2: Suplantación de identidad',
        qs: [
          { t: '¿Cómo identificar un perfil clonado que suplanta a un conocido o comercio?', e: 'Suelen ser cuentas recién creadas, con pocas publicaciones, errores de escritura y solicitudes urgentes de dinero.', opts: ['Cuenta recién creada, pocas publicaciones y solicitud urgente de pagos o enlaces', 'Historial antiguo y confirmación por teléfono oficial', 'Publicaciones coherentes sin pedir dinero'] },
          { t: '¿Qué debes hacer si detectas una oferta laboral en redes que exige un depósito previo?', e: 'Ningún empleo legítimo cobra depósitos previos para "activar pagos" o "reservar plaza".', opts: ['Desconfiar, no depositar dinero y analizar la oferta con OfferGuard', 'Depositar un monto pequeño para probar', 'Enviar foto de la tarjeta bancaria'] }
        ]
      },
      {
        m: 15, c: 5, title: 'Quiz Módulo 3: Navegación segura',
        qs: [
          { t: '¿Por qué es importante mantener actualizados el celular y el navegador?', e: 'Las actualizaciones corrigen vulnerabilidades de seguridad que explotan los atacantes.', opts: ['Porque corrigen fallos de seguridad que pueden explotar sitios maliciosos', 'Solo para cambiar el fondo de pantalla', 'No es necesario actualizar nunca'] },
          { t: '¿Qué riesgo implica instalar aplicaciones (APK) enviadas por WhatsApp desde desconocidos?', e: 'Pueden contener malware diseñado para leer SMS, robar códigos bancarios o controlar el dispositivo.', opts: ['Pueden instalar malware capaz de robar códigos bancarios y controlar el equipo', 'Mejoran la batería del teléfono', 'Es obligatorio para usar SINPE Móvil'] }
        ]
      },
      // Curso 6: Inteligencia artificial y amenazas digitales
      {
        m: 16, c: 6, title: 'Quiz Módulo 1: IA aplicada a la seguridad',
        qs: [
          { t: '¿Cuál es el rol de la inteligencia artificial en plataformas preventivas como SafeLink AI?', e: 'La IA detecta señales de riesgo rápidamente para orientar tu decisión, complementando la verificación oficial.', opts: ['Detectar patrones de riesgo rápidamente para apoyar decisiones más seguras', 'Reemplazar completamente la verificación con el banco', 'Adivinar contraseñas ajenas'] },
          { t: '¿Qué limitación importante debes recordar sobre cualquier análisis con IA?', e: 'La IA evalúa indicadores, pero no puede confirmar movimientos bancarios reales ni sustituir canales oficiales.', opts: ['Es un apoyo preventivo y no sustituye la confirmación en canales bancarios oficiales', 'Es infalible en el 100 % de los casos', 'Puede acceder directamente a las cuentas bancarias'] }
        ]
      },
      {
        m: 17, c: 6, title: 'Quiz Módulo 2: Deepfakes y audios manipulados',
        qs: [
          { t: '¿Cómo puedes proteger a tu familia contra estafas con clonación de voz (deepfake)?', e: 'Acordar una palabra clave familiar y devolver la llamada al número habitual desarma las estafas de voz clonada.', opts: ['Acordar una palabra clave familiar y devolver la llamada al número real', 'Transferir dinero apenas escuches una voz parecida', 'Publicar más audios largos en perfiles públicos'] },
          { t: '¿Puede una transcripción automática por sí sola confirmar la identidad real de quien llama?', e: 'No; una transcripción solo convierte voz a texto y ayuda a detectar guiones de estafa, no certifica identidad.', opts: ['No, ayuda a detectar patrones de fraude pero no certifica identidad', 'Sí, garantiza legalmente quién habla', 'Sí, si la llamada dura más de 1 minuto'] }
        ]
      },
      {
        m: 18, c: 6, title: 'Quiz Módulo 3: Herramientas de SafeLink AI',
        qs: [
          { t: '¿Qué agente de SafeLink AI está especializado en revisar llamadas sospechosas o guiones de estafa telefónica?', e: 'CallGuard AI detecta llamadas carcelarias, falso OIJ/Hacienda, llamadas tripartitas y secuestro virtual.', opts: ['CallGuard AI', 'OfferGuard AI', 'MailGuard AI'] },
          { t: '¿Qué agente debes usar para revisar una captura de comprobante SINPE Móvil?', e: 'VisionGuard OCR & Vision analiza texto e inconsistencias visuales en comprobantes SINPE Móvil.', opts: ['VisionGuard OCR & Vision', 'CallGuard AI', 'SafeCoach únicamente'] }
        ]
      },
      // Curso 7: Respuesta ante incidentes digitales
      {
        m: 19, c: 7, title: 'Quiz Módulo 1: Identificación de incidentes',
        qs: [
          { t: '¿Cuál es una señal clara de que tu cuenta podría estar comprometida?', e: 'Alertas de inicio de sesión desde dispositivos desconocidos o movimientos no reconocidos exigen acción inmediata.', opts: ['Alertas de inicio de sesión desconocidos o mensajes enviados que tú no escribiste', 'Recibir un boletín al que te suscribiste', 'Que el teléfono pida actualizar'] },
          { t: 'Si sospechas que ingresaste tu clave bancaria en una página falsa, ¿qué debes hacer primero?', e: 'Cambia tus contraseñas desde un dispositivo seguro y contacta inmediatamente a tu banco por su línea oficial.', opts: ['Contactar de inmediato a tu banco oficial y cambiar tus claves desde otro equipo', 'Esperar una semana a ver si pasa algo', 'Volver a ingresar la clave en la misma página'] }
        ]
      },
      {
        m: 20, c: 7, title: 'Quiz Módulo 2: Qué hacer ante una estafa en Costa Rica',
        qs: [
          { t: '¿Cuál es la línea confidencial del OIJ en Costa Rica para reportar información y orientarse ante delitos?', e: 'La línea confidencial del OIJ es 800-8000-645 y debes presentar denuncia formal conservando evidencias.', opts: ['800-8000-645 (OIJ Costa Rica)', '1100', '9999'] },
          { t: '¿Por qué es importante conservar capturas, números telefónicos y enlaces después de sufrir un intento de estafa?', e: 'Las evidencias respaldan el reclamo ante el banco y la denuncia formal ante el OIJ.', opts: ['Porque sirven como evidencia para el banco y la denuncia formal ante el OIJ', 'No sirven de nada, es mejor borrar todo', 'Para publicarlos con datos personales de terceros'] }
        ]
      },
      {
        m: 21, c: 7, title: 'Quiz Módulo 3: Recuperación y prevención',
        qs: [
          { t: 'Después de cambiar tu contraseña comprometida, ¿qué paso adicional debes realizar?', e: 'Cerrar todas las sesiones activas en otros dispositivos y activar 2FA impide que el atacante mantenga acceso.', opts: ['Cerrar todas las sesiones abiertas en otros dispositivos y activar 2FA', 'Usar la misma clave anterior con un punto al final', 'Desinstalar el antivirus'] },
          { t: '¿Qué hábito mantiene protegida a tu familia a largo plazo?', e: 'Conversar sobre modalidades de estafa y verificar siempre antes de hacer clic o transferir dinero.', opts: ['Verificar siempre antes de hacer clic o transferir y compartir prevención en familia', 'Confiar en todos los mensajes reenviados', 'Nunca revisar los estados de cuenta'] }
        ]
      }
    ].map((item) => {
      const extraByCourse = {
        1: [
          { t: '¿Por qué es riesgoso conectarse a redes Wi-Fi públicas abiertas para entrar a la banca en línea?', e: 'Las redes públicas sin cifrado pueden ser interceptadas por atacantes; usa datos móviles o una red segura para trámites bancarios.', opts: ['Porque terceros pueden interceptar el tráfico o redirigirte a portales falsos', 'Porque el banco cobra una comisión adicional por Wi-Fi', 'Porque la batería se descarga más rápido'] },
          { t: '¿Qué debes revisar si recibes un correo inesperado diciendo que ganaste un premio sin haber participado?', e: 'Los premios inesperados que piden datos o pagos previos son un gancho clásico de fraude.', opts: ['Desconfiar, no abrir enlaces y eliminar o analizar el mensaje en SafeLink', 'Enviar tu número de cuenta y cédula para reclamarlo', 'Reenviar el correo a cinco contactos'] },
          { t: '¿Cuál es una buena práctica para crear una contraseña realmente segura?', e: 'Combina al menos 12 caracteres con mayúsculas, minúsculas, números y símbolos, y evita repetirla entre sitios.', opts: ['Usar una frase larga y única con letras, números y símbolos diferente en cada servicio', 'Usar "12345678" o tu número de cédula', 'Usar el nombre de tu mascota en todas tus cuentas'] }
        ],
        2: [
          { t: '¿Qué elemento de una URL debes mirar con más atención antes de iniciar sesión?', e: 'El dominio principal justo antes de la primera barra "/" indica realmente quién opera el sitio.', opts: ['El dominio principal exacto antes de la primera barra "/"', 'El color del botón de inicio de sesión', 'Que el mensaje diga "Oficial" en el texto'] },
          { t: '¿Que una página tenga el candado HTTPS garantiza automáticamente que no es una estafa?', e: 'El candado HTTPS solo cifra la conexión, pero muchos sitios de phishing también usan certificados gratuitos.', opts: ['No, sitios fraudulentos también pueden tener candado HTTPS', 'Sí, el candado certifica que pertenece al banco', 'Sí, bloquea cualquier robo de contraseñas'] },
          { t: 'Recibes un enlace por WhatsApp con el dominio "bcr-premios-cr.info". ¿Cuál es la acción más segura?', e: 'Nunca ingreses a dominios no oficiales; verifica siempre entrando manualmente al sitio oficial del banco.', opts: ['No hacer clic, analizarlo en LinkGuard y verificar solo en el sitio oficial del banco', 'Abrir el enlace en modo incógnito y poner tu clave', 'Compartirlo en un grupo familiar para preguntar'] }
        ],
        3: [
          { t: '¿Qué debes hacer si te llega un supuesto SMS bancario diciendo que tu SINPE Móvil fue bloqueado y trae un enlace?', e: 'Los bancos en Costa Rica no desbloquean SINPE Móvil mediante enlaces enviados por SMS.', opts: ['Ignorar el enlace y consultar directamente en la app o línea oficial del banco', 'Ingresar al enlace y escribir tu usuario, clave y token', 'Responder el SMS con tu número de tarjeta'] },
          { t: '¿Por qué es peligroso aceptar devoluciones de "SINPE equivocados" sin verificar primero?', e: 'Muchos estafadores envían comprobantes falsos para que les transfieras dinero real de tu cuenta.', opts: ['Porque el comprobante puede ser falso y perderías tu propio dinero al "devolver"', 'Porque el banco multa por recibir SINPE', 'Porque el dinero tarda 30 días en aparecer'] },
          { t: '¿Qué herramienta de SafeLink AI te ayuda a inspeccionar capturas sospechosas de comprobantes SINPE Móvil?', e: 'VisionGuard OCR & Vision revisa inconsistencias visuales y de texto, recordando siempre confirmar en tu app bancaria.', opts: ['VisionGuard OCR & Vision (siempre confirmando luego en tu app bancaria)', 'Solo el modo oscuro del navegador', 'Ninguna, las capturas nunca se revisan'] }
        ],
        4: [
          { t: 'En una llamada telefónica, alguien dice ser del "contador municipal" y pide hacer una llamada tripartita con tu banco. ¿Qué es?', e: 'La llamada tripartita con falso contador municipal o funcionario público es una modalidad conocida de estafa carcelaria en Costa Rica.', opts: ['Una modalidad clásica de estafa por ingeniería social; debes colgar de inmediato', 'Un trámite obligatorio de Hacienda', 'Una actualización oficial de Firma Digital'] },
          { t: '¿Por qué los estafadores piden no colgar la llamada mientras haces gestiones en tu computadora?', e: 'Buscan mantener presión psicológica e impedir que consultes con un familiar o llames al banco real.', opts: ['Para mantenerte bajo presión e impedir que verifiques con alguien de confianza', 'Porque la llamada se cobra por minuto', 'Para proteger tu conexión de internet'] },
          { t: '¿Qué señal emocional suele estar presente en los mensajes de ingeniería social?', e: 'Miedo (embargo, bloqueo), urgencia extrema o promesas demasiado buenas para ser verdad.', opts: ['Miedo, urgencia extrema o promesas irreales de dinero fácil', 'Explicaciones claras sin pedir datos personales', 'Información pública verificable en sitios .go.cr'] }
        ],
        5: [
          { t: 'Al comprar en Marketplace o redes sociales, ¿qué señal indica posible estafa?', e: 'Precios muy por debajo del mercado, prisa por transferir adelantos y rechazo a métodos seguros son alertas claras.', opts: ['Precio irrealmente bajo y presión para pagar un adelanto por SINPE sin garantías', 'Comercio verificado con historial real y entrega segura', 'Facturación electrónica verificable'] },
          { t: '¿Qué debes hacer si te etiquetan en un video sospechoso diciendo "¿Eres tú el de este video?" con un enlace?', e: 'Es una táctica común para robar cuentas de Facebook/Instagram mediante páginas falsas de inicio de sesión.', opts: ['No abrir el enlace, reportar la publicación y avisar a tu contacto que su cuenta puede estar comprometida', 'Ingresar tu correo y contraseña para ver el video', 'Etiquetar a más amigos'] },
          { t: '¿Por qué conviene revisar periódicamente las sesiones activas en tus redes sociales?', e: 'Te permite detectar y cerrar accesos no autorizados desde otros dispositivos o ubicaciones.', opts: ['Para detectar y cerrar accesos desconocidos a tiempo', 'Para aumentar el número de seguidores', 'Para borrar tus fotos antiguas'] }
        ],
        6: [
          { t: 'Un audio por WhatsApp suena parecido a un familiar pidiendo dinero urgente, pero con pausas extrañas. ¿Qué haces?', e: 'Los audios manipulados o clonados con IA se verifican devolviendo la llamada al número real o usando una palabra clave familiar.', opts: ['Colgar o no transferir y llamar al número habitual del familiar para verificar', 'Transferir de inmediato por si acaso', 'Reenviar el audio a desconocidos'] },
          { t: '¿Qué debes evitar subir o compartir en herramientas de IA públicas no verificadas?', e: 'Nunca ingreses contraseñas, números completos de tarjeta, códigos OTP ni documentos confidenciales.', opts: ['Contraseñas, códigos bancarios, pines o documentos privados sensibles', 'Preguntas generales de prevención de estafas', 'Consejos públicos de seguridad'] },
          { t: '¿Cuál agente de SafeLink AI analiza correos electrónicos sospechosos y remitentes falsificados?', e: 'MailGuard AI inspecciona remitentes, urgencia artificial y posibles intentos de phishing por correo.', opts: ['MailGuard AI', 'CallGuard AI', 'VisionGuard únicamente'] }
        ],
        7: [
          { t: 'Si compartiste accidentalmente datos de tu tarjeta en una página falsa, ¿qué acción debes tomar primero?', e: 'Bloquear la tarjeta inmediatamente desde tu app bancaria o línea oficial del banco evita cargos adicionales.', opts: ['Bloquear la tarjeta de inmediato en el banco oficial y monitorear movimientos', 'Esperar al cierre del mes para revisar el estado de cuenta', 'Borrar el historial del navegador y no avisar al banco'] },
          { t: '¿Qué evidencias debes recopilar antes de denunciar una estafa digital ante el OIJ?', e: 'Capturas de chats, comprobantes, enlaces exactos, números telefónicos y fechas facilitan la investigación.', opts: ['Capturas de pantalla, números telefónicos, enlaces, comprobantes y fechas exactas', 'Ninguna, es mejor eliminar todos los chats antes de denunciar', 'Solo el nombre de usuario de Wi-Fi'] },
          { t: 'Después de recuperar una cuenta comprometida, ¿por qué debes revisar correos de recuperación y filtros?', e: 'Los atacantes a veces agregan correos alternos o reglas de reenvío para volver a entrar después.', opts: ['Para verificar que el atacante no dejara correos alternos ni reenvíos ocultos', 'Para cambiar el color del tema del correo', 'No hace falta revisar nada más'] }
        ]
      };
      const allQs = [...item.qs, ...(extraByCourse[item.c] || [])];
      return {
        id: 100 + item.m,
        courseId: item.c,
        moduleId: item.m,
        isFinalExam: false,
        title: item.title,
        passingScore: 80,
        maxAttempts: 3,
        timeLimitMinutes: 20,
        status: 'PUBLISHED',
        questions: allQs.map((q, qi) => {
          const qId = item.m * 100 + (qi + 1);
          return {
            id: qId,
            questionText: q.t,
            questionType: 'SINGLE_CHOICE',
            points: 20,
            explanation: q.e,
            options: (() => {
              const raw = q.opts.map((text, oi) => ({
                id: qId * 10 + (oi + 1),
                optionText: text,
                isCorrect: oi === 0
              }));
              const shift = (item.m + qi) % raw.length;
              const rotated = [...raw.slice(shift), ...raw.slice(0, shift)];
              return rotated.map((opt, idx) => ({ ...opt, orderIndex: idx + 1 }));
            })()
          };
        })
      };
    })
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

function validateCoursePublishable(courseTree) {
  const modules = Array.isArray(courseTree?.modules) ? courseTree.modules : [];
  const assessments = Array.isArray(courseTree?.assessments)
    ? courseTree.assessments.filter((a) => !a.isFinalExam)
    : [];

  const hasModules = modules.length >= 1;
  const emptyModules = modules.filter((m) => !Array.isArray(m.lessons) || m.lessons.length === 0);
  const allModulesHaveLessons = hasModules && emptyModules.length === 0;
  const hasQuiz = assessments.some((a) => Array.isArray(a.questions) && a.questions.length >= 1);

  const missing = [];
  if (!hasModules) missing.push('al menos 1 módulo');
  else if (!allModulesHaveLessons) {
    missing.push(`lecciones en todos los módulos (faltan en: ${emptyModules.map((m) => m.title).join(', ')})`);
  }
  if (!hasQuiz) missing.push('al menos 1 quiz con preguntas');

  return {
    publishable: hasModules && allModulesHaveLessons && hasQuiz,
    hasModules,
    allModulesHaveLessons,
    hasQuiz,
    missing
  };
}

function saveLmsState() {
  try {
    fs.mkdirSync(path.dirname(LMS_STATE_FILE), { recursive: true });
    fs.writeFileSync(
      LMS_STATE_FILE,
      JSON.stringify({
        courses: lmsStore.courses,
        modules: lmsStore.modules,
        lessons: lmsStore.lessons,
        assessments: lmsStore.assessments,
        enrollments: lmsStore.enrollments,
        attempts: lmsStore.attempts,
        certificates: lmsStore.certificates,
        diplomas: lmsStore.diplomas
      }),
      'utf8'
    );
  } catch {
    // No bloquear si el sistema de archivos es de solo lectura
  }
}

function loadLmsState() {
  try {
    if (!fs.existsSync(LMS_STATE_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(LMS_STATE_FILE, 'utf8'));
    if (Array.isArray(raw.courses) && raw.courses.length > 0) lmsStore.courses = raw.courses;
    if (Array.isArray(raw.modules) && raw.modules.length > 0) lmsStore.modules = raw.modules;
    if (Array.isArray(raw.lessons) && raw.lessons.length > 0) lmsStore.lessons = raw.lessons;
    if (Array.isArray(raw.assessments) && raw.assessments.length > 0) lmsStore.assessments = raw.assessments;
    if (Array.isArray(raw.enrollments)) lmsStore.enrollments = raw.enrollments;
    if (Array.isArray(raw.attempts)) lmsStore.attempts = raw.attempts;
    if (Array.isArray(raw.certificates)) lmsStore.certificates = raw.certificates;
    if (Array.isArray(raw.diplomas)) lmsStore.diplomas = raw.diplomas;
  } catch {
    // Mantener estado base si el archivo está corrupto
  }
}

loadLmsState();

module.exports = {
  lmsStore,
  nextLmsId,
  getCourseWithTree,
  findDemoUser,
  createDemoDiploma,
  validateCoursePublishable,
  saveLmsState
};
