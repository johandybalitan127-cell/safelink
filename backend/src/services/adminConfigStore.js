/**
 * SafeLink AI - Almacén persistente en JSON para los CRUDs de Configuración Administrativa:
 * #7 Biblioteca Multimedia (Google Drive / Local / YouTube)
 * #6 Resoluciones de Solicitudes de Baja (Ley N.° 8968)
 * #5 Consejos de Seguridad del Día y Avisos Globales
 * #3 Banco de Escenarios de SafeCoach
 * #2 Lista Blanca de Dominios Oficiales (usada en vivo por LinkGuard)
 */

const fs = require('fs');
const path = require('path');

const CONFIG_STATE_FILE = path.join(__dirname, '../../uploads/admin-config-state.json');

const adminConfigStore = {
  mediaItems: [
    {
      id: 1,
      title: 'Cómo detectar las nuevas estafas digitales en Costa Rica',
      description: 'Video educativo oficial de prevención contra phishing, SINPE Móvil falso e ingeniería social.',
      mediaType: 'VIDEO',
      source: 'LOCAL',
      driveFileId: null,
      url: '/videos/estafas-digitales.mp4',
      embedUrl: '/videos/estafas-digitales.mp4',
      category: 'Prevención General',
      isPublished: true,
      createdAt: new Date().toISOString()
    }
  ],
  dailyTips: [
    {
      id: 1,
      title: 'Consejo de seguridad del día',
      message: 'Nunca compartas códigos de verificación de 6 dígitos por WhatsApp ni llamadas; ningún banco te los pedirá.',
      category: 'WhatsApp y 2FA',
      priority: 'ALTA',
      isActive: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 2,
      title: 'Verifica siempre tus SINPE Móvil',
      message: 'Una captura de pantalla no confirma un depósito. Revisa tu saldo real directamente en tu aplicación bancaria oficial.',
      category: 'SINPE Móvil',
      priority: 'ALTA',
      isActive: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 3,
      title: 'Desconfía de enlaces de paquetes retenidos',
      message: 'Correos de Costa Rica no solicita datos de tarjeta por SMS para liberar encomiendas. Verifica solo en correos.go.cr.',
      category: 'Phishing',
      priority: 'MEDIA',
      isActive: true,
      createdAt: new Date().toISOString()
    }
  ],
  coachScenarios: [
    {
      id: 1,
      title: 'Llamada tripartita de falso contador municipal',
      category: 'LLAMADA_CARCELARIA',
      difficulty: 'BASICO',
      channel: 'LLAMADA',
      messagePrompt: 'Buenas tardes, le hablo del Departamento Tributario de la Municipalidad. Su patente está por ser embargada hoy; manténgase en línea para hacer una llamada tripartita con su banco y actualizar su Firma Digital.',
      redFlags: ['Amenaza de embargo inmediato', 'Solicitud de llamada tripartita', 'Presión para no colgar'],
      safeAction: 'Colgar de inmediato y verificar directamente en el número oficial de la municipalidad.',
      isActive: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 2,
      title: 'Comprobante SINPE Móvil falso en venta de Marketplace',
      category: 'SINPE_MOVIL',
      difficulty: 'INTERMEDIO',
      channel: 'WHATSAPP',
      messagePrompt: 'Listo amigo ya te hice el SINPE de ₡120,000, ahí te mando la captura. El Uber Flash ya va llegando a tu casa a recoger el teléfono, por favor entrégaselo ya que voy con prisa.',
      redFlags: ['Presión de tiempo con mensajero en camino', 'Solo envía captura sin reflejo bancario', 'Evita esperar confirmación'],
      safeAction: 'Abrir la app bancaria oficial y confirmar que el dinero esté acreditado antes de entregar cualquier artículo.',
      isActive: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 3,
      title: 'SMS falso de paquete retenido con enlace .top',
      category: 'PHISHING_BANCARIO',
      difficulty: 'BASICO',
      channel: 'SMS',
      messagePrompt: 'Correos CR: Su paquete #CR88412 no pudo ser entregado por dirección incompleta. Actualice sus datos y pague ₡1,500 de reenvío en https://correos-cr-paquete.top/pagar',
      redFlags: ['Dominio .top no oficial', 'Cobro urgente de monto pequeño para robar tarjeta', 'Enlace externo en SMS'],
      safeAction: 'No abrir el enlace, eliminar el SMS y consultar guías únicamente en correos.go.cr.',
      isActive: true,
      createdAt: new Date().toISOString()
    }
  ],
  trustedDomains: [
    { id: 1, domain: 'baccredomatic.com', entityName: 'BAC Credomatic', category: 'BANCA', isActive: true, createdAt: new Date().toISOString() },
    { id: 2, domain: 'bncr.fi.cr', entityName: 'Banco Nacional de Costa Rica', category: 'BANCA', isActive: true, createdAt: new Date().toISOString() },
    { id: 3, domain: 'bancobcr.com', entityName: 'Banco de Costa Rica', category: 'BANCA', isActive: true, createdAt: new Date().toISOString() },
    { id: 4, domain: 'bancopopular.fi.cr', entityName: 'Banco Popular', category: 'BANCA', isActive: true, createdAt: new Date().toISOString() },
    { id: 5, domain: 'hacienda.go.cr', entityName: 'Ministerio de Hacienda', category: 'GOBIERNO', isActive: true, createdAt: new Date().toISOString() },
    { id: 6, domain: 'ccss.sa.cr', entityName: 'Caja Costarricense de Seguro Social', category: 'GOBIERNO', isActive: true, createdAt: new Date().toISOString() },
    { id: 7, domain: 'oij.go.cr', entityName: 'Organismo de Investigación Judicial', category: 'GOBIERNO', isActive: true, createdAt: new Date().toISOString() },
    { id: 8, domain: 'correos.go.cr', entityName: 'Correos de Costa Rica', category: 'SERVICIOS', isActive: true, createdAt: new Date().toISOString() }
  ],
  deletionResolutions: {} // { [requestId]: { status: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA', notes: '', updatedAt } }
};

function nextConfigId(arr) {
  return arr.length === 0 ? 1 : Math.max(...arr.map((x) => Number(x.id) || 0)) + 1;
}

function saveAdminConfigState() {
  try {
    fs.mkdirSync(path.dirname(CONFIG_STATE_FILE), { recursive: true });
    fs.writeFileSync(CONFIG_STATE_FILE, JSON.stringify(adminConfigStore), 'utf8');
  } catch {
    // No bloquear si el disco es de solo lectura
  }
}

function loadAdminConfigState() {
  try {
    if (!fs.existsSync(CONFIG_STATE_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(CONFIG_STATE_FILE, 'utf8'));
    if (Array.isArray(raw.mediaItems) && raw.mediaItems.length > 0) adminConfigStore.mediaItems = raw.mediaItems;
    if (Array.isArray(raw.dailyTips) && raw.dailyTips.length > 0) adminConfigStore.dailyTips = raw.dailyTips;
    if (Array.isArray(raw.coachScenarios) && raw.coachScenarios.length > 0) adminConfigStore.coachScenarios = raw.coachScenarios;
    if (Array.isArray(raw.trustedDomains) && raw.trustedDomains.length > 0) adminConfigStore.trustedDomains = raw.trustedDomains;
    if (raw.deletionResolutions && typeof raw.deletionResolutions === 'object') adminConfigStore.deletionResolutions = raw.deletionResolutions;
  } catch {
    // Conservar valores por defecto si el JSON falla
  }
}

loadAdminConfigState();

module.exports = {
  adminConfigStore,
  nextConfigId,
  saveAdminConfigState
};
