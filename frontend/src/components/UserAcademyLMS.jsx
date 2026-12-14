import React, { useState, useEffect, useCallback } from 'react';
import {
  GraduationCap,
  Search,
  BookOpen,
  PlayCircle,
  CheckCircle2,
  Award,
  ArrowLeft,
  ArrowRight,
  FileQuestion,
  Download,
} from 'lucide-react';
import UserProgramView from './UserProgramView';

function authHeaders() {
  const token = localStorage.getItem('safelink_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function UserAcademyLMS() {
  const [view, setView] = useState('program'); // program | catalog | my-courses | player | certificates
  const [courses, setCourses] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [myCerts, setMyCerts] = useState([]);
  const [myResults, setMyResults] = useState([]);
  const [completedLessonIds, setCompletedLessonIds] = useState(new Set());
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [activeCourse, setActiveCourse] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadAcademyData = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (difficultyFilter) qs.set('difficulty', difficultyFilter);

      const [cRes, myRes, progRes, certRes, resRes] = await Promise.all([
        fetch(`/api/academy/courses?${qs.toString()}`, { headers: authHeaders() }),
        fetch('/api/academy/my-courses', { headers: authHeaders() }),
        fetch('/api/academy/my-progress', { headers: authHeaders() }),
        fetch('/api/academy/my-certificates', { headers: authHeaders() }),
        fetch('/api/academy/my-results', { headers: authHeaders() }),
      ]);
      const [cData, myData, progData, certData, resData] = await Promise.all([
        cRes.json(),
        myRes.json(),
        progRes.json(),
        certRes.json(),
        resRes.json().catch(() => ({ success: false })),
      ]);
      if (cData.success) setCourses(cData.data || []);
      if (myData.success) setMyCourses(myData.data || []);
      if (progData.success) setCompletedLessonIds(new Set(progData.data?.completedLessonIds || []));
      if (certData.success) setMyCerts(certData.data || []);
      if (resData.success) setMyResults(resData.data || []);
    } catch {
      // Silencio seguro en recarga inicial
    }
  }, [search, difficultyFilter]);

  useEffect(() => {
    loadAcademyData();
  }, [loadAcademyData]);

  const openCoursePlayer = async (courseId) => {
    const res = await fetch(`/api/academy/courses/${courseId}`, { headers: authHeaders() });
    const data = await res.json();
    if (!data.success) {
      notify(data.message || 'No se pudo abrir el curso.');
      return;
    }
    setActiveCourse(data.data);
    const firstLesson = data.data.modules?.[0]?.lessons?.[0] || null;
    setActiveLesson(firstLesson);
    setActiveAssessment(null);
    setQuizResult(null);
    setView('player');
  };

  const handleEnrollAndStart = async (courseId) => {
    const res = await fetch(`/api/academy/courses/${courseId}/enroll`, {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = await res.json();
    if (data.success) {
      notify('Inscripción confirmada.');
      await loadAcademyData();
      await openCoursePlayer(courseId);
    } else {
      notify(data.message || 'No se pudo completar la inscripción.');
    }
  };

  const handleCompleteLesson = async (lessonId) => {
    const res = await fetch(`/api/academy/lessons/${lessonId}/complete`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ score: 100 }),
    });
    const data = await res.json();
    if (data.success) {
      setCompletedLessonIds((prev) => new Set([...prev, lessonId]));
      notify(
        data.data?.courseSync?.certificate
          ? 'Lección completada. ¡Obtuviste tu certificado del curso!'
          : 'Progreso guardado.'
      );
      await loadAcademyData();
    }
  };

  const handleSubmitAssessment = async (e) => {
    e.preventDefault();
    if (!activeAssessment) return;
    const totalQ = (activeAssessment.questions || []).length;
    const answeredQ = Object.keys(answers).length;
    if (answeredQ < totalQ) {
      notify(`Responde todas las preguntas antes de enviar (${answeredQ}/${totalQ}).`);
      return;
    }
    const res = await fetch(`/api/academy/assessments/${activeAssessment.id}/submit`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ answers }),
    });
    const data = await res.json();
    if (data.success) {
      setQuizResult(data.data);
      notify(data.message || 'Quiz enviado para revisión y calificación del administrador.');
      await loadAcademyData();
    } else {
      notify(data.message || 'Error enviando evaluación.');
    }
  };

  const handleDownloadCert = async (certId) => {
    const res = await fetch(`/api/academy/certificates/${certId}/download`, { headers: authHeaders() });
    const data = await res.json();
    if (!data.success) return;
    const c = data.data;
    const text = [
      'CERTIFICADO EDUCATIVO — SAFELINK AI COSTA RICA',
      '==============================================',
      `Código único de verificación: ${c.certificateCode}`,
      `Título: ${c.title}`,
      `Estudiante: ${c.studentName}`,
      `Curso: ${c.courseTitle}`,
      `Instructor: ${c.instructor}`,
      `Fecha de emisión: ${new Date(c.issuedAt).toLocaleDateString('es-CR')}`,
      '',
      c.disclaimer,
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `certificado-${c.certificateCode}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const enrolledCourseIds = new Set(myCourses.map((m) => m.courseId));
  const flatLessons = (activeCourse?.modules || []).flatMap((m) => m.lessons || []);
  const currentIdx = flatLessons.findIndex((l) => l.id === activeLesson?.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-text-main flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-primary" />
            Academia Segura
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Cursos interactivos publicados por SafeLink AI para prevenir fraudes digitales en Costa Rica.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'program', label: 'Programa y Diploma', icon: GraduationCap },
            { id: 'catalog', label: 'Explorar cursos', icon: BookOpen },
            { id: 'my-courses', label: `Mis cursos (${myCourses.length})`, icon: PlayCircle },
            { id: 'certificates', label: `Certificados (${myCerts.length})`, icon: Award },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setView(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition ${
                  view === t.id
                    ? 'bg-primary text-white'
                    : 'bg-bg-card border border-border-card text-text-muted hover:text-text-main'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-primary/10 border border-primary/30 text-xs text-text-main">
          {toast}
        </div>
      )}

      {/* PROGRAMA DE FORMACIÓN, DESBLOQUEO PROGRESIVO Y DIPLOMA PDF */}
      {view === 'program' && (
        <UserProgramView onOpenCourse={(cid) => openCoursePlayer(cid)} />
      )}

      {/* CATÁLOGO DE CURSOS PUBLICADOS */}
      {view === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar cursos sobre SINPE, phishing, WhatsApp..."
                className="w-full bg-bg-card border border-border-card rounded-xl pl-9 pr-3 py-2.5 text-xs text-text-main"
              />
            </div>
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="bg-bg-card border border-border-card rounded-xl px-3.5 py-2.5 text-xs text-text-main"
            >
              <option value="">Todos los niveles</option>
              <option value="BASICO">Básico</option>
              <option value="INTERMEDIO">Intermedio</option>
              <option value="AVANZADO">Avanzado</option>
            </select>
          </div>

          {courses.length === 0 ? (
            <div className="p-10 rounded-2xl bg-bg-card border border-border-card text-center space-y-2">
              <p className="text-sm font-medium text-text-main">No hay cursos publicados disponibles en este momento.</p>
              <p className="text-xs text-text-muted">Cuando el equipo administrativo publique nuevos cursos, aparecerán aquí automáticamente.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.map((c) => {
                const isEnrolled = enrolledCourseIds.has(c.id);
                return (
                  <div key={c.id} className="p-5 rounded-2xl bg-bg-card border border-border-card flex flex-col justify-between gap-4 shadow-sm">
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                        {c.difficulty} · {c.category}
                      </span>
                      <h3 className="text-base font-semibold text-text-main">{c.title}</h3>
                      <p className="text-xs text-text-muted">{c.shortDescription}</p>
                      <p className="text-[11px] font-mono text-text-muted">
                        {c.modulesCount} módulos · {c.lessonsCount} lecciones · {c.estimatedDuration}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => (isEnrolled ? openCoursePlayer(c.id) : handleEnrollAndStart(c.id))}
                      className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-medium hover:opacity-90 transition"
                    >
                      {isEnrolled ? 'Continuar aprendiendo →' : 'Inscribirme e iniciar'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MIS CURSOS */}
      {view === 'my-courses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myCourses.map((en) => (
            <div key={en.id} className="p-5 rounded-2xl bg-bg-card border border-border-card space-y-3">
              <div className="flex justify-between items-start gap-2">
                <h3 className="text-base font-semibold text-text-main">{en.course?.title}</h3>
                <span className="text-xs font-mono text-primary">{en.progressPercent}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-bg-main overflow-hidden">
                <div className="h-full bg-primary transition-all" style={{ width: `${en.progressPercent}%` }} />
              </div>
              <button
                type="button"
                onClick={() => openCoursePlayer(en.courseId)}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium"
              >
                Abrir reproductor
              </button>
            </div>
          ))}
          {myCourses.length === 0 && (
            <div className="md:col-span-2 p-8 rounded-2xl bg-bg-card border border-border-card text-center text-xs text-text-muted">
              Aún no te has inscrito en ningún curso. Explora el catálogo para comenzar.
            </div>
          )}
        </div>
      )}

      {/* REPRODUCTOR Y VISTA DE APRENDIZAJE */}
      {view === 'player' && activeCourse && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-bg-card border border-border-card flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setView('my-courses')}
              className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-main"
            >
              <ArrowLeft className="w-4 h-4" /> Volver a mis cursos
            </button>
            <h2 className="text-sm sm:text-base font-semibold text-text-main">{activeCourse.title}</h2>
            <span className="text-xs font-mono text-primary">
              {flatLessons.filter((l) => completedLessonIds.has(l.id)).length}/{flatLessons.length} lecciones
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Sidebar izquierdo de módulos y lecciones */}
            <aside className="lg:col-span-4 space-y-3">
              {(activeCourse.modules || []).map((mod, idx) => {
                const moduleQuizzes = (activeCourse.assessments || []).filter(
                  (ass) => Number(ass.moduleId) === Number(mod.id)
                );
                return (
                  <div key={mod.id} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2">
                    <p className="text-xs font-semibold text-text-main">Módulo {idx + 1}: {mod.title}</p>
                    <div className="space-y-1">
                      {(mod.lessons || []).map((les) => {
                        const done = completedLessonIds.has(les.id);
                        const isCurrent = activeLesson?.id === les.id && !activeAssessment;
                        return (
                          <button
                            key={les.id}
                            type="button"
                            onClick={() => { setActiveLesson(les); setActiveAssessment(null); setQuizResult(null); }}
                            className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition ${
                              isCurrent ? 'bg-primary text-white' : 'bg-bg-main text-text-main hover:border-primary/40'
                            }`}
                          >
                            <span className="truncate">{les.title}</span>
                            {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          </button>
                        );
                      })}
                      {moduleQuizzes.map((ass) => {
                        const latest = myResults.find((r) => Number(r.assessmentId) === Number(ass.id));
                        const badgeText = !latest
                          ? 'Quiz'
                          : latest.reviewStatus === 'PENDING_REVIEW'
                          ? 'En revisión'
                          : latest.passed
                          ? `Aprobado ${latest.percentage}%`
                          : `Reprobado ${latest.percentage}%`;
                        return (
                          <button
                            key={ass.id}
                            type="button"
                            onClick={() => { setActiveAssessment(ass); setAnswers({}); setQuizResult(null); }}
                            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 border transition ${
                              activeAssessment?.id === ass.id
                                ? 'bg-primary text-white border-primary'
                                : 'bg-primary/10 text-primary border-primary/25 hover:bg-primary/20'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5 truncate">
                              <FileQuestion className="w-3.5 h-3.5 shrink-0" />
                              {ass.title}
                            </span>
                            <span className="text-[10px] font-mono shrink-0">{badgeText}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {(activeCourse.assessments || [])
                .filter((ass) => !ass.moduleId)
                .map((ass) => (
                  <button
                    key={ass.id}
                    type="button"
                    onClick={() => { setActiveAssessment(ass); setAnswers({}); setQuizResult(null); }}
                    className={`w-full p-4 rounded-2xl border text-left text-xs font-semibold flex items-center gap-2 ${
                      activeAssessment?.id === ass.id
                        ? 'bg-primary text-white border-primary'
                        : 'bg-bg-card border-border-card text-text-main'
                    }`}
                  >
                    <FileQuestion className="w-4 h-4 shrink-0" /> Evaluación: {ass.title}
                  </button>
                ))}
            </aside>

            {/* Área central de aprendizaje */}
            <div className="lg:col-span-8 p-6 rounded-2xl bg-bg-card border border-border-card space-y-5">
              {activeAssessment ? (
                <form onSubmit={handleSubmitAssessment} className="space-y-5">
                  <div>
                    <h3 className="text-lg font-semibold text-text-main">{activeAssessment.title}</h3>
                    <p className="text-xs text-text-muted">
                      {(activeAssessment.questions || []).length} preguntas · Nota mínima de aprobación: {activeAssessment.passingScore}% · Revisado y calificado por el administrador.
                    </p>
                  </div>
                  {(() => {
                    const prev = myResults.find((r) => Number(r.assessmentId) === Number(activeAssessment.id));
                    if (!prev) return null;
                    const isPending = prev.reviewStatus === 'PENDING_REVIEW';
                    return (
                      <div
                        className={`p-4 rounded-xl border text-xs space-y-1 ${
                          isPending
                            ? 'bg-amber-500/10 border-amber-500/35'
                            : prev.passed
                            ? 'bg-emerald-500/10 border-emerald-500/35'
                            : 'bg-red-500/10 border-red-500/35'
                        }`}
                      >
                        <p className="font-semibold text-text-main">
                          {isPending
                            ? 'Estado actual: Enviado — Pendiente de revisión y calificación por el administrador.'
                            : `Calificación del administrador: ${prev.percentage}% — ${prev.passed ? 'APROBADO' : 'REPROBADO'}`}
                        </p>
                        {prev.reviewerNotes && (
                          <p className="text-text-muted">Observaciones del administrador: {prev.reviewerNotes}</p>
                        )}
                      </div>
                    );
                  })()}
                  {(activeAssessment.questions || []).map((q, qi) => (
                    <div key={q.id} className="p-4 rounded-xl bg-bg-main border border-border-card space-y-2.5">
                      <p className="text-sm font-medium text-text-main">{qi + 1}. {q.questionText}</p>
                      <div className="space-y-1.5">
                        {(q.options || []).map((opt) => (
                          <label key={opt.id} className="flex items-center gap-2 text-xs text-text-main cursor-pointer">
                            <input
                              type="radio"
                              name={`q-${q.id}`}
                              checked={Number(answers[q.id]) === opt.id}
                              onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                            />
                            <span>{opt.optionText}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-medium">
                    Enviar quiz para revisión del administrador
                  </button>
                  {quizResult && (
                    <div
                      className={`p-4 rounded-xl border text-xs space-y-2 ${
                        quizResult.attempt.reviewStatus === 'PENDING_REVIEW'
                          ? 'bg-amber-500/10 border-amber-500/35'
                          : quizResult.attempt.passed
                          ? 'bg-emerald-500/10 border-emerald-500/35'
                          : 'bg-red-500/10 border-red-500/35'
                      }`}
                    >
                      <p className="font-semibold text-text-main">
                        {quizResult.attempt.reviewStatus === 'PENDING_REVIEW'
                          ? '¡Quiz enviado! Tu evaluación fue recibida y está pendiente de revisión y calificación por el administrador.'
                          : `Resultado: ${quizResult.attempt.percentage}% — ${quizResult.attempt.passed ? 'APROBADO' : 'REPROBADO'}`}
                      </p>
                      {quizResult.courseSync?.certificate && (
                        <p className="text-emerald-500 font-medium">
                          Certificado emitido: {quizResult.courseSync.certificate.certificateCode}
                        </p>
                      )}
                    </div>
                  )}
                </form>
              ) : activeLesson ? (
                <>
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono uppercase text-primary">{activeLesson.contentType} · {activeLesson.durationMinutes} min</span>
                    <h3 className="text-xl font-semibold text-text-main">{activeLesson.title}</h3>
                  </div>

                  {activeLesson.videoUrl && (
                    <div className="rounded-xl overflow-hidden border border-border-card bg-black">
                      <video controls className="w-full max-h-[420px] block" src={activeLesson.videoUrl}>
                        Tu navegador no soporta video HTML5.
                      </video>
                    </div>
                  )}

                  <div
                    className="max-w-none text-xs sm:text-sm text-text-main leading-relaxed [&_h4]:text-sm [&_h4]:font-semibold [&_h4]:text-primary [&_h4]:mt-4 [&_h4]:mb-1.5 [&_p]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_ul]:mb-3 [&_strong]:font-semibold [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-bg-main [&_code]:text-primary [&_code]:text-[11px]"
                    dangerouslySetInnerHTML={{ __html: activeLesson.contentHtml }}
                  />

                  {(() => {
                    const modQuiz = (activeCourse.assessments || []).find(
                      (a) => Number(a.moduleId) === Number(activeLesson.moduleId)
                    );
                    if (!modQuiz) return null;
                    return (
                      <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/25 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-text-main">
                          ¿Ya estudiaste este módulo? Pon a prueba lo aprendido en el quiz.
                        </p>
                        <button
                          type="button"
                          onClick={() => { setActiveAssessment(modQuiz); setAnswers({}); setQuizResult(null); }}
                          className="px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          <FileQuestion className="w-3.5 h-3.5" /> Ir al Quiz del módulo
                        </button>
                      </div>
                    );
                  })()}

                  <div className="pt-4 border-t border-border-card flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={currentIdx <= 0}
                      onClick={() => setActiveLesson(flatLessons[currentIdx - 1])}
                      className="px-3.5 py-2 rounded-xl border border-border-card text-xs text-text-main disabled:opacity-40 inline-flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Anterior
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCompleteLesson(activeLesson.id)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {completedLessonIds.has(activeLesson.id) ? 'Lección completada' : 'Completar lección'}
                    </button>

                    <button
                      type="button"
                      disabled={currentIdx < 0 || currentIdx >= flatLessons.length - 1}
                      onClick={() => setActiveLesson(flatLessons[currentIdx + 1])}
                      className="px-3.5 py-2 rounded-xl border border-border-card text-xs text-text-main disabled:opacity-40 inline-flex items-center gap-1"
                    >
                      Siguiente <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-xs text-text-muted">Selecciona una lección del menú izquierdo para comenzar.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MIS CERTIFICADOS */}
      {view === 'certificates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myCerts.map((cert) => (
            <div key={cert.id} className="p-5 rounded-2xl bg-bg-card border border-primary/30 space-y-3">
              <div className="flex items-center justify-between">
                <Award className="w-6 h-6 text-primary" />
                <span className="text-[11px] font-mono text-primary">{cert.certificateCode}</span>
              </div>
              <h3 className="text-base font-semibold text-text-main">{cert.title}</h3>
              <p className="text-xs text-text-muted">Curso: {cert.course?.title}</p>
              <button
                type="button"
                onClick={() => handleDownloadCert(cert.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium"
              >
                <Download className="w-3.5 h-3.5" /> Descargar certificado
              </button>
            </div>
          ))}
          {myCerts.length === 0 && (
            <div className="md:col-span-2 p-8 rounded-2xl bg-bg-card border border-border-card text-center text-xs text-text-muted">
              Completa un curso publicado y aprueba su evaluación para obtener tu certificado educativo SafeLink.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
