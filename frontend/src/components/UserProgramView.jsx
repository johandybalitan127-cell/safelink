import React, { useState, useEffect, useCallback } from 'react';
import { Award, Lock, CheckCircle2, Download, Share2, ExternalLink, GraduationCap, Trophy } from 'lucide-react';

function authHeaders() {
  const token = localStorage.getItem('safelink_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function UserProgramView({ onOpenCourse }) {
  const [programs, setPrograms] = useState([]);
  const [detail, setDetail] = useState(null);
  const [examAnswers, setExamAnswers] = useState({});
  const [graduationDiploma, setGraduationDiploma] = useState(null);
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadPrograms = useCallback(async () => {
    const res = await fetch('/api/academy/programs', { headers: authHeaders() });
    const data = await res.json();
    if (data.success) {
      setPrograms(data.data || []);
      if (data.data?.[0]) {
        const dRes = await fetch(`/api/academy/programs/${data.data[0].id}`, { headers: authHeaders() });
        const dData = await dRes.json();
        if (dData.success) setDetail(dData.data);
      }
    }
  }, []);

  useEffect(() => {
    loadPrograms();
  }, [loadPrograms]);

  const handleEnroll = async (programId) => {
    const res = await fetch(`/api/academy/programs/${programId}/enroll`, {
      method: 'POST',
      headers: authHeaders(),
    });
    if (res.ok) {
      notify('Inscrito en el Programa de Formación y sus 7 cursos.');
      await loadPrograms();
    }
  };

  const handleSubmitFinalExam = async (e) => {
    e.preventDefault();
    if (!detail?.program?.id) return;
    const res = await fetch(`/api/academy/programs/${detail.program.id}/final-exam/submit`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ answers: examAnswers, publicNameConsent: true }),
    });
    const data = await res.json();
    if (data.success) {
      if (data.data.diploma) {
        setGraduationDiploma({
          ...data.data.diploma,
          finalScore: data.data.attempt.percentage,
        });
      } else {
        notify(`Resultado evaluación final: ${data.data.attempt.percentage}% (${data.data.attempt.passed ? 'Aprobado' : 'No aprobado'})`);
      }
      await loadPrograms();
    } else {
      notify(data.message || 'No se pudo enviar la evaluación final.');
    }
  };

  const handleDownloadDiplomaPdf = async (diplomaId, code) => {
    const token = localStorage.getItem('safelink_token');
    const res = await fetch(`/api/academy/diplomas/${diplomaId}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      notify('No se pudo descargar el PDF del diploma.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `diploma-${code}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeDiploma = graduationDiploma || detail?.diploma || null;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="p-3 rounded-xl bg-primary/10 border border-primary/30 text-xs text-text-main">{toast}</div>
      )}

      {/* Pantalla especial de graduación */}
      {activeDiploma && (
        <div className="p-7 rounded-3xl bg-gradient-to-br from-[#2E0E4F] via-[#4C1D75] to-[#1A082E] text-white border border-purple-400/30 shadow-2xl space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-medium">
                <Trophy className="w-3.5 h-3.5" /> Progreso 100% · Graduación completada
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold">
                ¡Felicidades! Has completado tu formación en ciberseguridad
              </h2>
              <p className="text-xs sm:text-sm text-purple-100/90">
                Diploma emitido para <strong>{activeDiploma.studentNameSnapshot}</strong> · Código único:{' '}
                <span className="font-mono text-pink-200">{activeDiploma.diplomaCode}</span>
              </p>
            </div>
            <div className="w-20 h-20 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
              <Award className="w-11 h-11 text-amber-300" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => handleDownloadDiplomaPdf(activeDiploma.id, activeDiploma.diplomaCode)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#4C1D75] text-xs font-semibold hover:bg-purple-50 transition"
            >
              <Download className="w-4 h-4" /> Descargar diploma PDF
            </button>
            <a
              href={`/verify-certificate/${encodeURIComponent(activeDiploma.diplomaCode)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-medium hover:bg-white/25 transition"
            >
              <ExternalLink className="w-4 h-4" /> Verificar diploma (QR)
            </a>
            <button
              type="button"
              onClick={() => {
                const verifyUrl = `${window.location.origin}/verify-certificate/${activeDiploma.diplomaCode}`;
                navigator.clipboard?.writeText(verifyUrl);
                notify('Enlace de verificación copiado para compartir voluntariamente.');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-medium hover:bg-white/20 transition"
            >
              <Share2 className="w-4 h-4" /> Compartir logro
            </button>
          </div>
        </div>
      )}

      {detail ? (
        <div className="space-y-5">
          <div className="p-6 rounded-2xl bg-bg-card border border-border-card space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[11px] font-mono uppercase text-primary">
                  Programa de Formación · {detail.program.estimatedHours} horas · Nota mínima {detail.program.passingScore}/100
                </span>
                <h2 className="text-xl font-semibold text-text-main">{detail.program.title}</h2>
                <p className="text-xs text-text-muted">{detail.program.description}</p>
              </div>
              {!detail.enrolled ? (
                <button
                  type="button"
                  onClick={() => handleEnroll(detail.program.id)}
                  className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-medium shrink-0"
                >
                  Inscribirme al programa
                </button>
              ) : (
                <div className="text-right shrink-0">
                  <span className="text-xs text-text-muted block">Avance del programa</span>
                  <span className="text-2xl font-semibold text-primary">{detail.overallProgress}%</span>
                </div>
              )}
            </div>

            <div className="w-full h-2.5 rounded-full bg-bg-main overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${detail.overallProgress}%` }} />
            </div>

            {/* Cursos y módulos con desbloqueo progresivo */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
              {(detail.courses || []).map((c, idx) => (
                <div key={c.courseId} className="p-4 rounded-2xl bg-bg-main border border-border-card space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-text-main">
                      Curso {idx + 1}: {c.title}
                    </span>
                    <span className="text-[11px] font-mono text-primary">{c.progressPercent}%</span>
                  </div>
                  <div className="space-y-1">
                    {(c.modules || []).map((m) => (
                      <div key={m.id} className="flex items-center justify-between text-[11px] text-text-muted">
                        <span className="truncate">{m.title}</span>
                        {m.locked ? (
                          <span className="inline-flex items-center gap-1 text-amber-500 shrink-0">
                            <Lock className="w-3 h-3" /> Bloqueado
                          </span>
                        ) : m.completedLessonsCount >= m.lessonsCount && m.lessonsCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-emerald-500 shrink-0">
                            <CheckCircle2 className="w-3 h-3" /> Completado
                          </span>
                        ) : (
                          <span className="text-primary shrink-0">Disponible</span>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenCourse && onOpenCourse(c.courseId)}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Estudiar curso →
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Evaluación Final Integral */}
          <div className="p-6 rounded-2xl bg-bg-card border border-border-card space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-text-main flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-primary" />
                  Evaluación Final de Ciberseguridad
                </h3>
                <p className="text-xs text-text-muted">
                  Se desbloquea automáticamente al completar todos los cursos obligatorios del programa.
                </p>
              </div>
              {!detail.finalExamUnlocked && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/15 text-amber-500 text-xs font-medium">
                  <Lock className="w-3.5 h-3.5" /> Bloqueada
                </span>
              )}
            </div>

            {detail.finalExamUnlocked && detail.finalExam && !activeDiploma && (
              <form onSubmit={handleSubmitFinalExam} className="space-y-4">
                {(detail.finalExam.questions || []).map((q, qi) => (
                  <div key={q.id} className="p-4 rounded-xl bg-bg-main border border-border-card space-y-2">
                    <p className="text-xs sm:text-sm font-medium text-text-main">{qi + 1}. {q.questionText}</p>
                    {(q.options || []).map((opt) => (
                      <label key={opt.id} className="flex items-center gap-2 text-xs text-text-main cursor-pointer">
                        <input
                          type="radio"
                          name={`final-q-${q.id}`}
                          checked={Number(examAnswers[q.id]) === opt.id}
                          onChange={() => setExamAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                        />
                        <span>{opt.optionText}</span>
                      </label>
                    ))}
                  </div>
                ))}
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold">
                  Enviar evaluación final y generar diploma
                </button>
              </form>
            )}
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-2xl bg-bg-card border border-border-card text-center text-xs text-text-muted">
          {programs.length === 0 ? 'Cargando programas de formación...' : 'Selecciona un programa.'}
        </div>
      )}
    </div>
  );
}
