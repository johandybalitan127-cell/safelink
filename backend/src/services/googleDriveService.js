/**
 * SafeLink AI - Integración con Google Drive API v3 (Cuenta de Servicio RS256 sin dependencias externas)
 * Variables de entorno requeridas en Railway / .env:
 *   GOOGLE_DRIVE_CLIENT_EMAIL=tu-cuenta@tu-proyecto.iam.gserviceaccount.com
 *   GOOGLE_DRIVE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
 *   GOOGLE_DRIVE_FOLDER_ID=id_de_la_carpeta_compartida_con_la_cuenta_de_servicio
 */

const crypto = require('crypto');

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';

function getDriveConfig() {
  const clientEmail = (process.env.GOOGLE_DRIVE_CLIENT_EMAIL || '').trim();
  const rawKey = (process.env.GOOGLE_DRIVE_PRIVATE_KEY || '').trim();
  const privateKey = rawKey.replace(/\\n/g, '\n');
  const folderId = (process.env.GOOGLE_DRIVE_FOLDER_ID || '').trim();
  return {
    clientEmail,
    privateKey,
    folderId,
    configured: Boolean(clientEmail && privateKey && folderId)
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
      message: 'Pendiente de configurar GOOGLE_DRIVE_CLIENT_EMAIL, GOOGLE_DRIVE_PRIVATE_KEY y GOOGLE_DRIVE_FOLDER_ID en Railway.'
    };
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
        message: data.error?.message || `No se pudo acceder a la carpeta (${res.status}). Verifica que la carpeta esté compartida con ${cfg.clientEmail}.`
      };
    }
    return {
      connected: true,
      configured: true,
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
  if (!driveFileId || !getDriveConfig().configured) return false;
  try {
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
  testDriveConnection,
  uploadFileToDrive,
  deleteFileFromDrive,
  buildEmbedUrlFromDriveLink
};
