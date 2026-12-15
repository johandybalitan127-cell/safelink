/**
 * SafeLink AI - Integración con Google Drive API v3 (Cuenta de Servicio RS256 sin dependencias externas)
 * Variables de entorno requeridas en Railway / .env:
 *   GOOGLE_DRIVE_CLIENT_EMAIL=tu-cuenta@tu-proyecto.iam.gserviceaccount.com
 *   GOOGLE_DRIVE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
 *   GOOGLE_DRIVE_FOLDER_ID=id_de_la_carpeta_compartida_con_la_cuenta_de_servicio
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
const DRIVE_CREDS_PATH = path.join(__dirname, '..', '..', 'uploads', 'drive-credentials.json');

function extractFolderId(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  const folderMatch = raw.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderMatch) return folderMatch[1];
  const idMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (idMatch) return idMatch[1];
  return raw;
}

function readStoredDriveCreds() {
  try {
    if (fs.existsSync(DRIVE_CREDS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DRIVE_CREDS_PATH, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore corrupt local file
  }
  return null;
}

function saveDriveConfig({ appsScriptUrl, clientEmail, privateKey, folderId }) {
  const scriptUrl = String(appsScriptUrl || '').trim();
  if (scriptUrl) {
    if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(scriptUrl)) {
      throw new Error('La URL de Google Apps Script debe empezar con https://script.google.com/macros/s/... y terminar en /exec');
    }
    const folder = extractFolderId(folderId);
    fs.mkdirSync(path.dirname(DRIVE_CREDS_PATH), { recursive: true });
    fs.writeFileSync(
      DRIVE_CREDS_PATH,
      JSON.stringify({ mode: 'APPS_SCRIPT', appsScriptUrl: scriptUrl, folderId: folder, updatedAt: new Date().toISOString() }, null, 2),
      'utf8'
    );
    return { mode: 'APPS_SCRIPT', appsScriptUrl: scriptUrl, folderId: folder };
  }

  const email = String(clientEmail || '').trim();
  const key = String(privateKey || '').trim().replace(/\\n/g, '\n');
  const folder = extractFolderId(folderId);

  if (!email || !email.includes('@')) {
    throw new Error('Falta client_email válido de la cuenta de servicio de Google Cloud (o pega una URL de Google Apps Script).');
  }
  if (!key || !key.includes('BEGIN PRIVATE KEY')) {
    throw new Error('Falta private_key válida (debe incluir -----BEGIN PRIVATE KEY-----).');
  }
  if (!folder || folder.length < 10) {
    throw new Error('Falta el ID o enlace válido de la carpeta compartida en Google Drive.');
  }

  fs.mkdirSync(path.dirname(DRIVE_CREDS_PATH), { recursive: true });
  fs.writeFileSync(
    DRIVE_CREDS_PATH,
    JSON.stringify({ mode: 'SERVICE_ACCOUNT', clientEmail: email, privateKey: key, folderId: folder, updatedAt: new Date().toISOString() }, null, 2),
    'utf8'
  );
  return { mode: 'SERVICE_ACCOUNT', clientEmail: email, folderId: folder };
}

function getDriveConfig() {
  const envScriptUrl = (process.env.GOOGLE_DRIVE_APPS_SCRIPT_URL || '').trim();
  if (envScriptUrl) {
    return {
      mode: 'APPS_SCRIPT',
      appsScriptUrl: envScriptUrl,
      folderId: extractFolderId(process.env.GOOGLE_DRIVE_FOLDER_ID || ''),
      configured: true,
      source: 'ENV'
    };
  }

  const envEmail = (process.env.GOOGLE_DRIVE_CLIENT_EMAIL || '').trim();
  const envKey = (process.env.GOOGLE_DRIVE_PRIVATE_KEY || '').trim().replace(/\\n/g, '\n');
  const envFolder = extractFolderId(process.env.GOOGLE_DRIVE_FOLDER_ID || '');

  if (envEmail && envKey && envFolder) {
    return {
      mode: 'SERVICE_ACCOUNT',
      clientEmail: envEmail,
      privateKey: envKey,
      folderId: envFolder,
      configured: true,
      source: 'ENV'
    };
  }

  const stored = readStoredDriveCreds();
  if (stored?.appsScriptUrl) {
    return {
      mode: 'APPS_SCRIPT',
      appsScriptUrl: String(stored.appsScriptUrl).trim(),
      folderId: extractFolderId(stored.folderId || ''),
      configured: true,
      source: 'PANEL_CONFIG'
    };
  }
  if (stored?.clientEmail && stored?.privateKey && stored?.folderId) {
    return {
      mode: 'SERVICE_ACCOUNT',
      clientEmail: String(stored.clientEmail).trim(),
      privateKey: String(stored.privateKey).trim().replace(/\\n/g, '\n'),
      folderId: extractFolderId(stored.folderId),
      configured: true,
      source: 'PANEL_CONFIG'
    };
  }

  return {
    mode: 'NONE',
    appsScriptUrl: '',
    clientEmail: envEmail || stored?.clientEmail || '',
    privateKey: envKey || stored?.privateKey || '',
    folderId: envFolder || stored?.folderId || '',
    configured: false,
    source: 'NONE'
  };
}

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function getAccessToken() {
  const { clientEmail, privateKey, configured } = getDriveConfig();
  if (!configured) {
    throw new Error('Google Drive no está configurado (faltan GOOGLE_DRIVE_CLIENT_EMAIL, GOOGLE_DRIVE_PRIVATE_KEY o GOOGLE_DRIVE_FOLDER_ID).');
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64Url(
    JSON.stringify({
      iss: clientEmail,
      scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive',
      aud: TOKEN_URL,
      exp: now + 3600,
      iat: now
    })
  );

  const signInput = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signInput);
  signer.end();
  const signature = signer
    .sign(privateKey, 'base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const assertion = `${signInput}.${signature}`;
  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion
  });

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `Error autenticando con Google OAuth2 (HTTP ${res.status}).`);
  }
  return data.access_token;
}

async function testDriveConnection() {
  const cfg = getDriveConfig();
  if (!cfg.configured) {
    return {
      connected: false,
      configured: false,
      message: 'Haz clic en "Configurar Google Drive" para conectar tu carpeta en 1 minuto (sin Google Cloud).'
    };
  }
  if (cfg.mode === 'APPS_SCRIPT') {
    try {
      const res = await fetch(cfg.appsScriptUrl, { method: 'GET', redirect: 'follow' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return {
          connected: false,
          configured: true,
          mode: 'APPS_SCRIPT',
          message: data.error || `No se pudo validar el puente de Google Drive (HTTP ${res.status}). Verifica que la implementación tenga acceso "Cualquier persona".`
        };
      }
      return {
        connected: true,
        configured: true,
        mode: 'APPS_SCRIPT',
        folderName: data.folderName || 'safelink',
        folderId: data.folderId || cfg.folderId,
        message: `Conectado a tu carpeta "${data.folderName || 'safelink'}" en Google Drive (Apps Script).`
      };
    } catch (err) {
      return {
        connected: false,
        configured: true,
        mode: 'APPS_SCRIPT',
        message: err.message || 'Error conectando con Google Apps Script.'
      };
    }
  }
  try {
    const token = await getAccessToken();
    const res = await fetch(
      `${DRIVE_FILES_URL}/${encodeURIComponent(cfg.folderId)}?fields=id,name,mimeType`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        connected: false,
        configured: true,
        mode: 'SERVICE_ACCOUNT',
        message: data.error?.message || `No se pudo acceder a la carpeta (${res.status}). Verifica que la carpeta esté compartida con ${cfg.clientEmail}.`
      };
    }
    return {
      connected: true,
      configured: true,
      mode: 'SERVICE_ACCOUNT',
      folderName: data.name,
      folderId: data.id,
      serviceAccount: cfg.clientEmail,
      message: `Conectado a la carpeta "${data.name}" en Google Drive.`
    };
  } catch (err) {
    return {
      connected: false,
      configured: true,
      message: err.message || 'Error conectando con Google Drive.'
    };
  }
}

function buildEmbedUrlFromDriveLink(rawUrl) {
  const str = String(rawUrl || '').trim();
  const match = str.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || str.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (match) {
    return {
      driveFileId: match[1],
      embedUrl: `https://drive.google.com/file/d/${match[1]}/preview`,
      viewUrl: `https://drive.google.com/file/d/${match[1]}/view`
    };
  }
  return { driveFileId: null, embedUrl: str, viewUrl: str };
}

async function uploadFileToDrive({ buffer, fileName, mimeType }) {
  const cfg = getDriveConfig();
  if (cfg.mode === 'APPS_SCRIPT') {
    const res = await fetch(cfg.appsScriptUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'upload',
        fileName,
        mimeType: mimeType || 'application/octet-stream',
        base64: buffer.toString('base64')
      })
    });
    const uploaded = await res.json().catch(() => ({}));
    if (!res.ok || !uploaded.ok || !uploaded.id) {
      throw new Error(uploaded.error || `Error subiendo archivo a Google Drive vía Apps Script (HTTP ${res.status}).`);
    }
    return {
      driveFileId: uploaded.id,
      name: uploaded.name || fileName,
      mimeType: uploaded.mimeType || mimeType,
      sizeBytes: Number(uploaded.size) || buffer.length,
      viewUrl: uploaded.viewUrl || `https://drive.google.com/file/d/${uploaded.id}/view`,
      embedUrl: uploaded.embedUrl || `https://drive.google.com/file/d/${uploaded.id}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${uploaded.id}`
    };
  }

  const token = await getAccessToken();
  const boundary = `safelink_drive_${Date.now()}`;

  const metadata = JSON.stringify({
    name: fileName,
    parents: [cfg.folderId]
  });

  const prefix = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${mimeType || 'application/octet-stream'}\r\n\r\n`,
    'utf8'
  );
  const suffix = Buffer.from(`\r\n--${boundary}--`, 'utf8');
  const multipartBody = Buffer.concat([prefix, buffer, suffix]);

  const uploadRes = await fetch(
    `${DRIVE_UPLOAD_URL}?uploadType=multipart&fields=id,name,webViewLink,webContentLink,size,mimeType`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: multipartBody
    }
  );
  const uploaded = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || !uploaded.id) {
    throw new Error(uploaded.error?.message || `Error subiendo archivo a Google Drive (HTTP ${uploadRes.status}).`);
  }

  // Hacer legible por enlace para que los estudiantes puedan reproducir el video o abrir el PDF
  await fetch(`${DRIVE_FILES_URL}/${uploaded.id}/permissions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ role: 'reader', type: 'anyone' })
  }).catch(() => {});

  return {
    driveFileId: uploaded.id,
    name: uploaded.name,
    mimeType: uploaded.mimeType || mimeType,
    sizeBytes: Number(uploaded.size) || buffer.length,
    viewUrl: uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`,
    embedUrl: `https://drive.google.com/file/d/${uploaded.id}/preview`,
    downloadUrl: uploaded.webContentLink || `https://drive.google.com/uc?export=download&id=${uploaded.id}`
  };
}

async function deleteFileFromDrive(driveFileId) {
  const cfg = getDriveConfig();
  if (!driveFileId || !cfg.configured) return false;
  try {
    if (cfg.mode === 'APPS_SCRIPT') {
      const res = await fetch(cfg.appsScriptUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'delete', fileId: driveFileId })
      });
      return res.ok;
    }
    const token = await getAccessToken();
    const res = await fetch(`${DRIVE_FILES_URL}/${encodeURIComponent(driveFileId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.ok;
  } catch {
    return false;
  }
}

module.exports = {
  getDriveConfig,
  saveDriveConfig,
  extractFolderId,
  testDriveConnection,
  uploadFileToDrive,
  deleteFileFromDrive,
  buildEmbedUrlFromDriveLink
};
