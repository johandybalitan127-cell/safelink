import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  RefreshCw,
  BellRing,
  FolderKanban,
  Flag,
  Search,
  ShieldAlert,
} from 'lucide-react';

function authHeaders() {
  const token = localStorage.getItem('safelink_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ============================================================================
// CRUD #1: GESTIÓN DE USUARIOS (ROLE_ADMIN)
// ============================================================================
export function AdminUsersCrud() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phoneNumber: '',
    role: 'ROLE_USER',
  });
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/governance/users', { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setUsers(data.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/governance/users', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(newForm),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      notify('Usuario creado correctamente.');
      setShowNew(false);
      setNewForm({ fullName: '', email: '', password: '', phoneNumber: '', role: 'ROLE_USER' });
      await loadUsers();
    } else {
      notify(data.errors?.[0]?.message || data.message || 'No se pudo crear el usuario.');
    }
  };

  const handleSaveEdit = async (id) => {
    const res = await fetch(`/api/governance/users/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({
        fullName: editDraft.fullName,
        phoneNumber: editDraft.phoneNumber,
        role: editDraft.role,
        isActive: Boolean(editDraft.isActive),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      notify('Usuario actualizado.');
      setEditingId(null);
      await loadUsers();
    } else {
      notify(data.message || 'Error actualizando usuario.');
    }
  };

  const handleDelete = async (id, email) => {
    if (!window.confirm(`¿Eliminar definitivamente la cuenta ${email}?`)) return;
    const res = await fetch(`/api/governance/users/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      notify('Usuario eliminado.');
      await loadUsers();
    } else {
      notify(data.message || 'No se pudo eliminar el usuario.');
    }
  };

  const filtered = users.filter((u) => {
    const matchesSearch =
      !search.trim() ||
      u.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase());
    const matchesRole = !roleFilter || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" /> Gestión de Usuarios (CRUD)
          </h1>
          <p className="text-xs text-text-muted">Crea, edita roles, activa/desactiva o elimina cuentas de la plataforma.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={loadUsers} className="px-3 py-2 rounded-xl bg-bg-card border border-border-card text-xs text-text-main inline-flex items-center gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Actualizar
          </button>
          <button type="button" onClick={() => setShowNew((v) => !v)} className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Nuevo usuario
          </button>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-slate-900/95 text-white border border-primary/50 shadow-2xl text-xs font-medium">
          {toast}
        </div>
      )}

      {showNew && (
        <form onSubmit={handleCreate} className="p-5 rounded-2xl bg-bg-card border border-primary/35 grid grid-cols-1 md:grid-cols-2 gap-3">
          <input required minLength={3} placeholder="Nombre completo" value={newForm.fullName} onChange={(e) => setNewForm({ ...newForm, fullName: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3.5 py-2.5 text-xs text-text-main" />
          <input required type="email" placeholder="Correo electrónico" value={newForm.email} onChange={(e) => setNewForm({ ...newForm, email: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3.5 py-2.5 text-xs text-text-main" />
          <input required type="password" minLength={8} placeholder="Contraseña segura (Mayús, número y signo, ej: SafeLink2026!)" value={newForm.password} onChange={(e) => setNewForm({ ...newForm, password: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3.5 py-2.5 text-xs text-text-main" />
          <input placeholder="Teléfono (ej. +506 8888-0000)" value={newForm.phoneNumber} onChange={(e) => setNewForm({ ...newForm, phoneNumber: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3.5 py-2.5 text-xs text-text-main" />
          <select value={newForm.role} onChange={(e) => setNewForm({ ...newForm, role: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3.5 py-2.5 text-xs text-text-main">
            <option value="ROLE_USER">Usuario (Ciudadano)</option>
            <option value="ROLE_ADMIN">Administrador</option>
            <option value="ROLE_SECURITY_ANALYST">Analista de Seguridad</option>
            <option value="ROLE_AUDITOR">Auditor</option>
          </select>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setShowNew(false)} className="px-3.5 py-2 rounded-xl border border-border-card text-xs text-text-muted">Cancelar</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium">Crear usuario</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nombre o correo..." className="w-full bg-bg-card border border-border-card rounded-xl pl-9 pr-3 py-2 text-xs text-text-main" />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="bg-bg-card border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
          <option value="">Todos los roles ({users.length})</option>
          <option value="ROLE_ADMIN">Administradores</option>
          <option value="ROLE_USER">Usuarios</option>
          <option value="ROLE_SECURITY_ANALYST">Analistas</option>
          <option value="ROLE_AUDITOR">Auditores</option>
        </select>
      </div>

      <div className="rounded-2xl bg-bg-card border border-border-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border-card text-[11px] uppercase text-text-muted">
            <tr>
              <th className="p-3.5">Nombre</th>
              <th className="p-3.5">Correo</th>
              <th className="p-3.5">Teléfono</th>
              <th className="p-3.5">Rol</th>
              <th className="p-3.5">Estado</th>
              <th className="p-3.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-card">
            {filtered.map((u) => {
              const isEdit = editingId === u.id;
              return (
                <tr key={u.id}>
                  <td className="p-3.5 font-medium text-text-main">
                    {isEdit ? (
                      <input value={editDraft.fullName} onChange={(e) => setEditDraft({ ...editDraft, fullName: e.target.value })} className="bg-bg-input border border-border-card rounded-lg px-2 py-1 text-xs w-full" />
                    ) : u.fullName}
                  </td>
                  <td className="p-3.5 text-text-muted font-mono">{u.email}</td>
                  <td className="p-3.5 text-text-muted">
                    {isEdit ? (
                      <input value={editDraft.phoneNumber || ''} onChange={(e) => setEditDraft({ ...editDraft, phoneNumber: e.target.value })} className="bg-bg-input border border-border-card rounded-lg px-2 py-1 text-xs w-full" />
                    ) : (u.phoneNumber || '—')}
                  </td>
                  <td className="p-3.5">
                    {isEdit ? (
                      <select value={editDraft.role} onChange={(e) => setEditDraft({ ...editDraft, role: e.target.value })} className="bg-bg-input border border-border-card rounded-lg px-2 py-1 text-xs">
                        <option value="ROLE_USER">USER</option>
                        <option value="ROLE_ADMIN">ADMIN</option>
                        <option value="ROLE_SECURITY_ANALYST">ANALYST</option>
                        <option value="ROLE_AUDITOR">AUDITOR</option>
                      </select>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary font-mono text-[10px]">
                        {(u.role || 'ROLE_USER').replace('ROLE_', '')}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5">
                    {isEdit ? (
                      <select value={String(editDraft.isActive)} onChange={(e) => setEditDraft({ ...editDraft, isActive: e.target.value === 'true' })} className="bg-bg-input border border-border-card rounded-lg px-2 py-1 text-xs">
                        <option value="true">Activo</option>
                        <option value="false">Inactivo</option>
                      </select>
                    ) : (
                      <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] ${u.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'}`}>
                        {u.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                    {isEdit ? (
                      <>
                        <button type="button" onClick={() => handleSaveEdit(u.id)} className="p-1.5 rounded-lg bg-emerald-600 text-white"><Check className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => setEditingId(null)} className="p-1.5 rounded-lg border border-border-card text-text-muted"><X className="w-3.5 h-3.5" /></button>
                      </>
                    ) : (
                      <>
                        <button type="button" onClick={() => { setEditingId(u.id); setEditDraft({ ...u }); }} className="p-1.5 rounded-lg border border-border-card text-text-main hover:border-primary"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => handleDelete(u.id, u.email)} className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// CRUD #3: ALERTAS COMUNITARIAS E INDICADORES IoC (ROLE_ADMIN)
// ============================================================================
export function AdminThreatsCrud() {
  const [alerts, setAlerts] = useState([]);
  const [iocs, setIocs] = useState([]);
  const [alertForm, setAlertForm] = useState({
    title: '',
    category: 'PHISHING_BANCARIO',
    description: '',
    severity: 'CRITICA',
    recommendedAction: 'No abrir enlaces ni entregar códigos; verificar por canales oficiales.',
  });
  const [iocForm, setIocForm] = useState({ iocType: 'DOMAIN', value: '', threatCategory: 'PHISHING', riskLevel: 'ALTO' });
  const [editingAlertId, setEditingAlertId] = useState(null);
  const [alertDraft, setAlertDraft] = useState({});
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadData = useCallback(async () => {
    const res = await fetch('/api/agents/threat-intel/overview', { headers: authHeaders() });
    const data = await res.json().catch(() => ({}));
    if (data.success) {
      setAlerts(data.data?.alerts || []);
      setIocs(data.data?.iocs || []);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/agents/threat-intel/alerts', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(alertForm),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      notify('Alerta comunitaria publicada.');
      setAlertForm({
        title: '',
        category: 'PHISHING_BANCARIO',
        description: '',
        severity: 'CRITICA',
        recommendedAction: 'No abrir enlaces ni entregar códigos; verificar por canales oficiales.',
      });
      await loadData();
    } else {
      notify(data.message || 'Error publicando alerta.');
    }
  };

  const handleSaveAlert = async (id) => {
    const res = await fetch(`/api/agents/threat-intel/alerts/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(alertDraft),
    });
    if (res.ok) {
      notify('Alerta actualizada.');
      setEditingAlertId(null);
      await loadData();
    }
  };

  const handleDeleteAlert = async (id) => {
    if (!window.confirm('¿Eliminar esta alerta comunitaria?')) return;
    const res = await fetch(`/api/agents/threat-intel/alerts/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) {
      notify('Alerta eliminada.');
      await loadData();
    }
  };

  const handleCreateIoc = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/agents/threat-intel/iocs', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(iocForm),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      notify('Indicador IoC registrado.');
      setIocForm({ iocType: 'DOMAIN', value: '', threatCategory: 'PHISHING', riskLevel: 'ALTO' });
      await loadData();
    } else {
      notify(data.message || 'Error registrando IoC.');
    }
  };

  const handleDeleteIoc = async (id) => {
    if (!window.confirm('¿Eliminar este indicador IoC?')) return;
    const res = await fetch(`/api/agents/threat-intel/iocs/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) {
      notify('Indicador IoC eliminado.');
      await loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
            <BellRing className="w-6 h-6 text-primary" /> Gestión de Amenazas e IoCs (CRUD)
          </h1>
          <p className="text-xs text-text-muted">Publica, edita o elimina alertas comunitarias e indicadores maliciosos en Costa Rica.</p>
        </div>
        <button type="button" onClick={loadData} className="px-3 py-2 rounded-xl bg-bg-card border border-border-card text-xs text-text-main inline-flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Actualizar
        </button>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-slate-900/95 text-white border border-primary/50 shadow-2xl text-xs font-medium">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Alertas comunitarias */}
        <div className="space-y-4">
          <form onSubmit={handleCreateAlert} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2.5">
            <h2 className="text-xs font-semibold text-text-main">+ Nueva alerta comunitaria</h2>
            <input required minLength={5} placeholder="Título de la alerta (ej. Campaña SMS falsa Correos CR)" value={alertForm.title} onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
            <textarea required minLength={10} rows={2} placeholder="Descripción y recomendación preventiva..." value={alertForm.description} onChange={(e) => setAlertForm({ ...alertForm, description: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
            <div className="grid grid-cols-2 gap-2">
              <select value={alertForm.category} onChange={(e) => setAlertForm({ ...alertForm, category: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
                <option value="PHISHING_BANCARIO">Phishing bancario</option>
                <option value="SINPE_MOVIL">SINPE Móvil</option>
                <option value="LLAMADA_CARCELARIA">Llamada carcelaria</option>
                <option value="FALSA_OFERTA">Falsa oferta</option>
                <option value="ESTAFA_HACIENDA">Estafa Hacienda</option>
              </select>
              <select value={alertForm.severity} onChange={(e) => setAlertForm({ ...alertForm, severity: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
                <option value="CRITICA">Crítica</option>
                <option value="MODERADA">Moderada</option>
                <option value="INFORMATIVA">Informativa</option>
              </select>
            </div>
            <input required minLength={5} value={alertForm.recommendedAction} onChange={(e) => setAlertForm({ ...alertForm, recommendedAction: e.target.value })} placeholder="Acción recomendada" className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
            <button type="submit" className="w-full py-2 rounded-xl bg-primary text-white text-xs font-medium">Publicar alerta</button>
          </form>

          <div className="space-y-2.5">
            {alerts.map((a) => {
              const isEdit = editingAlertId === a.id;
              return (
                <div key={a.id} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2">
                  {isEdit ? (
                    <div className="space-y-2">
                      <input value={alertDraft.title} onChange={(e) => setAlertDraft({ ...alertDraft, title: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                      <textarea rows={2} value={alertDraft.description} onChange={(e) => setAlertDraft({ ...alertDraft, description: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setEditingAlertId(null)} className="px-2.5 py-1 rounded-lg border border-border-card text-xs text-text-muted">Cancelar</button>
                        <button type="button" onClick={() => handleSaveAlert(a.id)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs">Guardar</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-red-500/15 text-red-400">{a.severity}</span>
                          <h3 className="text-xs font-semibold text-text-main mt-1">{a.title}</h3>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <button type="button" onClick={() => { setEditingAlertId(a.id); setAlertDraft({ title: a.title, description: a.description, severity: a.severity }); }} className="p-1.5 rounded-lg border border-border-card text-text-main hover:border-primary"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => handleDeleteAlert(a.id)} className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      <p className="text-xs text-text-muted">{a.description}</p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Indicadores de Compromiso (IoCs) */}
        <div className="space-y-4">
          <form onSubmit={handleCreateIoc} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2.5">
            <h2 className="text-xs font-semibold text-text-main flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-primary" /> + Registrar indicador malicioso (IoC)
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <select value={iocForm.iocType} onChange={(e) => setIocForm({ ...iocForm, iocType: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
                <option value="DOMAIN">Dominio</option>
                <option value="URL">URL</option>
                <option value="PHONE">Teléfono</option>
                <option value="EMAIL">Correo</option>
              </select>
              <select value={iocForm.riskLevel} onChange={(e) => setIocForm({ ...iocForm, riskLevel: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
                <option value="CRITICO">Crítico</option>
                <option value="ALTO">Alto</option>
                <option value="MEDIO">Medio</option>
              </select>
            </div>
            <input required placeholder="Valor (ej. bac-actualizar-cr.xyz o +506 7000-0000)" value={iocForm.value} onChange={(e) => setIocForm({ ...iocForm, value: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
            <button type="submit" className="w-full py-2 rounded-xl bg-primary text-white text-xs font-medium">Agregar IoC</button>
          </form>

          <div className="space-y-2">
            {iocs.map((ioc) => (
              <div key={ioc.id} className="p-3.5 rounded-xl bg-bg-card border border-border-card flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="text-[10px] font-mono text-primary">{ioc.iocType} · {ioc.riskLevel}</span>
                  <p className="font-mono text-text-main truncate">{ioc.value}</p>
                </div>
                <button type="button" onClick={() => handleDeleteIoc(ioc.id)} className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// CRUD #4B: BASE DE CONOCIMIENTO RAG (ROLE_ADMIN)
// ============================================================================
export function AdminRagCrud() {
  const [docs, setDocs] = useState([]);
  const [form, setForm] = useState({ title: '', category: 'SINPE_MOVIL', content: '' });
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({});
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadDocs = useCallback(async () => {
    const res = await fetch('/api/governance/rag-documents', { headers: authHeaders() });
    const data = await res.json().catch(() => ({}));
    if (data.success) setDocs(data.data || []);
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/governance/rag-documents', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      notify('Documento RAG guardado.');
      setForm({ title: '', category: 'SINPE_MOVIL', content: '' });
      await loadDocs();
    } else {
      notify(data.message || 'Error guardando documento RAG.');
    }
  };

  const handleSave = async (id) => {
    const res = await fetch(`/api/governance/rag-documents/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(draft),
    });
    if (res.ok) {
      notify('Documento RAG actualizado.');
      setEditingId(null);
      await loadDocs();
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este documento de la base RAG?')) return;
    const res = await fetch(`/api/governance/rag-documents/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) {
      notify('Documento RAG eliminado.');
      await loadDocs();
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
          <FolderKanban className="w-6 h-6 text-primary" /> Base de Conocimiento RAG (CRUD)
        </h1>
        <p className="text-xs text-text-muted">Administra las guías y documentos que alimentan a SafeAssistant y los agentes de IA.</p>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-slate-900/95 text-white border border-primary/50 shadow-2xl text-xs font-medium">
          {toast}
        </div>
      )}

      <form onSubmit={handleCreate} className="p-5 rounded-2xl bg-bg-card border border-border-card space-y-3">
        <h2 className="text-xs font-semibold text-text-main">+ Agregar documento RAG</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input required minLength={4} placeholder="Título del documento" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
          <input required minLength={2} placeholder="Categoría (ej. SINPE_MOVIL, PHISHING, OIJ)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
        </div>
        <textarea required minLength={10} rows={3} placeholder="Contenido informativo para el asistente..." value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium">Guardar documento RAG</button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {docs.map((d) => {
          const isEdit = editingId === d.id;
          return (
            <div key={d.id} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2">
              {isEdit ? (
                <div className="space-y-2">
                  <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  <input value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  <textarea rows={3} value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main" />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingId(null)} className="px-2.5 py-1 rounded-lg border border-border-card text-xs text-text-muted">Cancelar</button>
                    <button type="button" onClick={() => handleSave(d.id)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs">Guardar</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/15 text-primary">{d.category}</span>
                      <h3 className="text-sm font-semibold text-text-main mt-1">{d.title}</h3>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button type="button" onClick={() => { setEditingId(d.id); setDraft({ title: d.title, category: d.category, content: d.content }); }} className="p-1.5 rounded-lg border border-border-card text-text-main hover:border-primary"><Edit3 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => handleDelete(d.id)} className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  <p className="text-xs text-text-muted leading-relaxed">{d.content}</p>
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
// CRUD #4A: REPORTES DE SEGURIDAD (ROLE_ADMIN)
// ============================================================================
export function AdminReportsCrud() {
  const [reports, setReports] = useState([]);
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadReports = useCallback(async () => {
    const res = await fetch('/api/reports', { headers: authHeaders() });
    const data = await res.json().catch(() => ({}));
    if (data.success) setReports(data.data || []);
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleStatus = async (id, status) => {
    const res = await fetch(`/api/reports/${id}/status`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Estado actualizado a ${status}.`);
      await loadReports();
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este reporte de seguridad?')) return;
    const res = await fetch(`/api/reports/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) {
      notify('Reporte eliminado.');
      await loadReports();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
            <Flag className="w-6 h-6 text-primary" /> Reportes de Seguridad (CRUD Admin)
          </h1>
          <p className="text-xs text-text-muted">Revisa incidentes ciudadanos, actualiza su estado de investigación o elimínalos.</p>
        </div>
        <button type="button" onClick={loadReports} className="px-3 py-2 rounded-xl bg-bg-card border border-border-card text-xs text-text-main inline-flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Actualizar
        </button>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-slate-900/95 text-white border border-primary/50 shadow-2xl text-xs font-medium">
          {toast}
        </div>
      )}

      <div className="rounded-2xl bg-bg-card border border-border-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border-card text-[11px] uppercase text-text-muted">
            <tr>
              <th className="p-3.5">Tipo</th>
              <th className="p-3.5">Entidad sospechosa</th>
              <th className="p-3.5">Evidencia</th>
              <th className="p-3.5">Estado</th>
              <th className="p-3.5 text-right">Eliminar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-card">
            {reports.map((r) => (
              <tr key={r.id}>
                <td className="p-3.5 font-mono text-primary">{r.incidentType}</td>
                <td className="p-3.5 font-medium text-text-main">{r.suspectEntity}</td>
                <td className="p-3.5 text-text-muted max-w-xs truncate">{r.scamEvidence}</td>
                <td className="p-3.5">
                  <select
                    value={r.status}
                    onChange={(e) => handleStatus(r.id, e.target.value)}
                    className="bg-bg-input border border-border-card rounded-lg px-2 py-1 text-xs text-text-main"
                  >
                    <option value="RECIBIDO">RECIBIDO</option>
                    <option value="EN_REVISION">EN_REVISION</option>
                    <option value="CONFIRMADO">CONFIRMADO</option>
                    <option value="DESCARTADO">DESCARTADO</option>
                  </select>
                </td>
                <td className="p-3.5 text-right">
                  <button type="button" onClick={() => handleDelete(r.id)} className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
            {reports.length === 0 && (
              <tr><td colSpan={5} className="p-6 text-center text-text-muted">No hay reportes registrados.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
