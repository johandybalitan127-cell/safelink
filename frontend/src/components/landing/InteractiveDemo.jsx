import React, { useState, useEffect } from 'react';
import {
  Link as LinkIcon,
  MessageSquare,
  Receipt,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  ScanSearch,
  ArrowRight,
  Info,
  Sparkles,
} from 'lucide-react';

const DEMO_TABS = [
  {
    id: 'link',
    label: 'Analizar enlace',
    icon: LinkIcon,
    examples: [
      {
        id: 'link-high',
        title: 'Dominio falso de Correos / Paquetería',
        payload: 'https://correos-cr-paquete-pendiente.top/reclamar-envio',
        level: 'high',
        levelLabel: 'Riesgo alto',
        score: 88,
        indicators: [
          'Dominio no oficial (.top) imitando el nombre de Correos de Costa Rica.',
          'Ruta diseñada para generar urgencia ("paquete-pendiente", "reclamar-envio").',
          'Patrón frecuente en campañas de smishing para capturar tarjetas bancarias.',
        ],
        recommendations: [
          'No abras el enlace ni ingreses datos personales o de tu tarjeta.',
          'Verifica tus envíos únicamente escribiendo correos.go.cr de forma directa.',
          'Elimina el mensaje y bloquea al remitente.',
        ],
      },
      {
        id: 'link-medium',
        title: 'Enlace acortado sin contexto',
        payload: 'https://bit.ly/bono-actualizacion-cr',
        level: 'medium',
        levelLabel: 'Contenido sospechoso',
        score: 54,
        indicators: [
          'Uso de acortador URL que oculta el dominio final de destino.',
          'Referencia a un supuesto "bono" o actualización sin fuente verificable.',
        ],
        recommendations: [
          'Evita hacer clic en enlaces acortados enviados por desconocidos.',
          'Confirma por un canal oficial si existe alguna gestión pendiente.',
        ],
      },
      {
        id: 'link-low',
        title: 'Portal institucional oficial (.go.cr)',
        payload: 'https://www.hacienda.go.cr',
        level: 'low',
        levelLabel: 'Riesgo bajo',
        score: 8,
        indicators: [
          'Dominio gubernamental costarricense (.go.cr) reconocido.',
          'No presenta caracteres engañosos ni subdominios de suplantación.',
        ],
        recommendations: [
          'Aun con riesgo bajo, verifica siempre el candado HTTPS y que el enlace no redirija a otro sitio.',
        ],
      },
    ],
  },
  {
    id: 'message',
    label: 'Analizar mensaje',
    icon: MessageSquare,
    examples: [
      {
        id: 'msg-high',
        title: 'Solicitud de código por WhatsApp',
        payload:
          'Hola, te envié por error un código de 6 dígitos a tu SMS. Por favor pásamelo urgente para recuperar mi cuenta.',
        level: 'high',
        levelLabel: 'Riesgo alto',
        score: 92,
        indicators: [
          'Solicitud directa de código de verificación de 6 dígitos (OTP).',
          'Uso de urgencia emocional para impedir que verifiques la identidad.',
          'Táctica clásica de secuestro de cuentas de WhatsApp en Costa Rica.',
        ],
        recommendations: [
          'Nunca compartas códigos de verificación SMS ni capturas de pantalla.',
          'Activa la verificación en dos pasos en tu aplicación de WhatsApp.',
          'Llama por otro medio a la persona si parece ser un contacto conocido.',
        ],
      },
      {
        id: 'msg-medium',
        title: 'Oferta laboral sin entrevista formal',
        payload:
          'Gana ¢35.000 diarios dando likes desde tu celular. Escríbenos ahora y deposita la inscripción para empezar hoy.',
        level: 'medium',
        levelLabel: 'Contenido sospechoso',
        score: 68,
        indicators: [
          'Promesa de ingresos rápidos desproporcionados por tareas simples.',
          'Exigencia de un pago o depósito previo para acceder a un empleo.',
        ],
        recommendations: [
          'Desconfía de ofertas que exigen dinero por adelantado.',
          'Investiga la empresa antes de compartir cédula o cuentas IBAN.',
        ],
      },
    ],
  },
  {
    id: 'sinpe',
    label: 'Analizar comprobante',
    icon: Receipt,
    examples: [
      {
        id: 'sinpe-high',
        title: 'Comprobante SINPE Móvil con inconsistencias',
        payload:
          'Captura de pantalla enviada por comprador: Monto ¢85.000 · Tipografía desigual en fecha y número de referencia sin acreditación bancaria.',
        level: 'high',
        levelLabel: 'Riesgo alto',
        score: 84,
        indicators: [
          'Inconsistencias visuales en tipografía y alineación del monto y la hora.',
          'Falta de acreditación reflejada en la aplicación oficial de tu banco.',
          'Presión del supuesto comprador para entregar el producto de inmediato.',
        ],
        recommendations: [
          'Una imagen nunca garantiza que un comprobante SINPE Móvil sea auténtico.',
          'Revisa directamente el saldo y los movimientos en tu banca en línea antes de entregar productos.',
          'Si el dinero no aparece acreditado, no completes la entrega.',
        ],
      },
      {
        id: 'sinpe-medium',
        title: 'Comprobante recortado sin número de referencia',
        payload:
          'Imagen recortada que muestra únicamente "Transferencia exitosa" sin fecha, hora ni número de comprobante visible.',
        level: 'medium',
        levelLabel: 'Contenido sospechoso',
        score: 58,
        indicators: [
          'Faltan campos clave para contrastar la transacción (referencia, fecha, entidad).',
          'Posible reutilización de una captura antigua o editada.',
        ],
        recommendations: [
          'Solicita el número de referencia completo y confirma el depósito en tu banco.',
          'Recuerda que SafeLink ofrece orientación preventiva y no sustituye la validación bancaria.',
        ],
      },
    ],
  },
];

