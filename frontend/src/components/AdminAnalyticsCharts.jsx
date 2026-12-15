import React from 'react';
import {
  BookOpen,
  Users,
  CheckCircle2,
  Clock,
  FileQuestion,
  Award,
  ArrowRight,
  Compass,
} from 'lucide-react';

export default function AdminAnalyticsCharts({
  stats = null,
  courses = [],
  students = [],
  attempts = [],
  onOpenLms,
}) {
  const publishedCourses = stats?.publishedCourses ?? courses.filter((c) => c.status === 'PUBLISHED').length;
  const draftCourses = stats?.draftCourses ?? courses.filter((c) => c.status === 'DRAFT').length;
  const totalEnrollments = stats?.totalEnrollments ?? students.length;
  const issuedCerts = stats?.issuedCertificates ?? 0;

  const completedEnrollments = students.filter(
    (s) => s.status === 'COMPLETED' || Number(s.progressPercent) >= 100
  ).length;
  const activeEnrollments = Math.max(0, students.length - completedEnrollments);

  const avgGlobalProgress =
    students.length > 0
      ? Math.round(
          students.reduce((acc, s) => acc + (Number(s.progressPercent) || 0), 0) / students.length
        )
      : 0;

  const pendingQuizzes = attempts.filter((a) => a.reviewStatus === 'PENDING_REVIEW').length;
  const approvedQuizzes = attempts.filter(
    (a) => a.reviewStatus !== 'PENDING_REVIEW' && a.passed
  ).length;
  const failedQuizzes = attempts.filter(
    (a) => a.reviewStatus !== 'PENDING_REVIEW' && !a.passed
  ).length;

  // Calcular avance promedio real por cada curso
  const courseMetrics = courses.map((course) => {
    const enrolled = students.filter(
      (s) => Number(s.course?.id) === Number(course.id)
    );
    const completed = enrolled.filter(
      (s) => s.status === 'COMPLETED' || Number(s.progressPercent) >= 100
    ).length;
    const avgPct =
      enrolled.length > 0
        ? Math.round(
            enrolled.reduce((acc, s) => acc + (Number(s.progressPercent) || 0), 0) / enrolled.length
          )
        : 0;
    return {
      id: course.id,
      title: course.title,
      status: course.status,
      enrolledCount: enrolled.length,
      completedCount: completed,
      avgPct,
    };
  });

  // Parámetros del Donut SVG
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (avgGlobalProgress / 100) * circumference;

  return (
    <div className="space-y-4">
      {/* 4 Tarjetas KPI de Academia Segura (interactivas con acceso directo al LMS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onOpenLms('courses')}
          className="text-left bg-bg-card border border-border-card hover:border-primary/60 hover:-translate-y-0.5 rounded-2xl p-5 flex items-center justify-between shadow-sm transition group"
        >
          <div>
            <span className="text-xs text-text-muted block group-hover:text-text-main transition">Cursos habilitados</span>
            <p className="text-2xl font-bold font-mono text-text-main mt-1">
              {publishedCourses}
              {draftCourses > 0 && (
                <span className="text-xs font-normal text-amber-400 ml-1.5">
                  · {draftCourses} borrador
                </span>
              )}
            </p>
            <span className="text-[10px] font-mono text-primary opacity-80 group-hover:opacity-100 mt-1 inline-block">
              Gestionar cursos →
            </span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-bg-elevated group-hover:bg-primary group-hover:text-white flex items-center justify-center text-lavender shrink-0 transition">
            <BookOpen className="w-4 h-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenLms('students')}
          className="text-left bg-bg-card border border-border-card hover:border-primary/60 hover:-translate-y-0.5 rounded-2xl p-5 flex items-center justify-between shadow-sm transition group"
        >
          <div>
            <span className="text-xs text-text-muted block group-hover:text-text-main transition">Inscripciones activas</span>
            <p className="text-2xl font-bold font-mono text-text-main mt-1">{totalEnrollments}</p>
            <span className="text-[10px] font-mono text-primary opacity-80 group-hover:opacity-100 mt-1 inline-block">
              Ver estudiantes →
            </span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-bg-elevated group-hover:bg-primary group-hover:text-white flex items-center justify-center text-primary shrink-0 transition">
            <Users className="w-4 h-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenLms('students')}
          className="text-left bg-bg-card border border-border-card hover:border-primary/60 hover:-translate-y-0.5 rounded-2xl p-5 flex items-center justify-between shadow-sm transition group"
        >
          <div>
            <span className="text-xs text-text-muted block group-hover:text-text-main transition">Avance promedio global</span>
            <p className="text-2xl font-bold font-mono text-text-main mt-1">{avgGlobalProgress}%</p>
            <span className="text-[10px] font-mono text-emerald-400 opacity-80 group-hover:opacity-100 mt-1 inline-block">
              Ver progreso →
            </span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-bg-elevated group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center text-emerald-400 shrink-0 transition">
            <Compass className="w-4 h-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenLms('quizzes')}
          className="text-left bg-bg-card border border-border-card hover:border-primary/60 hover:-translate-y-0.5 rounded-2xl p-5 flex items-center justify-between shadow-sm transition group"
        >
          <div>
            <span className="text-xs text-text-muted block group-hover:text-text-main transition">Quizzes por revisar</span>
            <p className="text-2xl font-bold font-mono text-text-main mt-1">
              {pendingQuizzes}
              <span className="text-xs font-normal text-text-muted ml-1.5">
                · {issuedCerts} cert.
              </span>
            </p>
            <span className="text-[10px] font-mono text-amber-400 opacity-80 group-hover:opacity-100 mt-1 inline-block">
              Calificar quizzes →
            </span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-bg-elevated group-hover:bg-amber-500 group-hover:text-white flex items-center justify-center text-amber-400 shrink-0 transition">
            <FileQuestion className="w-4 h-4" />
          </div>
        </button>
      </div>

      {/* Gráficos ejecutivos: Barras por curso + Donut global */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Gráfico 1: Barras horizontales de avance por curso */}
        <div className="lg:col-span-7 bg-bg-card border border-border-card rounded-2xl p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-text-main">
                Avance y finalización por curso (%)
              </h3>
              <p className="text-[11px] text-text-muted">
                Porcentaje promedio de avance real de estudiantes en cada curso
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenLms}
              className="text-[11px] font-medium text-primary hover:underline inline-flex items-center gap-1"
            >
              Gestionar LMS <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {courseMetrics.length === 0 ? (
            <div className="py-8 text-center text-xs text-text-muted">
              Aún no hay cursos registrados en Academia Segura.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {courseMetrics.map((c) => {
                const isPublished = c.status === 'PUBLISHED';
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={onOpenLms}
                    className="w-full text-left p-3 rounded-xl bg-bg-input/60 hover:bg-bg-input border border-border-card hover:border-primary/40 transition space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-text-main truncate">
                        {c.title}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                            isPublished
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-amber-500/15 text-amber-400'
                          }`}
                        >
                          {isPublished ? 'Publicado' : c.status}
                        </span>
                        <span className="text-[10px] font-mono text-text-muted">
                          {c.completedCount}/{c.enrolledCount} compl.
                        </span>
                        <span className="text-xs font-bold font-mono text-text-main w-9 text-right">
                          {c.avgPct}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-bg-main overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          c.avgPct >= 100
                            ? 'bg-emerald-500'
                            : c.avgPct > 0
                            ? 'bg-gradient-to-r from-[#9333EA] to-[#DB2777]'
                            : 'bg-border-card'
                        }`}
                        style={{ width: `${c.avgPct > 0 ? Math.max(c.avgPct, 4) : 0}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Gráfico 2: Donut SVG de tasa global + revisión de quizzes */}
        <div className="lg:col-span-5 bg-bg-card border border-border-card rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm">
          <div>
            <h3 className="text-sm font-bold text-text-main">
              Rendimiento académico global
            </h3>
            <p className="text-[11px] text-text-muted">
              Resumen real de cursos completados y calificaciones de quizzes
            </p>
          </div>

          <div className="flex items-center justify-center gap-5 py-1">
            <div className="relative w-32 h-32 shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
                <defs>
                  <linearGradient id="adminLmsGrad" x1="0%" y1="0%" x2="100%" y2="0%">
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
                  stroke="url(#adminLmsGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold font-mono text-text-main">
                  {avgGlobalProgress}%
                </span>
                <span className="text-[10px] text-text-muted">Avance</span>
              </div>
            </div>

            <div className="space-y-2 text-xs flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-text-muted">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Completados
                </span>
                <span className="font-mono font-semibold text-text-main">
                  {completedEnrollments}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-text-muted">
                  <Clock className="w-3.5 h-3.5 text-primary shrink-0" /> En progreso
                </span>
                <span className="font-mono font-semibold text-text-main">
                  {activeEnrollments}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-text-muted">
                  <FileQuestion className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Quizzes aprob.
                </span>
                <span className="font-mono font-semibold text-text-main">
                  {approvedQuizzes}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-text-muted">
                  <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" /> Certificados
                </span>
                <span className="font-mono font-semibold text-text-main">{issuedCerts}</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border-card flex items-center justify-between gap-2 text-xs">
            <span className="text-text-muted">
              {pendingQuizzes > 0
                ? `${pendingQuizzes} quiz(ces) esperando revisión · ${failedQuizzes} reprob.`
                : `Sin quizzes pendientes · ${failedQuizzes} reprobados`}
            </span>
            <button
              type="button"
              onClick={() => onOpenLms('quizzes')}
              className="px-3 py-1.5 rounded-xl bg-primary/15 text-primary hover:bg-primary hover:text-white text-[11px] font-medium transition shrink-0"
            >
              Revisar en LMS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
