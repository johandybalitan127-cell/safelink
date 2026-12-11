import React, { useState, useEffect, useCallback } from 'react';
import {
  Plug,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Power,
  Shield,
  ExternalLink,
} from 'lucide-react';

const STATUS_BADGE = {
  'Conectada': 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
  'Desconectada': 'bg-amber-500/15 text-amber-500 border-amber-500/30',
  'Pendiente de configuración': 'bg-slate-500/15 text-text-muted border-border-card',
  'Error de autenticación': 'bg-rose-500/15 text-rose-500 border-rose-500/30',
  'Límite de consultas alcanzado': 'bg-orange-500/15 text-orange-500 border-orange-500/30',
  'Deshabilitada': 'bg-zinc-500/15 text-text-muted border-border-card opacity-75',
};

export default function IntegrationsDashboard({ isAdmin = false }) {
  const [providers, setProviders] = useState([]);
  const [summary, setSummary] = useState({ total: 0, connected: 0, pendingConfig: 0, disabled: 0, errors: 0 });
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('TODAS');
  const [testingId, setTestingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [feedback, setFeedback] = useState('');

  const fetchIntegrations = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('safelink_token');
      const res = await fetch('/api/integrations', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('No se pudo cargar el catálogo de integraciones.');
      const data = await res.json();
      setProviders(Array.isArray(data.providers) ? data.providers : []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIntegrations();
  }, [fetchIntegrations]);

  const handleTest = async (id) => {
    setTestingId(id);
    setFeedback('');
    try {
      const token = localStorage.getItem('safelink_token');
      const res = await fetch(`/api/integrations/${id}/test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json();
      setFeedback(data.detail || data.message || (data.ok ? 'Conexión verificada.' : 'Conexión fallida.'));
      await fetchIntegrations();
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setTestingId(null);
    }
  };

  const handleToggle = async (id, currentEnabled) => {
    setTogglingId(id);
    setFeedback('');
    try {
      const token = localStorage.getItem('safelink_token');
      const res = await fetch(`/api/integrations/${id}/toggle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ enabled: !currentEnabled }),
      });
      if (!res.ok) throw new Error('No se pudo actualizar el estado de la integración.');
      await fetchIntegrations();
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setTogglingId(null);
    }
  };

  const categories = ['TODAS', ...Array.from(new Set(providers.map((p) => p.category)))];
  const filtered = categoryFilter === 'TODAS' ? providers : providers.filter((p) => p.category === categoryFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-text-main flex items-center gap-2">
            <Plug className="w-5 h-5 text-primary" />
            Integraciones y servicios externos
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            Gestión centralizada de las 24 APIs de ciberseguridad, IA y notificaciones (las claves privadas nunca se exponen en el frontend).
          </p>
        </div>
        <button
          type="button"
          onClick={fetchIntegrations}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-bg-card border border-border-card text-xs font-medium text-text-main hover:border-primary/50 transition self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* KPIs de integraciones */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-bg-card border border-border-card">
          <span className="text-[11px] text-text-muted block">Total integraciones</span>
          <span className="text-2xl font-semibold text-text-main">{summary.total}</span>
        </div>
        <div className="p-4 rounded-2xl bg-bg-card border border-border-card">
          <span className="text-[11px] text-emerald-500 block">Conectadas (verificadas)</span>
          <span className="text-2xl font-semibold text-emerald-500">{summary.connected}</span>
        </div>
        <div className="p-4 rounded-2xl bg-bg-card border border-border-card">
          <span className="text-[11px] text-text-muted block">Pendientes de config.</span>
          <span className="text-2xl font-semibold text-text-main">{summary.pendingConfig}</span>
        </div>
        <div className="p-4 rounded-2xl bg-bg-card border border-border-card">
          <span className="text-[11px] text-text-muted block">Deshabilitadas</span>
          <span className="text-2xl font-semibold text-text-muted">{summary.disabled}</span>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-primary/10 border border-primary/25 text-xs text-text-main flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Filtros por categoría */}
      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-medium transition ${
              categoryFilter === cat
                ? 'bg-primary text-white'
                : 'bg-bg-card border border-border-card text-text-muted hover:text-text-main'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Lista de integraciones */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((api) => (
          <div
            key={api.id}
            className="p-4 rounded-2xl bg-bg-card border border-border-card flex flex-col justify-between gap-4 shadow-sm"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-text-main">{api.name}</h3>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-bg-main border border-border-card text-text-muted">
                      {api.phase}
                    </span>
                  </div>
                  <p className="text-[11px] text-text-muted">{api.provider} · {api.category}</p>
                </div>
                <span
                  className={`text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${
                    STATUS_BADGE[api.connectionStatus] || STATUS_BADGE['Desconectada']
                  }`}
                >
                  {api.connectionStatus}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] bg-bg-main/70 p-2.5 rounded-xl border border-border-card/70">
                <div>
                  <span className="text-text-muted block">Configuración</span>
                  <span className="font-medium text-text-main">{api.configStatus}</span>
                </div>
                <div>
                  <span className="text-text-muted block">Latencia</span>
                  <span className="font-mono text-text-main">
                    {api.lastLatencyMs !== null ? `${api.lastLatencyMs} ms` : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-text-muted block">Consultas / Errores</span>
                  <span className="font-mono text-text-main">{api.totalQueries} / {api.errorCount}</span>
                </div>
                <div>
                  <span className="text-text-muted block">Última consulta</span>
                  <span className="font-mono text-text-main">
                    {api.lastQueriedAt ? new Date(api.lastQueriedAt).toLocaleTimeString('es-CR') : 'Sin pruebas'}
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-text-muted space-y-0.5">
                <p><strong className="text-text-main">Cuota:</strong> {api.quotaInfo}</p>
                <p><strong className="text-text-main">Costo:</strong> {api.costInfo}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-border-card flex items-center justify-between gap-2">
              <a
                href={api.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
              >
                Docs <ExternalLink className="w-3 h-3" />
              </a>

              {isAdmin && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={testingId === api.id}
                    onClick={() => handleTest(api.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-primary/15 border border-primary/30 text-primary text-[11px] font-medium hover:bg-primary hover:text-white disabled:opacity-50 transition"
                  >
                    {testingId === api.id ? 'Probando...' : 'Probar conexión'}
                  </button>
                  <button
                    type="button"
                    disabled={togglingId === api.id}
                    onClick={() => handleToggle(api.id, api.enabled)}
                    title={api.enabled ? 'Desactivar integración' : 'Activar integración'}
                    className={`p-1.5 rounded-lg border text-[11px] transition ${
                      api.enabled
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500'
                        : 'bg-bg-main border-border-card text-text-muted'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