const PIPELINE_STEPS = [
  'Recepción del contenido',
  'Escaneo de indicadores',
  'Evaluación de posibles amenazas',
  'Clasificación del riesgo',
  'Recomendaciones de seguridad',
];

export default function InteractiveDemo({ onTryRealAnalysis }) {
  const [activeTabId, setActiveTabId] = useState('link');
  const activeTab = DEMO_TABS.find((t) => t.id === activeTabId) || DEMO_TABS[0];
  const [selectedExampleId, setSelectedExampleId] = useState(activeTab.examples[0].id);
  const [scanStage, setScanStage] = useState(5); // 0..4 scanning, 5 complete
  const [isScanning, setIsScanning] = useState(false);

  const selectedExample =
    activeTab.examples.find((e) => e.id === selectedExampleId) || activeTab.examples[0];

  const runDemoScan = (exampleId) => {
    setSelectedExampleId(exampleId);
    setIsScanning(true);
    setScanStage(0);
  };

  useEffect(() => {
    if (!isScanning) return;
    if (scanStage >= PIPELINE_STEPS.length) {
      setIsScanning(false);
      return;
    }
    const timer = setTimeout(() => {
      setScanStage((s) => s + 1);
    }, 260);
    return () => clearTimeout(timer);
  }, [isScanning, scanStage]);

  const handleTabChange = (tabId) => {
    const nextTab = DEMO_TABS.find((t) => t.id === tabId) || DEMO_TABS[0];
    setActiveTabId(tabId);
    runDemoScan(nextTab.examples[0].id);
  };

  const levelStyles = {
    low: {
      badge: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
      bar: 'bg-emerald-500',
      icon: CheckCircle2,
    },
    medium: {
      badge: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
      bar: 'bg-amber-500',
      icon: AlertTriangle,
    },
    high: {
      badge: 'bg-rose-500/15 text-rose-500 border-rose-500/30',
      bar: 'bg-rose-500',
      icon: ShieldAlert,
    },
  };

  const currentStyle = levelStyles[selectedExample.level];
  const LevelIcon = currentStyle.icon;

  return (
    <div className="rounded-3xl bg-bg-card/85 backdrop-blur-xl border border-border-card shadow-2xl overflow-hidden">
      {/* Encabezado de pestañas + aviso honesto de demostración educativa */}
      <div className="p-4 sm:p-6 border-b border-border-card flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Tipo de demostración de análisis">
          {DEMO_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-[#6D28D9] to-[#9333EA] text-white shadow-md shadow-purple-500/20'
                    : 'bg-bg-main border border-border-card text-text-muted hover:text-text-main hover:border-primary/40'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-3 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-primary self-start lg:self-auto">
          <Info className="w-3.5 h-3.5 shrink-0" />
          Demostración educativa con ejemplos predefinidos
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border-card">
        {/* Columna izquierda: Ejemplos y progreso de 5 etapas */}
        <div className="lg:col-span-5 p-5 sm:p-7 space-y-6">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              Selecciona un ejemplo educativo
            </p>
            <div className="space-y-2">
              {activeTab.examples.map((ex) => {
                const isSelected = ex.id === selectedExample.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => runDemoScan(ex.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition ${
                      isSelected
                        ? 'bg-primary/10 border-primary/50 shadow-sm'
                        : 'bg-bg-main/70 border-border-card hover:border-primary/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs sm:text-sm font-semibold text-text-main">{ex.title}</span>
                      <ScanSearch className={`w-4 h-4 shrink-0 ${isSelected ? 'text-primary' : 'text-text-muted'}`} />
                    </div>
                    <p className="text-[11px] font-mono text-text-muted line-clamp-2 break-all">{ex.payload}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Progreso del pipeline de 5 pasos */}
          <div className="space-y-3 pt-2 border-t border-border-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              Proceso de evaluación
            </p>
            <ol className="space-y-2">
              {PIPELINE_STEPS.map((stepLabel, index) => {
                const done = scanStage > index;
                const current = isScanning && scanStage === index;
                return (
                  <li key={stepLabel} className="flex items-center gap-2.5 text-xs">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition ${
                        done
                          ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/40'
                          : current
                          ? 'bg-primary/20 text-primary border border-primary animate-pulse'
                          : 'bg-bg-main text-text-muted border border-border-card'
                      }`}
                    >
                      {done ? '✓' : index + 1}
                    </span>
                    <span className={done || current ? 'text-text-main font-medium' : 'text-text-muted'}>
                      {stepLabel}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Columna derecha: Resultado visual del análisis */}
        <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between space-y-6 bg-bg-main/30">
          <div className="space-y-5">
            {/* Contenido evaluado */}
            <div className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-1.5 relative overflow-hidden">
              {isScanning && (
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#DB2777] to-transparent animate-pulse" />
              )}
              <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
                Contenido evaluado (sin abrir enlaces externos)
              </span>
              <p className="text-xs sm:text-sm font-mono text-text-main break-words">
                {selectedExample.payload}
              </p>
            </div>

            {isScanning ? (
              <div className="py-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-primary/15 border border-primary/30 text-primary flex items-center justify-center mx-auto animate-pulse">
                  <Sparkles className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-text-main">
                  {PIPELINE_STEPS[Math.min(scanStage, PIPELINE_STEPS.length - 1)]}...
                </p>
                <div className="max-w-xs mx-auto h-1.5 rounded-full bg-border-card overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#9333EA] to-[#DB2777] transition-all duration-200"
                    style={{ width: `${((scanStage + 1) / PIPELINE_STEPS.length) * 100}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Medidor de riesgo */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${currentStyle.badge}`}
                    >
                      <LevelIcon className="w-3.5 h-3.5" />
                      {selectedExample.levelLabel}
                    </span>
                    <span className="text-xs font-mono text-text-muted">
                      Índice orientativo: <strong className="text-text-main">{selectedExample.score}/100</strong>
                    </span>
                  </div>
                </div>

                <div className="w-full h-2.5 rounded-full bg-border-card overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${currentStyle.bar}`}
                    style={{ width: `${selectedExample.score}%` }}
                  />
                </div>

                {/* Señales e indicaciones */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                      Indicadores detectados
                    </h4>
                    <ul className="space-y-1.5 text-xs text-text-main">
                      {selectedExample.indicators.map((ind) => (
                        <li key={ind} className="flex items-start gap-2">
                          <span className="text-primary mt-0.5">•</span>
                          <span>{ind}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                      Recomendaciones preventivas
                    </h4>
                    <ul className="space-y-1.5 text-xs text-text-main">
                      {selectedExample.recommendations.map((rec) => (
                        <li key={rec} className="flex items-start gap-2">
                          <span className="text-emerald-500 mt-0.5">✓</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-border-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-[11px] text-text-muted">
              ¿Tienes un caso real? Inicia sesión para analizarlo con los agentes de SafeLink.
            </p>
            <button
              type="button"
              onClick={onTryRealAnalysis}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#6D28D9] via-[#9333EA] to-[#DB2777] text-white text-xs font-bold shadow-md shadow-purple-500/20 hover:opacity-95 transition shrink-0"
            >
              Analizar un caso real
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
