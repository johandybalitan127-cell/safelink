import React from 'react';
import { BookOpen, CheckCircle2, Clock, FileQuestion, ArrowRight, Award } from 'lucide-react';

export default function UserProgressCharts({
  myCourses = [],
  myResults = [],
  certificatesCount = 0,
  onOpenAcademy,
}) {
  const totalCourses = myCourses.length;
  const completedCourses = myCourses.filter(
    (c) => c.status === 'COMPLETED' || Number(c.progressPercent) >= 100
  ).length;
  const activeCourses = Math.max(0, totalCourses - completedCourses);
  const avgProgress =
    totalCourses > 0
      ? Math.round(
          myCourses.reduce((acc, c) => acc + (Number(c.progressPercent) || 0), 0) / totalCourses
        )
      : 0;

  const approvedQuizzes = myResults.filter(
    (r) => r.reviewStatus !== 'PENDING_REVIEW' && r.passed
  ).length;
  const pendingQuizzes = myResults.filter((r) => r.reviewStatus === 'PENDING_REVIEW').length;

  // Parámetros del gráfico circular (Donut SVG)
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (avgProgress / 100) * circumference;

  if (totalCourses === 0 && myResults.length === 0) {
    return (
      <div className="bg-bg-card border border-border-card rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-text-main flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" /> Tu progreso en Academia Segura
          </h3>
          <p className="text-xs text-text-muted">
            Aún no has iniciado cursos. Inscríbete en tu primer curso para visualizar tus porcentajes de avance y gráficas aquí.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAcademy}
          className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 hover:opacity-90 transition"
        >
          <span>Explorar cursos</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Gráfico 1: Barras horizontales de avance por curso (%) */}
      <div className="lg:col-span-7 bg-bg-card border border-border-card rounded-2xl p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-text-main">Progreso por curso</h3>
            <p className="text-[11px] text-text-muted">
              Porcentaje real completado en cada curso inscrito
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAcademy}
            className="text-[11px] font-medium text-primary hover:underline inline-flex items-center gap-1"
          >
            Ir a Academia <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {totalCourses === 0 ? (
          <p className="text-xs text-text-muted py-4">
            Aún no tienes cursos inscritos. Explora el catálogo para comenzar.
          </p>
        ) : (
          <div className="space-y-3">
            {myCourses.map((en) => {
              const pct = Math.max(0, Math.min(100, Number(en.progressPercent) || 0));
              const isDone = en.status === 'COMPLETED' || pct >= 100;
              return (
                <button
                  key={en.id || en.courseId}
                  type="button"
                  onClick={onOpenAcademy}
                  className="w-full text-left p-3 rounded-xl bg-bg-input/60 hover:bg-bg-input border border-border-card hover:border-primary/40 transition space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-text-main truncate">
                      {en.course?.title || `Curso #${en.courseId}`}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                          isDone
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-primary/15 text-primary'
                        }`}
                      >
                        {isDone ? 'Completado' : 'En progreso'}
                      </span>
                      <span className="text-xs font-bold font-mono text-text-main w-9 text-right">
                        {pct}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-bg-main overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isDone
                          ? 'bg-emerald-500'
                          : 'bg-gradient-to-r from-[#9333EA] to-[#DB2777]'
                      }`}
                      style={{ width: `${Math.max(pct, 3)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Gráfico 2: Donut SVG de avance global + estado de quizzes */}
      <div className="lg:col-span-5 bg-bg-card border border-border-card rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm">
        <div>
          <h3 className="text-sm font-bold text-text-main">Resumen de formación</h3>
          <p className="text-[11px] text-text-muted">
            Distribución global de tus cursos y evaluaciones
          </p>
        </div>

        <div className="flex items-center justify-center gap-5 py-1">
          <div className="relative w-32 h-32 shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
              <defs>
                <linearGradient id="safelinkProgressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#9333EA" />
                  <stop offset="100%" stopColor="#DB2777" />
                </linearGradient>
              </defs>
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-border-card"
                strokeWidth="12"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="url(#safelinkProgressGrad)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold font-mono text-text-main">{avgProgress}%</span>
              <span className="text-[10px] text-text-muted">Promedio</span>
            </div>
          </div>

          <div className="space-y-2 text-xs flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-text-muted">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Completados
              </span>
              <span className="font-mono font-semibold text-text-main">{completedCourses}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-text-muted">
                <Clock className="w-3.5 h-3.5 text-primary shrink-0" /> En progreso
              </span>
              <span className="font-mono font-semibold text-text-main">{activeCourses}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-text-muted">
                <FileQuestion className="w-3.5 h-3.5 text-pink-400 shrink-0" /> Quizzes aprob.
              </span>
              <span className="font-mono font-semibold text-text-main">{approvedQuizzes}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-text-muted">
                <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" /> Certificados
              </span>
              <span className="font-mono font-semibold text-text-main">{certificatesCount}</span>
            </div>
          </div>
        </div>

        {/* Últimos quizzes enviados */}
        {myResults.length > 0 && (
          <div className="pt-3 border-t border-border-card space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-text-main">Últimos quizzes</span>
              {pendingQuizzes > 0 && (
                <span className="font-mono text-amber-400">{pendingQuizzes} en revisión</span>
              )}
            </div>
            {myResults.slice(0, 3).map((res) => {
              const isPending = res.reviewStatus === 'PENDING_REVIEW';
              return (
                <div
                  key={res.id}
                  className="flex items-center justify-between gap-2 text-[11px] bg-bg-input/60 rounded-lg px-2.5 py-1.5"
                >
                  <span className="text-text-main truncate">
                    {res.assessment?.title || `Quiz #${res.assessmentId}`}
                  </span>
                  <span
                    className={`font-mono text-[10px] shrink-0 ${
                      isPending
                        ? 'text-amber-400'
                        : res.passed
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {isPending
                      ? 'En revisión'
                      : res.passed
                      ? `Aprobado ${res.percentage}%`
                      : `Reprobado ${res.percentage}%`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
