import React, { useState, useEffect, useCallback } from 'react';
import {
  Cloud,
  Upload,
  Link as LinkIcon,
  Trash2,
  Edit3,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Lightbulb,
  ClipboardCheck,
  Compass,
  Globe,
  ShieldCheck,
  UserX,
  ExternalLink,
  Plus,
  KeyRound,
  Copy,
  FileJson,
} from 'lucide-react';

function authHeaders(json = true) {
  const token = localStorage.getItem('safelink_token');
  return {
    ...(json ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function Toast({ message }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-slate-900/95 text-white border border-primary/50 shadow-2xl text-xs font-medium">
      {message}
    </div>
  );
}

// ============================================================================
// #7 BIBLIOTECA MULTIMEDIA EDUCATIVA + GOOGLE DRIVE
// ============================================================================
export function AdminMediaLibraryCrud() {
  const [items, setItems] = useState([]);
  const [driveStatus, setDriveStatus] = useState(null);
  const [testingDrive, setTestingDrive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    mediaType: 'VIDEO',
    category: 'Prevención Digital',
    externalUrl: '',
  });
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({});
  const [toast, setToast] = useState('');
  const [showDriveSetup, setShowDriveSetup] = useState(false);
  const [driveSetupMode, setDriveSetupMode] = useState('APPS_SCRIPT'); // 'APPS_SCRIPT' | 'SERVICE_ACCOUNT'
  const [savingDriveCfg, setSavingDriveCfg] = useState(false);
  const [driveCfgForm, setDriveCfgForm] = useState({
    appsScriptUrl: '',
    clientEmail: '',
    privateKey: '',
    folderId: '1aNkHEJsVFVYjk_bLKcnA5gDWB6w5p5QP',
    jsonFileName: '',
  });

  const notify = (m) => { setToast(m); setTimeout(() => setToast(''), 4500); };

  const loadAll = useCallback(async () => {
    try {
      const [mRes, dRes] = await Promise.all([
        fetch('/api/admin-config/media', { headers: authHeaders() }).then((r) => r.json()).catch(() => null),
        fetch('/api/admin-config/drive/status', { headers: authHeaders() }).then((r) => r.json()).catch(() => null),
      ]);
      if (mRes?.success) setItems(mRes.data || []);
      if (dRes?.success && dRes.data) {
        setDriveStatus(dRes.data);
      } else {
        setDriveStatus({
          connected: false,
          configured: false,
          message: dRes?.message || 'Pendiente de configurar credenciales de Google Drive (haz clic en "Configurar Google Drive").',
        });
      }
    } catch {
      setDriveStatus({
        connected: false,
        configured: false,
        message: 'No se pudo consultar el backend. Verifica que el servidor esté en ejecución.',
      });
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleTestDrive = async () => {
    setTestingDrive(true);
    try {
      const res = await fetch('/api/admin-config/drive/status', { headers: authHeaders() });
      const data = await res.json().catch(() => null);
      if (data?.success && data.data) {
        setDriveStatus(data.data);
        notify(data.data.message);
      } else {
        notify(data?.message || 'Error consultando el estado de Google Drive.');
      }
    } finally {
      setTestingDrive(false);
    }
  };

  const handleDriveJsonFile = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed.client_email || !parsed.private_key) {
          notify('El archivo JSON no contiene client_email y private_key de Google Cloud.');
          return;
        }
        setDriveCfgForm((prev) => ({
          ...prev,
          clientEmail: parsed.client_email,
          privateKey: parsed.private_key,
          jsonFileName: picked.name,
        }));
        notify(`Credenciales leídas de ${picked.name}. Ahora comparte tu carpeta con ${parsed.client_email} y pega el link de la carpeta.`);
      } catch {
        notify('Archivo JSON inválido. Selecciona la llave descargada de Google Cloud.');
      }
    };
    reader.readAsText(picked);
  };

  const buildAppsScriptCode = () => {
    const cleanId = (driveCfgForm.folderId.match(/\/folders\/([a-zA-Z0-9_-]{10,})/)?.[1]) || driveCfgForm.folderId.trim() || 'PEGA_AQUI_EL_ID_DE_TU_CARPETA';
    return `const FOLDER_ID = '${cleanId}';

function doGet() {
  try {
    const folder = DriveApp.getFolderById(FOLDER_ID);
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      folderId: folder.getId(),
      folderName: folder.getName()
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents || '{}');
    if (data.action === 'delete' && data.fileId) {
      DriveApp.getFileById(data.fileId).setTrashed(true);
      return ContentService.createTextOutput(JSON.stringify({ ok: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const bytes = Utilities.base64Decode(data.base64);
    const blob = Utilities.newBlob(bytes, data.mimeType || 'application/octet-stream', data.fileName || ('archivo-' + Date.now()));
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      id: file.getId(),
      name: file.getName(),
      mimeType: file.getMimeType(),
      size: file.getSize(),
      viewUrl: 'https://drive.google.com/file/d/' + file.getId() + '/view',
      embedUrl: 'https://drive.google.com/file/d/' + file.getId() + '/preview'
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;
  };

  const handleSaveDriveConfig = async (e) => {
    e.preventDefault();
    setSavingDriveCfg(true);
    try {
      const payload = driveSetupMode === 'APPS_SCRIPT'
        ? {
            appsScriptUrl: driveCfgForm.appsScriptUrl.trim(),
            folderId: driveCfgForm.folderId.trim(),
          }
        : {
            clientEmail: driveCfgForm.clientEmail.trim(),
            privateKey: driveCfgForm.privateKey.trim(),
            folderId: driveCfgForm.folderId.trim(),
          };
      const res = await fetch('/api/admin-config/drive/config', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (data.data) setDriveStatus(data.data);
      notify(data.message || (res.ok ? 'Google Drive conectado.' : 'Error conectando Google Drive.'));
      if (data.success && data.data?.connected) {
        setShowDriveSetup(false);
      }
    } finally {
      setSavingDriveCfg(false);
    }
  };

  const handleCopyRailwayVars = () => {
    if (driveSetupMode === 'APPS_SCRIPT') {
      if (!driveCfgForm.appsScriptUrl.trim()) {
        notify('Primero pega la URL de implementación de Google Apps Script (/exec).');
        return;
      }
      const folderClean = (driveCfgForm.folderId.match(/\/folders\/([a-zA-Z0-9_-]{10,})/)?.[1]) || driveCfgForm.folderId.trim();
      const block = [
        `GOOGLE_DRIVE_APPS_SCRIPT_URL=${driveCfgForm.appsScriptUrl.trim()}`,
        ...(folderClean ? [`GOOGLE_DRIVE_FOLDER_ID=${folderClean}`] : []),
      ].join('\n');
      navigator.clipboard?.writeText(block);
      notify('Variable GOOGLE_DRIVE_APPS_SCRIPT_URL copiada para Railway → Raw Editor.');
      return;
    }
    if (!driveCfgForm.clientEmail || !driveCfgForm.privateKey || !driveCfgForm.folderId) {
      notify('Primero carga el archivo JSON y pega el link/ID de tu carpeta de Drive.');
      return;
    }
    const folderClean = (driveCfgForm.folderId.match(/\/folders\/([a-zA-Z0-9_-]{10,})/)?.[1]) || driveCfgForm.folderId.trim();
    const escapedKey = driveCfgForm.privateKey.trim().replace(/\r?\n/g, '\\n');
    const block = [
      `GOOGLE_DRIVE_CLIENT_EMAIL=${driveCfgForm.clientEmail.trim()}`,
      `GOOGLE_DRIVE_PRIVATE_KEY="${escapedKey}"`,
      `GOOGLE_DRIVE_FOLDER_ID=${folderClean}`,
    ].join('\n');
    navigator.clipboard?.writeText(block);
    notify('Variables copiadas. Pégalas directo en Railway → Variables → Raw Editor.');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('mediaType', form.mediaType);
      fd.append('category', form.category);
      if (form.externalUrl.trim()) fd.append('externalUrl', form.externalUrl.trim());
      if (file) fd.append('file', file);

      const res = await fetch('/api/admin-config/media', {
        method: 'POST',
        headers: authHeaders(false),
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        notify(data.message || 'Recurso guardado.');
        setForm({ title: '', description: '', mediaType: 'VIDEO', category: 'Prevención Digital', externalUrl: '' });
        setFile(null);
        await loadAll();
      } else {
        notify(data.message || 'Error guardando recurso.');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSaveEdit = async (id) => {
    const res = await fetch(`/api/admin-config/media/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(draft),
    });
    if (res.ok) {
      notify('Recurso actualizado.');
      setEditingId(null);
      await loadAll();
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este recurso multimedia? Si fue subido a Google Drive también se borrará de Drive.')) return;
    const res = await fetch(`/api/admin-config/media/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) {
      notify('Recurso eliminado.');
      await loadAll();
    }
  };

  return (
    <div className="space-y-5">
      <Toast message={toast} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
            <Cloud className="w-6 h-6 text-primary" /> Biblioteca Multimedia · Google Drive
          </h1>
          <p className="text-xs text-text-muted">Sube videos MP4, PDFs e infografías directo a Google Drive o vincula enlaces compartidos para la Academia.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDriveSetup((v) => !v)}
            className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-medium hover:opacity-90 inline-flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5" /> {showDriveSetup ? 'Ocultar configuración' : 'Configurar Google Drive'}
          </button>
          <button type="button" onClick={handleTestDrive} disabled={testingDrive} className="px-3.5 py-2 rounded-xl bg-bg-card border border-border-card text-xs text-text-main hover:border-primary inline-flex items-center gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${testingDrive ? 'animate-spin' : ''}`} /> Probar conexión Google Drive
          </button>
        </div>
      </div>

      {/* Estado de conexión a Google Drive */}
      <div className={`p-4 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-3 ${
        driveStatus?.connected
          ? 'bg-emerald-500/10 border-emerald-500/35'
          : 'bg-amber-500/10 border-amber-500/35'
      }`}>
        <div className="flex items-center gap-2.5">
          {driveStatus?.connected
            ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            : <Cloud className="w-5 h-5 text-amber-400 shrink-0" />}
          <div>
            <p className="font-semibold text-text-main">
              {driveStatus?.connected
                ? `Google Drive conectado · Carpeta: ${driveStatus.folderName}`
                : 'Google Drive API pendiente de conexión'}
            </p>
            <p className="text-[11px] text-text-muted">{driveStatus?.message || 'Verificando estado de Google Drive...'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!driveStatus?.connected && (
            <button
              type="button"
              onClick={() => setShowDriveSetup(true)}
              className="text-[11px] px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 font-medium hover:bg-amber-500/30 transition"
            >
              Conectar ahora
            </button>
          )}
          <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-bg-card border border-border-card text-text-muted">
            {driveStatus?.connected ? 'DRIVE API v3 ACTIVO' : 'MODO ENLACES / PENDIENTE'}
          </span>
        </div>
      </div>

      {/* Asistente interactivo de conexión Google Drive (Apps Script SIN Google Cloud o JSON) */}
      {showDriveSetup && (
        <form onSubmit={handleSaveDriveConfig} className="p-5 rounded-2xl bg-bg-card border border-primary/40 space-y-4 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-text-main flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-primary" /> Conectar tu carpeta de Google Drive
              </h2>
              <p className="text-[11px] text-text-muted">
                Usa el modo rápido con Google Apps Script (sin Google Cloud ni verificación MFA) o Cuenta de Servicio JSON.
              </p>
            </div>
            <div className="flex items-center gap-1.5 bg-bg-elevated p-1 rounded-xl border border-border-card text-[11px]">
              <button
                type="button"
                onClick={() => setDriveSetupMode('APPS_SCRIPT')}
                className={`px-3 py-1 rounded-lg font-medium transition ${driveSetupMode === 'APPS_SCRIPT' ? 'bg-primary text-white' : 'text-text-muted hover:text-text-main'}`}
              >
                Rápido (Apps Script · Sin Cloud)
              </button>
              <button
                type="button"
                onClick={() => setDriveSetupMode('SERVICE_ACCOUNT')}
                className={`px-3 py-1 rounded-lg font-medium transition ${driveSetupMode === 'SERVICE_ACCOUNT' ? 'bg-primary text-white' : 'text-text-muted hover:text-text-main'}`}
              >
                Google Cloud JSON
              </button>
            </div>
          </div>

          {driveSetupMode === 'APPS_SCRIPT' ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-bg-elevated/70 border border-border-card space-y-2 text-[11px] text-text-muted">
                <p className="font-semibold text-text-main">Conéctalo en 1 minuto (directo desde tu Google Drive, sin entrar a Google Cloud):</p>
                <ol className="list-decimal pl-4 space-y-1">
                  <li>
                    Abre{' '}
                    <a href="https://script.google.com/home/start" target="_blank" rel="noreferrer" className="text-primary font-semibold hover:underline inline-flex items-center gap-0.5">
                      script.google.com <ExternalLink className="w-3 h-3" />
                    </a>{' '}
                    en el mismo navegador donde tienes Drive abierto → haz clic en <strong>Nuevo proyecto</strong>.
                  </li>
                  <li>Borra el código de ejemplo, pega el código del botón <strong>Copiar código</strong> y guarda (Ctrl+S).</li>
                  <li>Pulsa <strong>Implementar → Nueva implementación → Tipo: Aplicación web → Quién tiene acceso: Cualquier persona → Implementar</strong> (acepta permisos de Drive).</li>
                  <li>Copia la <strong>URL de la aplicación web</strong> (termina en <code>/exec</code>) y pégala abajo.</li>
                </ol>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono text-text-muted">1. ID o link de tu carpeta de Drive</label>
                  <input
                    placeholder="1aNkHEJsVFVYjk_bLKcnA5gDWB6w5p5QP"
                    value={driveCfgForm.folderId}
                    onChange={(e) => setDriveCfgForm({ ...driveCfgForm, folderId: e.target.value })}
                    className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main font-mono"
                  />
                </div>
                <div className="space-y-1 flex flex-col justify-end">
                  <button
                    type="button"
                    onClick={() => { navigator.clipboard?.writeText(buildAppsScriptCode()); notify('Código de Google Apps Script copiado (ya incluye tu carpeta). Pégalo en script.google.com.'); }}
                    className="w-full px-3.5 py-2 rounded-xl bg-primary/20 border border-primary/40 text-xs font-semibold text-primary hover:bg-primary/30 inline-flex items-center justify-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copiar código para Google Apps Script
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-mono text-text-muted">2. Pega aquí la URL de la aplicación web (termina en /exec)</label>
                <input
                  required
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  value={driveCfgForm.appsScriptUrl}
                  onChange={(e) => setDriveCfgForm({ ...driveCfgForm, appsScriptUrl: e.target.value })}
                  className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2.5 text-xs text-text-main font-mono"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="cursor-pointer p-3.5 rounded-xl bg-bg-main border border-dashed border-primary/60 text-xs text-text-main flex items-center gap-2.5 hover:bg-primary/10 transition">
                  <FileJson className="w-5 h-5 text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold truncate">
                      {driveCfgForm.jsonFileName ? `Cargado: ${driveCfgForm.jsonFileName}` : 'Cargar archivo .json de Google Cloud'}
                    </p>
                    <p className="text-[10px] text-text-muted">Extrae automáticamente client_email y private_key</p>
                  </div>
                  <input type="file" accept=".json,application/json" onChange={handleDriveJsonFile} className="hidden" />
                </label>

                <div className="space-y-1">
                  <label className="block text-[11px] font-mono text-text-muted">Link o ID de tu carpeta de Google Drive</label>
                  <input
                    required
                    placeholder="https://drive.google.com/drive/folders/1AbCdEfGh..."
                    value={driveCfgForm.folderId}
                    onChange={(e) => setDriveCfgForm({ ...driveCfgForm, folderId: e.target.value })}
                    className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2.5 text-xs text-text-main"
                  />
                </div>
              </div>

              {driveCfgForm.clientEmail && (
                <div className="p-3 rounded-xl bg-primary/10 border border-primary/30 text-[11px] space-y-1">
                  <p className="font-semibold text-text-main">
                    Recuerda compartir tu carpeta de Google Drive como <span className="text-primary">Editor</span> con este correo:
                  </p>
                  <div className="flex items-center justify-between gap-2 bg-bg-card px-3 py-1.5 rounded-lg border border-border-card font-mono text-xs text-lavender">
                    <span className="truncate">{driveCfgForm.clientEmail}</span>
                    <button
                      type="button"
                      onClick={() => { navigator.clipboard?.writeText(driveCfgForm.clientEmail); notify('Correo de cuenta de servicio copiado.'); }}
                      className="text-[10px] px-2 py-0.5 rounded bg-primary/20 text-primary shrink-0 inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> Copiar
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="GOOGLE_DRIVE_CLIENT_EMAIL (se llena al cargar el JSON)"
                  value={driveCfgForm.clientEmail}
                  onChange={(e) => setDriveCfgForm({ ...driveCfgForm, clientEmail: e.target.value })}
                  className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main font-mono"
                />
                <input
                  required
                  type="password"
                  placeholder="GOOGLE_DRIVE_PRIVATE_KEY (se llena al cargar el JSON)"
                  value={driveCfgForm.privateKey}
                  onChange={(e) => setDriveCfgForm({ ...driveCfgForm, privateKey: e.target.value })}
                  className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main font-mono"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={savingDriveCfg}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-60"
            >
              {savingDriveCfg ? 'Verificando y conectando...' : 'Guardar y conectar Google Drive'}
            </button>
            <button
              type="button"
              onClick={handleCopyRailwayVars}
              className="px-3.5 py-2 rounded-xl bg-bg-elevated border border-border-card text-xs text-text-main hover:border-primary inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5 text-primary" /> Copiar variable para Railway (Raw Editor)
            </button>
          </div>
        </form>
      )}

      {/* Formulario subir a Drive o vincular URL */}
      <form onSubmit={handleCreate} className="p-5 rounded-2xl bg-bg-card border border-border-card space-y-3">
        <h2 className="text-xs font-semibold text-text-main flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-primary" /> Agregar recurso a la biblioteca
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input required placeholder="Título del video o documento" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
          <select value={form.mediaType} onChange={(e) => setForm({ ...form, mediaType: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
            <option value="VIDEO">Video educativo (MP4 / Drive / YouTube)</option>
            <option value="PDF">Documento PDF / Guía</option>
            <option value="IMAGE">Infografía / Imagen</option>
          </select>
          <input placeholder="Categoría (ej. SINPE Móvil, Phishing)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
        </div>
        <input placeholder="Descripción breve (opcional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
          <label className="cursor-pointer px-3.5 py-2.5 rounded-xl bg-bg-main border border-dashed border-primary/50 text-xs text-text-main flex items-center gap-2 hover:bg-primary/10 transition">
            <Upload className="w-4 h-4 text-primary shrink-0" />
            <span className="truncate">{file ? `Archivo: ${file.name}` : 'Subir archivo directo a Google Drive (MP4, PDF, PNG)'}</span>
            <input type="file" accept="video/mp4,application/pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" />
          </label>
          <div className="relative">
            <LinkIcon className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input placeholder="O pega enlace compartido de Google Drive / YouTube..." value={form.externalUrl} onChange={(e) => setForm({ ...form, externalUrl: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-xl pl-9 pr-3 py-2.5 text-xs text-text-main" />
          </div>
        </div>
        <button type="submit" disabled={uploading} className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium disabled:opacity-60">
          {uploading ? 'Subiendo...' : 'Guardar recurso multimedia'}
        </button>
      </form>

      {/* Lista de recursos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => {
          const isEdit = editingId === item.id;
          return (
            <div key={item.id} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2.5">
              {isEdit ? (
                <div className="space-y-2">
                  <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  <input value={draft.description || ''} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingId(null)} className="px-2.5 py-1 rounded-lg border border-border-card text-xs text-text-muted">Cancelar</button>
                    <button type="button" onClick={() => handleSaveEdit(item.id)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs">Guardar</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-1.5 mb-1">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/15 text-primary">{item.mediaType}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-bg-main text-text-muted">{item.source}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-bg-main text-text-muted">{item.category}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-text-main">{item.title}</h3>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <a href={item.url} target="_blank" rel="noreferrer" title="Abrir recurso" className="p-1.5 rounded-lg border border-border-card text-primary hover:border-primary"><ExternalLink className="w-3.5 h-3.5" /></a>
                      <button type="button" onClick={() => { setEditingId(item.id); setDraft({ title: item.title, description: item.description, category: item.category }); }} className="p-1.5 rounded-lg border border-border-card text-text-main hover:border-primary"><Edit3 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => handleDelete(item.id)} className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  {item.description && <p className="text-xs text-text-muted">{item.description}</p>}
                  <p className="text-[10px] font-mono text-text-muted truncate">{item.embedUrl || item.url}</p>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// #6 GESTIÓN DE SOLICITUDES DE BAJA (LEY N.° 8968)
// ============================================================================
export function AdminDeletionRequestsCrud() {
  const [requests, setRequests] = useState([]);
  const [notesMap, setNotesMap] = useState({});
  const [toast, setToast] = useState('');

  const notify = (m) => { setToast(m); setTimeout(() => setToast(''), 4000); };

  const load = useCallback(async () => {
    const res = await fetch('/api/governance/data-deletion-requests', { headers: authHeaders() });
    const data = await res.json().catch(() => ({}));
    if (data.success) setRequests(data.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleResolve = async (id, status) => {
    const res = await fetch(`/api/admin-config/data-deletion-requests/${id}/resolve`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status, notes: notesMap[id] || '' }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      notify(`Solicitud #${id} marcada como ${status}.`);
      await load();
    } else {
      notify(data.message || 'Error procesando solicitud.');
    }
  };

  return (
    <div className="space-y-5">
      <Toast message={toast} />
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
            <UserX className="w-6 h-6 text-primary" /> Solicitudes de Baja · Ley N.° 8968
          </h1>
          <p className="text-xs text-text-muted">Aprueba o rechaza solicitudes ciudadanas de supresión de datos con registro de auditoría.</p>
        </div>
        <button type="button" onClick={load} className="px-3 py-2 rounded-xl bg-bg-card border border-border-card text-xs text-text-main inline-flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Actualizar
        </button>
      </div>

      {requests.length === 0 ? (
        <div className="p-8 rounded-2xl bg-bg-card border border-border-card text-center text-xs text-text-muted">
          No hay solicitudes de baja de datos registradas actualmente.
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => {
            const st = r.resolution?.status || 'PENDIENTE';
            return (
              <div key={r.id} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-text-main">{r.user?.fullName || 'Usuario'} ({r.user?.email || 'N/A'})</p>
                    <p className="text-[11px] font-mono text-text-muted">Solicitud #{r.id} · {new Date(r.createdAt).toLocaleString('es-CR')}</p>
                  </div>
                  <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full ${
                    st === 'APROBADA' ? 'bg-emerald-500/15 text-emerald-400' : st === 'RECHAZADA' ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-400'
                  }`}>{st}</span>
                </div>
                {r.resolution?.notes && <p className="text-xs text-text-muted">Resolución previa: {r.resolution.notes}</p>}
                <div className="flex flex-wrap gap-2">
                  <input
                    placeholder="Notas de resolución / auditoría Ley 8968..."
                    value={notesMap[r.id] || ''}
                    onChange={(e) => setNotesMap((prev) => ({ ...prev, [r.id]: e.target.value }))}
                    className="flex-1 min-w-[200px] bg-bg-input border border-border-card rounded-xl px-3 py-1.5 text-xs text-text-main"
                  />
                  <button type="button" onClick={() => handleResolve(r.id, 'APROBADA')} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-medium inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Aprobar baja
                  </button>
                  <button type="button" onClick={() => handleResolve(r.id, 'RECHAZADA')} className="px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> Rechazar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// #5 CONSEJOS DE SEGURIDAD DEL DÍA Y AVISOS GLOBALES
// ============================================================================
export function AdminDailyTipsCrud() {
  const [tips, setTips] = useState([]);
  const [form, setForm] = useState({ title: '', message: '', category: 'SINPE Móvil', priority: 'ALTA' });
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({});
  const [toast, setToast] = useState('');

  const notify = (m) => { setToast(m); setTimeout(() => setToast(''), 4000); };

  const load = useCallback(async () => {
    const res = await fetch('/api/admin-config/daily-tips', { headers: authHeaders() });
    const data = await res.json().catch(() => ({}));
    if (data.success) setTips(data.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin-config/daily-tips', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(form),
    });
    if (res.ok) {
      notify('Consejo publicado y activo en el Dashboard de usuarios.');
      setForm({ title: '', message: '', category: 'SINPE Móvil', priority: 'ALTA' });
      await load();
    }
  };

  const handleSave = async (id, bodyObj) => {
    const res = await fetch(`/api/admin-config/daily-tips/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(bodyObj),
    });
    if (res.ok) {
      notify('Consejo actualizado.');
      setEditingId(null);
      await load();
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este consejo del día?')) return;
    const res = await fetch(`/api/admin-config/daily-tips/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) {
      notify('Consejo eliminado.');
      await load();
    }
  };

  return (
    <div className="space-y-5">
      <Toast message={toast} />
      <div>
        <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
          <Lightbulb className="w-6 h-6 text-primary" /> Consejos del Día y Avisos Globales
        </h1>
        <p className="text-xs text-text-muted">El consejo activo más reciente se muestra automáticamente en el Dashboard de todos los usuarios.</p>
      </div>

      <form onSubmit={handleCreate} className="p-5 rounded-2xl bg-bg-card border border-border-card space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input required placeholder="Título del consejo" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
          <input placeholder="Categoría (ej. WhatsApp, SINPE)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
            <option value="ALTA">Prioridad Alta</option>
            <option value="MEDIA">Prioridad Media</option>
            <option value="BAJA">Prioridad Baja</option>
          </select>
        </div>
        <textarea required rows={2} placeholder="Mensaje preventivo para los usuarios..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium">Publicar consejo</button>
      </form>

      <div className="space-y-2.5">
        {tips.map((t) => {
          const isEdit = editingId === t.id;
          return (
            <div key={t.id} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2">
              {isEdit ? (
                <div className="space-y-2">
                  <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  <textarea rows={2} value={draft.message} onChange={(e) => setDraft({ ...draft, message: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingId(null)} className="px-2.5 py-1 rounded-lg border border-border-card text-xs text-text-muted">Cancelar</button>
                    <button type="button" onClick={() => handleSave(t.id, draft)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs">Guardar</button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${t.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-bg-main text-text-muted'}`}>
                        {t.isActive ? 'ACTIVO' : 'INACTIVO'}
                      </span>
                      <span className="text-[10px] font-mono text-primary">{t.category} · {t.priority}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-text-main">{t.title}</h3>
                    <p className="text-xs text-text-muted mt-0.5">{t.message}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button type="button" onClick={() => handleSave(t.id, { isActive: !t.isActive })} className="px-2.5 py-1 rounded-lg border border-border-card text-[11px] text-text-main hover:border-primary">
                      {t.isActive ? 'Pausar' : 'Activar'}
                    </button>
                    <button type="button" onClick={() => { setEditingId(t.id); setDraft({ title: t.title, message: t.message }); }} className="p-1.5 rounded-lg border border-border-card text-text-main hover:border-primary"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => handleDelete(t.id)} className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// #4 POLÍTICAS DE GOBERNANZA Y PRIVACIDAD (CRUD COMPLETO)
// ============================================================================
export function AdminPoliciesCrud() {
  const [policies, setPolicies] = useState([]);
  const [form, setForm] = useState({ version: 'v1.2', title: '', content: '' });
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({});
  const [toast, setToast] = useState('');

  const notify = (m) => { setToast(m); setTimeout(() => setToast(''), 4000); };

  const load = useCallback(async () => {
    const res = await fetch('/api/governance/policies', { headers: authHeaders() });
    const data = await res.json().catch(() => ({}));
    if (data.success) setPolicies(data.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/governance/policies', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      notify('Política creada en borrador.');
      setForm({ version: 'v1.3', title: '', content: '' });
      await load();
    } else {
      notify(data.message || 'Error creando política.');
    }
  };

  const handleSave = async (id) => {
    const res = await fetch(`/api/governance/policies/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(draft),
    });
    if (res.ok) {
      notify('Política actualizada.');
      setEditingId(null);
      await load();
    }
  };

  const handlePublish = async (id) => {
    const res = await fetch(`/api/governance/policies/${id}/publish`, { method: 'PATCH', headers: authHeaders() });
    if (res.ok) {
      notify('Política publicada oficialmente.');
      await load();
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta política de gobernanza?')) return;
    const res = await fetch(`/api/governance/policies/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) {
      notify('Política eliminada.');
      await load();
    }
  };

  return (
    <div className="space-y-5">
      <Toast message={toast} />
      <div>
        <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
          <ClipboardCheck className="w-6 h-6 text-primary" /> Políticas de Gobernanza · Ley N.° 8968 (CRUD)
        </h1>
        <p className="text-xs text-text-muted">Crea, edita, publica o elimina versiones de políticas de privacidad y gobernanza de SafeLink AI.</p>
      </div>

      <form onSubmit={handleCreate} className="p-5 rounded-2xl bg-bg-card border border-border-card space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input required minLength={2} placeholder="Versión (ej. v1.2)" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
          <input required minLength={4} placeholder="Título de la política" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="md:col-span-3 bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
        </div>
        <textarea required minLength={10} rows={3} placeholder="Contenido completo de la política..." value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium">Crear política</button>
      </form>

      <div className="space-y-3">
        {policies.map((p) => {
          const isEdit = editingId === p.id;
          const isPub = p.isPublished || p.status === 'PUBLICADA';
          return (
            <div key={p.id} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2">
              {isEdit ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 gap-2">
                    <input value={draft.version} onChange={(e) => setDraft({ ...draft, version: e.target.value })} className="bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                    <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="col-span-3 bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  </div>
                  <textarea rows={3} value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingId(null)} className="px-2.5 py-1 rounded-lg border border-border-card text-xs text-text-muted">Cancelar</button>
                    <button type="button" onClick={() => handleSave(p.id)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs">Guardar</button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/15 text-primary">{p.version}</span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${isPub ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>
                        {isPub ? 'PUBLICADA' : 'BORRADOR'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-text-main">{p.title}</h3>
                    <p className="text-xs text-text-muted mt-1">{p.content}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    {!isPub && (
                      <button type="button" onClick={() => handlePublish(p.id)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-medium">Publicar</button>
                    )}
                    <button type="button" onClick={() => { setEditingId(p.id); setDraft({ version: p.version, title: p.title, content: p.content }); }} className="p-1.5 rounded-lg border border-border-card text-text-main hover:border-primary"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => handleDelete(p.id)} className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// #3 BANCO DE ESCENARIOS DE SAFECOACH (SIMULADOR DE ESTAFAS)
// ============================================================================
export function AdminCoachScenariosCrud() {
  const [scenarios, setScenarios] = useState([]);
  const [form, setForm] = useState({
    title: '',
    category: 'SINPE_MOVIL',
    difficulty: 'BASICO',
    channel: 'WHATSAPP',
    messagePrompt: '',
    redFlags: '',
    safeAction: '',
  });
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({});
  const [toast, setToast] = useState('');

  const notify = (m) => { setToast(m); setTimeout(() => setToast(''), 4000); };

  const load = useCallback(async () => {
    const res = await fetch('/api/admin-config/coach-scenarios', { headers: authHeaders() });
    const data = await res.json().catch(() => ({}));
    if (data.success) setScenarios(data.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin-config/coach-scenarios', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(form),
    });
    if (res.ok) {
      notify('Escenario agregado a SafeCoach.');
      setForm({ title: '', category: 'SINPE_MOVIL', difficulty: 'BASICO', channel: 'WHATSAPP', messagePrompt: '', redFlags: '', safeAction: '' });
      await load();
    }
  };

  const handleSave = async (id, bodyObj) => {
    const res = await fetch(`/api/admin-config/coach-scenarios/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(bodyObj),
    });
    if (res.ok) {
      notify('Escenario actualizado.');
      setEditingId(null);
      await load();
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este escenario de simulación?')) return;
    const res = await fetch(`/api/admin-config/coach-scenarios/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) {
      notify('Escenario eliminado.');
      await load();
    }
  };

  return (
    <div className="space-y-5">
      <Toast message={toast} />
      <div>
        <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
          <Compass className="w-6 h-6 text-primary" /> Simulaciones de SafeCoach (CRUD)
        </h1>
        <p className="text-xs text-text-muted">Administra los casos prácticos reales con los que los usuarios entrenan en el agente SafeCoach.</p>
      </div>

      <form onSubmit={handleCreate} className="p-5 rounded-2xl bg-bg-card border border-border-card space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input required placeholder="Título del escenario" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
            <option value="SINPE_MOVIL">SINPE Móvil</option>
            <option value="PHISHING_BANCARIO">Phishing Bancario</option>
            <option value="LLAMADA_CARCELARIA">Llamada Carcelaria</option>
            <option value="ESTAFA_HACIENDA">Estafa Hacienda</option>
            <option value="FALSA_OFERTA">Falsa Oferta Laboral</option>
          </select>
          <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
            <option value="WHATSAPP">WhatsApp</option>
            <option value="SMS">SMS</option>
            <option value="LLAMADA">Llamada</option>
            <option value="CORREO">Correo</option>
          </select>
        </div>
        <textarea required rows={2} placeholder="Mensaje o situación simulada de estafa..." value={form.messagePrompt} onChange={(e) => setForm({ ...form, messagePrompt: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <textarea rows={2} placeholder="Señales de alerta (una por línea)" value={form.redFlags} onChange={(e) => setForm({ ...form, redFlags: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
          <textarea rows={2} placeholder="Acción segura recomendada..." value={form.safeAction} onChange={(e) => setForm({ ...form, safeAction: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium">Agregar escenario</button>
      </form>

      <div className="space-y-3">
        {scenarios.map((s) => {
          const isEdit = editingId === s.id;
          return (
            <div key={s.id} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2">
              {isEdit ? (
                <div className="space-y-2">
                  <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  <textarea rows={2} value={draft.messagePrompt} onChange={(e) => setDraft({ ...draft, messagePrompt: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  <input value={draft.safeAction || ''} onChange={(e) => setDraft({ ...draft, safeAction: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingId(null)} className="px-2.5 py-1 rounded-lg border border-border-card text-xs text-text-muted">Cancelar</button>
                    <button type="button" onClick={() => handleSave(s.id, draft)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs">Guardar</button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex gap-1.5 mb-1">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/15 text-primary">{s.category}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-bg-main text-text-muted">{s.channel}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-text-main">{s.title}</h3>
                    <p className="text-xs text-text-muted mt-1 italic">“{s.messagePrompt}”</p>
                    {s.safeAction && <p className="text-[11px] text-emerald-400 mt-1">Acción segura: {s.safeAction}</p>}
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button type="button" onClick={() => { setEditingId(s.id); setDraft({ title: s.title, messagePrompt: s.messagePrompt, safeAction: s.safeAction }); }} className="p-1.5 rounded-lg border border-border-card text-text-main hover:border-primary"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => handleDelete(s.id)} className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// #2 LISTA BLANCA DE DOMINIOS OFICIALES + GESTIÓN DE AGENTES IA
// ============================================================================
export function AdminDomainsAndAgentsCrud() {
  const [domains, setDomains] = useState([]);
  const [agents, setAgents] = useState([]);
  const [domForm, setDomForm] = useState({ domain: '', entityName: '', category: 'BANCA' });
  const [toast, setToast] = useState('');

  const notify = (m) => { setToast(m); setTimeout(() => setToast(''), 4000); };

  const load = useCallback(async () => {
    const [dRes, aRes] = await Promise.all([
      fetch('/api/admin-config/trusted-domains', { headers: authHeaders() }).then((r) => r.json()).catch(() => ({})),
      fetch('/api/agents/status', { headers: authHeaders() }).then((r) => r.json()).catch(() => ({})),
    ]);
    if (dRes?.success) setDomains(dRes.data || []);
    if (aRes?.success) setAgents(aRes.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAddDomain = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin-config/trusted-domains', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(domForm),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      notify('Dominio agregado a la lista blanca activa de LinkGuard.');
      setDomForm({ domain: '', entityName: '', category: 'BANCA' });
      await load();
    } else {
      notify(data.message || 'Error agregando dominio.');
    }
  };

  const handleToggleDomain = async (d) => {
    const res = await fetch(`/api/admin-config/trusted-domains/${d.id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ isActive: !d.isActive }),
    });
    if (res.ok) { notify('Estado de dominio actualizado.'); await load(); }
  };

  const handleDeleteDomain = async (id) => {
    if (!window.confirm('¿Quitar este dominio de la lista blanca?')) return;
    const res = await fetch(`/api/admin-config/trusted-domains/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) { notify('Dominio eliminado.'); await load(); }
  };

  const handleToggleAgent = async (ag) => {
    const nextStatus = ag.status === 'ACTIVO' ? 'PAUSADO' : 'ACTIVO';
    const res = await fetch(`/api/admin-config/agents/${ag.id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) { notify(`${ag.name} cambiado a ${nextStatus}.`); await load(); }
  };

  return (
    <div className="space-y-6">
      <Toast message={toast} />
      <div>
        <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
          <Globe className="w-6 h-6 text-primary" /> Dominios Oficiales y Agentes IA (CRUD)
        </h1>
        <p className="text-xs text-text-muted">Administra los dominios oficiales de Costa Rica en los que confía LinkGuard y controla el estado de los 9 agentes de IA.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Lista blanca de dominios */}
        <div className="space-y-4">
          <form onSubmit={handleAddDomain} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2.5">
            <h2 className="text-xs font-semibold text-text-main">+ Agregar dominio oficial verificado</h2>
            <input required placeholder="Dominio exacto (ej. bancobcr.com o hacienda.go.cr)" value={domForm.domain} onChange={(e) => setDomForm({ ...domForm, domain: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Entidad (ej. Banco BCR)" value={domForm.entityName} onChange={(e) => setDomForm({ ...domForm, entityName: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
              <select value={domForm.category} onChange={(e) => setDomForm({ ...domForm, category: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
                <option value="BANCA">Banca</option>
                <option value="GOBIERNO">Gobierno</option>
                <option value="SERVICIOS">Servicios</option>
                <option value="COMERCIO">Comercio verificado</option>
              </select>
            </div>
            <button type="submit" className="w-full py-2 rounded-xl bg-primary text-white text-xs font-medium">Agregar a lista blanca</button>
          </form>

          <div className="space-y-2">
            {domains.map((d) => (
              <div key={d.id} className="p-3 rounded-xl bg-bg-card border border-border-card flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-mono font-semibold text-text-main truncate">{d.domain}</p>
                  <p className="text-[11px] text-text-muted">{d.entityName} · {d.category}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button type="button" onClick={() => handleToggleDomain(d)} className={`px-2 py-1 rounded-lg text-[10px] font-mono ${d.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-bg-main text-text-muted'}`}>
                    {d.isActive ? 'ACTIVO' : 'INACTIVO'}
                  </button>
                  <button type="button" onClick={() => handleDeleteDomain(d.id)} className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Control de los 9 Agentes IA */}
        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Control de los {agents.length} Agentes de IA
          </h2>
          <div className="space-y-2">
            {agents.map((ag) => (
              <div key={ag.id} className="p-3.5 rounded-xl bg-bg-card border border-border-card flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-text-main">{ag.name}</p>
                  <p className="text-[11px] text-text-muted line-clamp-2">{ag.role}</p>
                  <span className="text-[10px] font-mono text-primary">{ag.model}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleAgent(ag)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-mono shrink-0 transition ${
                    ag.status === 'ACTIVO'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-amber-500/15 hover:text-amber-400'
                      : 'bg-amber-500/15 text-amber-400 border border-amber-500/30 hover:bg-emerald-500/15 hover:text-emerald-400'
                  }`}
                >
                  {ag.status}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
