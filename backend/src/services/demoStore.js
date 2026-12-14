/**
 * SafeLink AI - Almacén Demo en Memoria (Fallback Automático cuando MySQL no está disponible)
 * Mantiene paridad funcional con las 17 tablas de schema.sql y datos semilla de seed.sql.
 */

const DEMO_PASSWORD_HASH = '$2b$12$9LoneNoeTW0NOAtTtcB7iu9hiFhoNMOgLbK1xe/G4x1gXU9F5RpZC'; // SafeLink2026!

const now = Date.now();
const daysAgo = (n) => new Date(now - n * 24 * 60 * 60 * 1000).toISOString();

const store = {
  roles: [
    { id: 1, name: 'ROLE_ADMIN', description: 'Administrador del sistema y gobernanza de IA' },
    { id: 2, name: 'ROLE_SECURITY_ANALYST', description: 'Analista de ciberseguridad y revisión de amenazas' },
    { id: 3, name: 'ROLE_USER', description: 'Usuario final autenticado' },
    { id: 4, name: 'ROLE_COMMUNITY', description: 'Usuario invitado o comunitario' },
    { id: 5, name: 'ROLE_AUDITOR', description: 'Auditor de cumplimiento Ley 8968 y bitácoras' }
  ],
  users: [
    {
      id: 1,
      roleId: 1,
      role: 'ROLE_ADMIN',
      fullName: 'Carlos Solano (Admin)',
      email: 'admin@safelink.cr',
      passwordHash: DEMO_PASSWORD_HASH,
      phoneNumber: '+506 8888-0001',
      isActive: true,
      createdAt: daysAgo(14)
    },
    {
      id: 2,
      roleId: 2,
      role: 'ROLE_SECURITY_ANALYST',
      fullName: 'Elena Mora (Analista)',
      email: 'analyst@safelink.cr',
      passwordHash: DEMO_PASSWORD_HASH,
      phoneNumber: '+506 8888-0002',
      isActive: true,
      createdAt: daysAgo(12)
    },
    {
      id: 3,
      roleId: 3,
      role: 'ROLE_USER',
      fullName: 'Mariana Rojas (Ciudadana)',
      email: 'mariana@safelink.cr',
      passwordHash: DEMO_PASSWORD_HASH,
      phoneNumber: '+506 8888-0003',
      isActive: true,
      createdAt: daysAgo(10)
    },
    {
      id: 4,
      roleId: 5,
      role: 'ROLE_AUDITOR',
      fullName: 'Sofía Vargas (Auditora)',
      email: 'auditor@safelink.cr',
      passwordHash: DEMO_PASSWORD_HASH,
      phoneNumber: '+506 8888-0004',
      isActive: true,
      createdAt: daysAgo(9)
    }
  ],
  userConsents: [
    { id: 1, userId: 1, policyVersion: 'v1.0', consentType: 'data_processing', granted: true, grantedAt: daysAgo(14) },
    { id: 2, userId: 2, policyVersion: 'v1.0', consentType: 'data_processing', granted: true, grantedAt: daysAgo(12) },
    { id: 3, userId: 3, policyVersion: 'v1.0', consentType: 'data_processing', granted: true, grantedAt: daysAgo(10) },
    { id: 4, userId: 4, policyVersion: 'v1.0', consentType: 'data_processing', granted: true, grantedAt: daysAgo(9) }
  ],
  blacklistedTokens: new Set(),
  systemAgents: [
    { id: 1, codeName: 'mailGuard', displayName: 'MailGuard AI', description: 'Inspección de cabeceras, remitentes falsificados (SPF/DKIM/DMARC) y lenguaje de urgencia en correos bancarios.', status: 'ACTIVO' },
    { id: 2, codeName: 'linkGuard', displayName: 'LinkGuard AI', description: 'Análisis heurístico de URLs, homógrafos tipográficos (typosquatting) y correlación VirusTotal v3.', status: 'ACTIVO' },
    { id: 3, codeName: 'scamGuard', displayName: 'ScamGuard AI', description: 'Detección de patrones de estafas en WhatsApp, SMS y redes sociales (llamada carcelaria, premios falsos).', status: 'ACTIVO' },
    { id: 4, codeName: 'visionGuard', displayName: 'VisionGuard OCR & Vision', description: 'Extracción OCR (Tesseract.js) y validación forense multimodal de comprobantes SINPE Móvil.', status: 'ACTIVO' },
    { id: 5, codeName: 'offerGuard', displayName: 'OfferGuard AI', description: 'Evaluación de ofertas de empleo falsas, click-farms y solicitud de depósitos previos.', status: 'ACTIVO' },
    { id: 6, codeName: 'safeAssistant', displayName: 'SafeAssistant Chat', description: 'Asistente de orientación preventiva ciudadana 24/7 con base RAG de Costa Rica.', status: 'ACTIVO' },
    { id: 7, codeName: 'safeCoach', displayName: 'SafeCoach Educativo', description: 'Simulador y tutor interactivo de ingeniería social sin culpar a la víctima.', status: 'ACTIVO' },
    { id: 8, codeName: 'threatIntel', displayName: 'ThreatIntel CR', description: 'Agregador de inteligencia que extrae dominios e IoCs de reportes para alertar a la comunidad.', status: 'ACTIVO' },
    { id: 9, codeName: 'callGuard', displayName: 'CallGuard AI', description: 'Detección de llamadas fraudulentas (llamada carcelaria, falso OIJ/Hacienda, llamada tripartita, secuestro virtual) a partir de transcripción o audio.', status: 'ACTIVO' }
  ],
  analyses: [
    {
      id: 1,
      userId: 3,
      channel: 'WEB',
      targetType: 'URL',
      redactedInput: 'http://bac-seguridad-actualizar-cr.com/login',
      riskScore: 88,
      verdict: 'ALTO_RIESGO',
      summary: '🚨 AMENAZA BLOQUEADA: Suplantación de BAC Credomatic detectada fuera de dominios oficiales.',
      indicators: ['Uso de palabra clave institucional ("bac") en dominio no oficial', 'Protocolo HTTP no cifrado'],
      createdAt: daysAgo(2)
    },
    {
      id: 2,
      userId: 3,
      channel: 'WHATSAPP',
      targetType: 'TEXT_MESSAGE',
      redactedInput: 'Hola, le hablo del contador municipal para hacer llamada tripartita de firma digital.',
      riskScore: 70,
      verdict: 'ALTO_RIESGO',
      summary: '🚨 AMENAZA BLOQUEADA: Patrón coincidente con estafa de llamada carcelaria.',
      indicators: ['Patrón coincidente con estafa de llamada carcelaria / falso contador exigiendo trámites con firma digital.'],
      createdAt: daysAgo(1)
    },
    {
      id: 3,
      userId: 3,
      channel: 'WEB',
      targetType: 'URL',
      redactedInput: 'https://www.hacienda.go.cr/atv',
      riskScore: 0,
      verdict: 'SEGURO',
      summary: 'El dominio evaluado pertenece a registros oficiales de Costa Rica.',
      indicators: ['Sin reportes negativos en motores globales de reputación.'],
      createdAt: daysAgo(0)
    }
  ],
  iocs: [
    { id: 1, iocType: 'DOMAIN', value: 'bac-seguridad-actualizar-cr.com', threatCategory: 'Phishing Bancario BAC Credomatic', confidenceLevel: 98, timesReported: 14, isActive: true },
    { id: 2, iocType: 'DOMAIN', value: 'hacienda-facturaelectronica-cr.info', threatCategory: 'Suplantación Ministerio de Hacienda', confidenceLevel: 95, timesReported: 9, isActive: true },
    { id: 3, iocType: 'SINPE_PHONE', value: '6123-****', threatCategory: 'Estafa llamada telefónica carcelaria SINPE', confidenceLevel: 90, timesReported: 22, isActive: true },
    { id: 4, iocType: 'URL', value: 'http://recarga-kolbi-duplica-saldo.net/promo', threatCategory: 'Falso sorteo de recargas Kölbi', confidenceLevel: 92, timesReported: 8, isActive: true }
  ],
  communityAlerts: [
    {
      id: 1,
      title: 'Oleada de SMS fraudulentos suplantando al Ministerio de Hacienda',
      category: 'ESTAFA_HACIENDA',
      severity: 'CRITICA',
      description: 'Se detectaron mensajes de texto indicando supuestos embargos de cuentas o cobros de impuestos atrasados con enlaces a sitios clonados para robar credenciales bancarias.',
      recommendedAction: 'El Ministerio de Hacienda nunca solicita claves bancarias ni firmas digitales mediante enlaces SMS. Ingrese únicamente por hacienda.go.cr.',
      targetInstitutions: 'Ministerio de Hacienda, Bancos Nacionales',
      isActive: true,
      createdAt: daysAgo(1)
    },
    {
      id: 2,
      title: 'Falso Comprobante SINPE Móvil con tipografía alterada',
      category: 'SINPE_MOVIL',
      severity: 'MODERADA',
      description: 'Compradores fraudulentos envían capturas de pantalla de SINPE Móvil con montos adulterados antes de que la víctima verifique el depósito en su propia cuenta.',
      recommendedAction: 'Siempre verifique la acreditación efectiva en los movimientos de su app bancaria antes de entregar productos o servicios.',
      targetInstitutions: 'Comercios, Emprendedores, Pymes',
      isActive: true,
      createdAt: daysAgo(2)
    },
    {
      id: 3,
      title: 'Llamadas de supuestos funcionarios de soporte bancario solicitando Token',
      category: 'PHISHING_BANCARIO',
      severity: 'CRITICA',
      description: 'Delincuentes llaman alertando sobre supuestas transferencias sospechosas y piden dictar el código token o OTP para cancelarla.',
      recommendedAction: 'Ningún banco le solicitará su token, PIN o contraseña completa por teléfono. Si recibe una llamada así, cuelgue inmediatamente.',
      targetInstitutions: 'BAC, Banco Nacional, Banco de Costa Rica, Banco Popular',
      isActive: true,
      createdAt: daysAgo(3)
    }
  ],
  governancePolicies: [
    {
      id: 1,
      version: 'v1.0',
      title: 'Política Ética y Gobernanza SafeLink AI',
      content: 'SafeLink AI está diseñado bajo principios de ética preventiva, transparencia algorítmica y estricta protección de la privacidad según la Ley 8968 de Costa Rica.',
      ethicalGuidelines: {
        privacidad: 'Sanitización obligatoria de PII antes de consultar modelos de lenguaje',
        transparencia: 'Explicabilidad de factores de riesgo para cada recomendación'
      },
      isPublished: true,
      publishedAt: daysAgo(10),
      createdAt: daysAgo(10)
    }
  ],
  ragDocuments: [
    {
      id: 1,
      title: 'Guía de Canales Oficiales y Procedimientos Bancarios en CR',
      category: 'BANCA_SEGURA',
      content: 'El BAC Credomatic, Banco Nacional (BNCR), Banco de Costa Rica (BCR) y Banco Popular jamás solicitan códigos de token, contraseñas temporales ni pines a través de llamadas salientes o correos electrónicos.',
      metadata: { region: 'CR', bancos: ['BAC', 'BNCR', 'BCR', 'Popular'] },
      isActive: true,
      createdAt: daysAgo(7)
    },
    {
      id: 2,
      title: 'Patrón de Estafa Carcelaria (La llamada tripartita o del contador)',
      category: 'MODUS_OPERANDI',
      content: 'Los perpetradores fingen ser contadores públicos, funcionarios municipales o compradores de Marketplace. Argumentan problemas con la firma digital o una retención de fondos del SINPE Móvil.',
      metadata: { modus: 'Llamada Carcelaria', severidad: 'Alta' },
      isActive: true,
      createdAt: daysAgo(6)
    },
    {
      id: 3,
      title: 'Validación Forense de Capturas de Pantalla SINPE Móvil',
      category: 'NORMATIVA_CR',
      content: 'Un comprobante SINPE legítimo emitido por entidades reguladas por BCCR contiene número de comprobante único, fecha/hora exacta, número origen/destino y monto legible.',
      metadata: { norma: 'BCCR SINPE', tipo: 'Forense' },
      isActive: true,
      createdAt: daysAgo(5)
    }
  ],
  securityReports: [
    {
      id: 1,
      userId: 3,
      incidentType: 'Falso Comprobante SINPE',
      suspectEntity: 'Perfil Marketplace',
      scamEvidence: 'Envío de captura editada de SINPE por ₡65,000 con tipografía desalineada.',
      lossAmountCrc: 65000,
      status: 'CONFIRMADO',
      createdAt: daysAgo(2)
    },
    {
      id: 2,
      userId: 3,
      incidentType: 'SMS Falso Ministerio de Hacienda',
      suspectEntity: 'hacienda-facturaelectronica-cr.info',
      scamEvidence: 'SMS amenazando con embargo si no actualizaba firma digital en enlace externo.',
      lossAmountCrc: 0,
      status: 'EN_REVISION',
      createdAt: daysAgo(1)
    }
  ],
  academyModules: [
    {
      id: 1,
      title: 'Fundamentos de Ciberdefensa Personal en Costa Rica',
      slug: 'fundamentos-ciberdefensa',
      description: 'Aprenda a reconocer las señales sutiles de engaño en los medios de pago y comunicación cotidianos.',
      icon: 'shield',
      orderIndex: 1,
      isPublished: true
    },
    {
      id: 2,
      title: 'Blindaje contra Estafas en SINPE Móvil y Banca en Línea',
      slug: 'blindaje-sinpe-banca',
      description: 'Tácticas específicas para proteger sus finanzas en transacciones electrónicas y compras en línea.',
      icon: 'lock',
      orderIndex: 2,
      isPublished: true
    }
  ],
  academyLessons: [
    {
      id: 1,
      moduleId: 1,
      title: 'Reconociendo el Phishing de Bancos Costarricenses',
      contentHtml: '<p>El phishing busca crear un sentido falso de urgencia (por ejemplo: "Su cuenta será bloqueada en 2 horas").</p><p>Analice siempre la URL: bancos reales usan dominios registrados formalmente (ejemplo: <code>baccredomatic.com</code>, <code>bncr.fi.cr</code>), nunca variantes como <code>bac-seguridad-cr.com</code>.</p>',
      crCaseStudy: 'Caso real: En 2024 se registraron cientos de reportes donde falsas notificaciones sobre la firma digital llevaron a víctimas a sitios clonados donde les solicitaron el código OTP.',
      durationMinutes: 8,
      orderIndex: 1,
      interactiveQuiz: {
        question: '¿Qué debe hacer si recibe un correo urgente indicando que su cuenta bancaria será suspendida a menos que ingrese a un enlace?',
        options: [
          'Hacer clic rápido para evitar la suspensión',
          'Ingresar únicamente si el logotipo se ve auténtico',
          'Ignorar el enlace, abrir el navegador y entrar directamente a la página oficial del banco',
          'Responder al correo pidiendo más información'
        ],
        correct_index: 2,
        explanation: 'Los ciberdelincuentes copian logos con exactitud. La forma segura siempre es navegar de manera independiente al sitio oficial o llamar al banco.'
      }
    },
    {
      id: 2,
      moduleId: 2,
      title: 'Seguridad Práctica en Ventas con SINPE Móvil',
      contentHtml: '<p>Cuando venda artículos por internet en Costa Rica, nunca confíe exclusivamente en la captura de pantalla o comprobante enviado por el comprador.</p><p>Espere siempre la notificación de su propia entidad bancaria o revise el saldo directamente en su app.</p>',
      crCaseStudy: 'Caso real: Emprendedores de San José y Heredia entregaron mercancía al recibir comprobantes adulterados de supuestas transferencias de ¢150,000 colones que nunca se acreditaron.',
      durationMinutes: 10,
      orderIndex: 1,
      interactiveQuiz: {
        question: 'Un comprador le envía un comprobante SINPE con tipografía borrosa diciendo que ya depositó y tiene prisa por el producto. ¿Cuál es el procedimiento seguro?',
        options: [
          'Entregar el producto de inmediato',
          'Verificar primero en su propia app bancaria que los fondos estén efectivamente acreditados',
          'Pedirle que le tome una foto a su cédula y entregar',
          'Confiar si el comprobante tiene sello de agua digital'
        ],
        correct_index: 1,
        explanation: 'Las capturas de pantalla son fáciles de falsificar con herramientas de edición. Solo la acreditación real en su cuenta confirma el pago.'
      }
    }
  ],
  userProgress: [],
  auditLogs: [
    {
      id: 1,
      userId: 1,
      action: 'SYSTEM_INITIALIZED',
      resourceType: 'PLATFORM',
      resourceId: '1',
      details: { mode: 'DEMO_MEMORY_READY' },
      createdAt: daysAgo(2)
    },
    {
      id: 2,
      userId: 3,
      action: 'THREAT_BLOCKED_DIRECTLY',
      resourceType: 'URL',
      resourceId: '1',
      details: { riskScore: 88 },
      createdAt: daysAgo(1)
    }
  ],
  agentExecutions: []
};

