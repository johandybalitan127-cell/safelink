import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, AlertTriangle, ArrowLeft, Printer, Award } from 'lucide-react';

export default function VerifyCertificatePage({ code, onBackHome }) {
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!code) return;
    setLoading(true);
    fetch(`/api/academy/verify-certificate/${encodeURIComponent(code)}`)
      .then((r) => r.json())
      .then((d) => setResult(d))
      .catch(() => setResult({ status: 'No encontrado', valid: false }))
      .finally(() => setLoading(false));
  }, [code]);

  const status = result?.status || 'No encontrado';
  const data = result?.data;

  return (
    <div className="min-h-screen bg-[#F4F1FA] dark:bg-[#0B0614] text-text-main py-8 px-4 sm:px-8 flex flex-col items-center justify-center gap-6">
      {/* Barra superior de acciones */}
      <div className="w-full max-w-3xl flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bg-card border border-border-card text-xs font-medium text-text-main hover:border-primary/40 transition shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Volver a SafeLink AI
        </button>

        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
              status === 'Válido'
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-400'
                : status === 'Revocado'
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-600'
                : 'bg-rose-500/15 border-rose-500/35 text-rose-600'
            }`}
          >
            {status === 'Válido' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : status === 'Revocado' ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <XCircle className="w-4 h-4" />
            )}
            Estado: {status}
          </span>

          {status === 'Válido' && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#4C1D75] to-[#9333EA] text-white text-xs font-medium shadow-md hover:opacity-95 transition"
            >
              <Printer className="w-4 h-4" /> Imprimir / Guardar PDF
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="w-full max-w-4xl rounded-3xl bg-bg-card border border-border-card p-16 text-center text-sm text-text-muted shadow-xl">
          Verificando autenticidad del título en Academia Segura...
        </div>
      ) : !data ? (
        <div className="w-full max-w-xl rounded-3xl bg-bg-card border border-rose-500/30 p-10 text-center space-y-3 shadow-xl">
          <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h1 className="text-xl font-semibold text-text-main">Certificación no encontrada</h1>
          <p className="text-xs text-text-muted">
            El código <span className="font-mono text-text-main">{code}</span> no corresponde a ningún diploma o certificado registrado.
          </p>
        </div>
      ) : (
        /* DIPLOMA VISUAL INSTITUCIONAL COMPACTO FORMATO HORIZONTAL */
        <div className="w-full max-w-3xl bg-[#FCFBF8] text-[#0F172A] rounded-2xl shadow-[0_20px_55px_rgba(46,14,79,0.2)] p-3 sm:p-4 relative overflow-hidden">
          {/* Marco exterior azul medianoche */}
          <div className="border-[4px] border-[#0F172A] p-1.5 sm:p-2 rounded-xl">
            {/* Marco corporativo morado SafeLink */}
            <div className="border-2 border-[#4C1D75] p-1 sm:p-1.5 rounded-lg">
              {/* Filete dorado fino interior */}
              <div className="border border-[#C5A059] rounded-md px-5 py-6 sm:px-10 sm:py-8 relative overflow-hidden">
                {/* Marca de agua sutil de fondo */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.035]">
                  <img src="/logo-transparent.png" alt="" className="w-72 h-auto object-contain" />
                </div>

                {/* Esquinas decorativas doradas */}
                <div className="absolute top-2.5 left-2.5 w-5 h-5 border-t-2 border-l-2 border-[#C5A059]" />
                <div className="absolute top-2.5 right-2.5 w-5 h-5 border-t-2 border-r-2 border-[#C5A059]" />
                <div className="absolute bottom-2.5 left-2.5 w-5 h-5 border-b-2 border-l-2 border-[#C5A059]" />
                <div className="absolute bottom-2.5 right-2.5 w-5 h-5 border-b-2 border-r-2 border-[#C5A059]" />

                {status === 'Revocado' && (
                  <div className="mb-4 p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 text-xs font-semibold text-center">
                    AVISO: Este diploma fue revocado por la administración académica.
                  </div>
                )}

                <div className="relative z-10 text-center space-y-4">
                  {/* Logo original SafeLink transparente */}
                  <div className="flex flex-col items-center gap-1.5">
                    <img
                      src="/logo-transparent.png"
                      alt="SafeLink AI"
                      className="h-12 sm:h-14 w-auto object-contain"
                    />
                    <p className="text-[10px] font-semibold tracking-[0.24em] uppercase text-[#4C1D75]">
                      Academia Segura · SafeLink AI
                    </p>
                  </div>

                  {/* Título principal del Diploma */}
                  <div className="space-y-2">
                    <h1 className="text-xl sm:text-2xl font-semibold text-[#0F172A] tracking-tight leading-snug max-w-xl mx-auto">
                      {data.title || 'Diploma de Formación en Ciberseguridad y Prevención de Estafas Digitales'}
                    </h1>
                    <div className="flex items-center justify-center gap-2.5">
                      <span className="h-[1px] w-14 sm:w-20 bg-gradient-to-r from-transparent to-[#C5A059]" />
                      <Award className="w-4 h-4 text-[#C5A059]" />
                      <span className="h-[1px] w-14 sm:w-20 bg-gradient-to-l from-transparent to-[#C5A059]" />
                    </div>
                  </div>

                  {/* Otorgado a */}
                  <div className="space-y-1 py-1">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#64748B]">
                      Se otorga el presente diploma a
                    </p>
                    <p className="text-2xl sm:text-3xl font-semibold text-[#4C1D75] tracking-tight">
                      {data.studentName}
                    </p>
                  </div>

                  {/* Texto formal de acreditación */}
                  <p className="text-xs text-[#334155] max-w-xl mx-auto leading-relaxed">
                    por haber completado satisfactoriamente el programa de{' '}
                    <strong className="text-[#0F172A]">{data.programName}</strong>, cumpliendo los requisitos académicos
                    y las evaluaciones establecidos por <strong className="text-[#4C1D75]">Academia Segura de SafeLink AI</strong>.
                  </p>

                  {/* Metadatos: Fecha, Horas y Código único */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl mx-auto border-y border-[#E2E8F0] py-3 text-xs">
                    <div>
                      <span className="block text-[9px] uppercase tracking-wider text-[#64748B]">Fecha de emisión</span>
                      <span className="font-semibold text-[#0F172A]">
                        {new Date(data.issuedAt).toLocaleDateString('es-CR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase tracking-wider text-[#64748B]">Intensidad horaria</span>
                      <span className="font-semibold text-[#0F172A]">{data.hours || 10} horas de formación</span>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase tracking-wider text-[#64748B]">Código de verificación</span>
                      <span className="font-mono font-semibold text-[#4C1D75]">{data.code}</span>
                    </div>
                  </div>

                  {/* Pie del diploma: Sello gráfico + Dirección Académica + Verificación */}
                  <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 items-center gap-4">
                    {/* Sello gráfico Academia Segura */}
                    <div className="flex justify-center">
                      <div className="w-16 h-16 rounded-full border-2 border-[#C5A059] p-0.5 flex items-center justify-center bg-[#FCFBF8] shadow-inner">
                        <div className="w-full h-full rounded-full border border-[#4C1D75] flex flex-col items-center justify-center text-center px-0.5">
                          <span className="text-[6.5px] font-bold tracking-wider text-[#4C1D75]">ACADEMIA</span>
                          <span className="text-[7.5px] font-extrabold tracking-wider text-[#0F172A]">SEGURA</span>
                          <span className="text-[5.5px] font-semibold text-[#C5A059]">SAFELINK</span>
                        </div>
                      </div>
                    </div>

                    {/* Responsable académico con firma */}
                    <div className="space-y-1 flex flex-col items-center">
                      <img
                        src="/firma-admin.png?v=2"
                        alt="Firma Dirección Académica"
                        className="h-20 sm:h-24 w-auto object-contain -mb-2 select-none"
                      />
                      <div className="h-[1px] w-40 mx-auto bg-[#94A3B8]" />
                      <p className="text-xs font-semibold text-[#0F172A]">Dirección Académica</p>
                      <p className="text-[10px] text-[#64748B]">{data.institution}</p>
                    </div>

                    {/* Insignia de validación */}
                    <div className="flex flex-col items-center gap-0.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                          status === 'Válido'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                            : 'bg-amber-50 border-amber-300 text-amber-700'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {status === 'Válido' ? 'Registro Verificado' : status}
                      </span>
                      <span className="text-[9px] font-mono text-[#64748B]">{data.code}</span>
                    </div>
                  </div>

                  {/* Aclaración discreta y honesta */}
                  <p className="pt-2 text-[9.5px] text-[#64748B] max-w-xl mx-auto leading-relaxed">
                    {data.disclaimer ||
                      'Diploma de finalización de formación privada emitido por Academia Segura de SafeLink AI. No constituye un título universitario ni una acreditación profesional oficial.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Nota de privacidad Ley 8968 */}
      <div className="flex items-center gap-2 text-[11px] text-text-muted print:hidden">
        <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
        <span>Por privacidad (Ley N.° 8968), esta verificación pública nunca expone correos, teléfonos ni datos bancarios.</span>
      </div>
    </div>
  );
}