function isDemoModeEnabled() {
  if (process.env.NODE_ENV === 'test') return true;
  return process.env.ALLOW_DEMO_MODE === 'true';
}

function isDbUnavailableError(error) {
  if (!isDemoModeEnabled()) return false;
  if (!error) return false;
  const msg = String(error.message || error.name || '').toLowerCase();
  return (
    msg.includes('econnrefused') ||
    msg.includes('enotfound') ||
    msg.includes('etimedout') ||
    msg.includes('eai_again') ||
    msg.includes('access denied') ||
    msg.includes('unknown database') ||
    msg.includes('doesn\'t exist') ||
    msg.includes('sequelizedatabaseerror') ||
    msg.includes('sequelizeconnectionerror') ||
    msg.includes('connection') ||
    error.name === 'SequelizeConnectionRefusedError' ||
    error.name === 'SequelizeConnectionError' ||
    error.name === 'SequelizeConnectionTimedOutError' ||
    error.name === 'SequelizeHostNotFoundError' ||
    error.name === 'SequelizeAccessDeniedError' ||
    error.name === 'SequelizeDatabaseError'
  );
}

function nextId(collection) {
  if (!Array.isArray(collection) || collection.length === 0) return 1;
  return Math.max(...collection.map((item) => Number(item.id) || 0)) + 1;
}

function addAuditLog({ userId = null, action, resourceType, resourceId = null, details = null }) {
  const entry = {
    id: nextId(store.auditLogs),
    userId,
    action,
    resourceType,
    resourceId: resourceId !== null && resourceId !== undefined ? String(resourceId) : null,
    details,
    createdAt: new Date().toISOString()
  };
  store.auditLogs.unshift(entry);
  return entry;
}

module.exports = {
  store,
  isDemoModeEnabled,
  isDbUnavailableError,
  nextId,
  addAuditLog
};
