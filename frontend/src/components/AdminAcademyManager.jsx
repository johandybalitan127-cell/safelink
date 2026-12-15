import React, { useState, useEffect, useCallback } from 'react';
import {
  GraduationCap,
  Plus,
  BookOpen,
  Layers,
  Video,
  Award,
  Users,
  CheckCircle2,
  Eye,
  Copy,
  Archive,
  Trash2,
  Upload,
  ChevronDown,
  ChevronRight,
  FileQuestion,
  RefreshCw,
  PenTool,
  ListPlus,
  Send,
  MessageSquare,
} from 'lucide-react';

function authHeaders(json = true) {
  const token = localStorage.getItem('safelink_token');
  return {
    ...(json ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function AdminAcademyManager({ initialTab = 'courses' }) {
  const [tab, setTab] = useState(initialTab); // courses | builder | quizzes | students | certificates
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [courses, setCourses] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [diplomas, setDiplomas] = useState([]);
  const [selectableUsers, setSelectableUsers] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [gradeDrafts, setGradeDrafts] = useState({});
  const [expandedAttemptId, setExpandedAttemptId] = useState(null);
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [expandedModules, setExpandedModules] = useState({});
  const [previewMode, setPreviewMode] = useState(false);
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);

  // Formulario otorgar título / diploma a estudiante
  const [diplomaForm, setDiplomaForm] = useState({
    userId: '',
    programId: '',
    title: 'Diploma de Formación en Ciberseguridad y Prevención de Estafas Digitales',
    hours: 10,
    justification: 'Cumplimiento satisfactorio del programa de formación',
  });

  // Formulario nuevo curso
  const [showNewCourse, setShowNewCourse] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);
  const [courseForm, setCourseForm] = useState({
    title: '',
    shortDescription: '',
    category: 'Prevención Digital',
    difficulty: 'BASICO',
    estimatedDuration: '45 min',
    instructor: 'Equipo SafeLink AI Costa Rica',
    status: 'DRAFT',
    certificateEnabled: true,
    minPassingScore: 80,
  });

  // Formularios del constructor
  const [modForm, setModForm] = useState({ title: '', description: '', durationMinutes: 15 });
  const [lessonForm, setLessonForm] = useState({
    moduleId: '',
    title: '',
    contentType: 'TEXT',
    contentHtml: '',
    videoUrl: '',
    durationMinutes: 10,
  });
  const [uploadingVideo, setUploadingVideo] = useState(false);

  // Agente IA creador automático de módulos y quizzes (DeepSeek)
  const [aiModForm, setAiModForm] = useState({
    topic: '',
    instructions: '',
    lessonsCount: 2,
    questionsCount: 5,
  });
  const [aiModLoading, setAiModLoading] = useState(false);

  const emptyQuestion = () => ({
    questionText: '',
    options: ['', '', '', ''],
    correctIdx: 0,
    explanation: '',
  });

  // Formulario evaluación / quiz multi-pregunta (permite 5, 6, 10+ preguntas)
  const [assessForm, setAssessForm] = useState({
    moduleId: '',
    title: '',
    passingScore: 80,
  });
  const [quizQuestions, setQuizQuestions] = useState([
    emptyQuestion(),
    emptyQuestion(),
    emptyQuestion(),
    emptyQuestion(),
    emptyQuestion(),
  ]);
  const [aiQuizPrompt, setAiQuizPrompt] = useState('');
  const [aiQuizCount, setAiQuizCount] = useState(5);
  const [aiQuizLoading, setAiQuizLoading] = useState(false);
  const [aiOptionLoadingIdx, setAiOptionLoadingIdx] = useState(null);

  // Chat Box interactivo compacto del Constructor de Cursos
  const [aiChatOpen, setAiChatOpen] = useState(true);
  const [builderTool, setBuilderTool] = useState('module'); // module | lesson | quiz | ai
  const [aiChatMessages, setAiChatMessages] = useState([
    {
      role: 'assistant',
      text: 'Hola, soy tu asistente de cursos. Pídeme crear un curso completo, agregar un módulo, generar 5+ preguntas o redactar las 4 opciones de una pregunta.',
      badge: 'Listo',
    },
  ]);
  const [aiChatInput, setAiChatInput] = useState('');
  const [aiChatLoading, setAiChatLoading] = useState(false);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, sRes, stRes, ceRes, pRes, dRes, uRes, atRes] = await Promise.all([
        fetch('/api/admin/academy/courses', { headers: authHeaders() }),
        fetch('/api/admin/academy/statistics', { headers: authHeaders() }),
        fetch('/api/admin/academy/students', { headers: authHeaders() }),
        fetch('/api/admin/academy/certificates', { headers: authHeaders() }),
        fetch('/api/admin/academy/programs', { headers: authHeaders() }),
        fetch('/api/admin/academy/diplomas', { headers: authHeaders() }),
        fetch('/api/admin/academy/users-selectable', { headers: authHeaders() }),
        fetch('/api/admin/academy/attempts', { headers: authHeaders() }),
      ]);
      const [cData, sData, stData, ceData, pData, dData, uData, atData] = await Promise.all([
        cRes.json(),
        sRes.json(),
        stRes.json(),
        ceRes.json(),
        pRes.json(),
        dRes.json(),
        uRes.json(),
        atRes.json().catch(() => ({ success: false })),
      ]);
      if (cData.success) setCourses(cData.data || []);
      if (sData.success) setStats(sData.data || null);
      if (stData.success) setStudents(stData.data || []);
      if (ceData.success) setCertificates(ceData.data || []);
      if (pData.success) {
        setPrograms(pData.data || []);
        if (pData.data?.[0] && !diplomaForm.programId) {
          setDiplomaForm((prev) => ({
            ...prev,
            programId: String(pData.data[0].id),
            title: pData.data[0].diplomaTitle || prev.title,
            hours: pData.data[0].estimatedHours || prev.hours,
          }));
        }
      }
      if (dData.success) setDiplomas(dData.data || []);
      if (uData.success) setSelectableUsers(uData.data || []);
      if (atData.success) {
        const list = atData.data || [];
        setAttempts(list);
        setGradeDrafts((prev) => {
          const next = { ...prev };
          list.forEach((a) => {
            if (!next[a.id]) {
              next[a.id] = {
                percentage: a.reviewStatus === 'GRADED' ? a.percentage : (a.autoPercentage ?? 80),
                reviewerNotes: a.reviewerNotes || '',
              };
            }
          });
          return next;
        });
      }
    } catch (err) {
      notify(`Error cargando datos LMS: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openBuilder = async (courseId) => {
    const res = await fetch(`/api/admin/academy/courses/${courseId}`, { headers: authHeaders() });
    const data = await res.json();
    if (data.success) {
      setSelectedCourse(data.data);
      const exp = {};
      (data.data.modules || []).forEach((m) => { exp[m.id] = true; });
      setExpandedModules(exp);
      setPreviewMode(false);
      setTab('builder');
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    if (!courseForm.title.trim() || !courseForm.shortDescription.trim()) {
      notify('Completa el nombre del curso y la descripción corta.');
      return;
    }
    setSavingCourse(true);
    try {
      const res = await fetch('/api/admin/academy/courses', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(courseForm),
      });
      if (res.status === 401) {
        notify('Tu sesión expiró. Cierra sesión y vuelve a ingresar como administrador.');
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        notify('Curso guardado en Borrador. Agrega módulos, lecciones y al menos 1 quiz para habilitarlo.');
        setShowNewCourse(false);
        setCourseForm({
          title: '',
          shortDescription: '',
          category: 'Prevención Digital',
          difficulty: 'BASICO',
          estimatedDuration: '45 min',
          instructor: 'Equipo SafeLink AI Costa Rica',
          status: 'DRAFT',
          certificateEnabled: true,
          minPassingScore: 80,
        });
        await loadAll();
        await openBuilder(data.data.id);
      } else {
        notify(data.message || `No se pudo guardar el curso (HTTP ${res.status}).`);
      }
    } catch (err) {
      notify(`Error de conexión al guardar el curso: ${err.message}`);
    } finally {
      setSavingCourse(false);
    }
  };

  const handleChangeStatus = async (courseId, status) => {
    const res = await fetch(`/api/admin/academy/courses/${courseId}/publish`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      notify(status === 'PUBLISHED' ? 'Curso habilitado y visible para los estudiantes.' : `Estado actualizado a ${status}.`);
      await loadAll();
      if (selectedCourse?.id === courseId) await openBuilder(courseId);
    } else {
      notify(data.message || 'No se pudo cambiar el estado del curso.');
    }
  };

  const handleDuplicate = async (courseId) => {
    const res = await fetch(`/api/admin/academy/courses/${courseId}/duplicate`, {
      method: 'POST',
      headers: authHeaders(),
    });
    if (res.ok) {
      notify('Curso duplicado como borrador.');
      await loadAll();
    }
  };

  const handleDeleteCourse = async (courseId) => {
    const res = await fetch(`/api/admin/academy/courses/${courseId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    const data = await res.json();
    if (data.success) {
      notify(data.archived ? 'Curso archivado para conservar historial.' : 'Curso eliminado.');
      if (selectedCourse?.id === courseId) {
        setSelectedCourse(null);
        setTab('courses');
      }
      await loadAll();
    }
  };

  const handleDeleteModule = async (modId, title) => {
    if (!window.confirm(`¿Eliminar el módulo "${title}" y sus lecciones?`)) return;
    const res = await fetch(`/api/admin/academy/modules/${modId}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) {
      notify('Módulo eliminado.');
      await openBuilder(selectedCourse.id);
      await loadAll();
    } else {
      notify('No se pudo eliminar el módulo.');
    }
  };

  const handleRenameModule = async (mod) => {
    const nextTitle = window.prompt('Nuevo nombre del módulo:', mod.title);
    if (!nextTitle || !nextTitle.trim() || nextTitle.trim() === mod.title) return;
    const res = await fetch(`/api/admin/academy/modules/${mod.id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ title: nextTitle.trim() }),
    });
    if (res.ok) {
      notify('Módulo actualizado.');
      await openBuilder(selectedCourse.id);
    }
  };

  const handleDeleteLesson = async (lesId, title) => {
    if (!window.confirm(`¿Eliminar la lección "${title}"?`)) return;
    const res = await fetch(`/api/admin/academy/lessons/${lesId}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) {
      notify('Lección eliminada.');
      await openBuilder(selectedCourse.id);
      await loadAll();
    }
  };

  const handleRenameLesson = async (les) => {
    const nextTitle = window.prompt('Nuevo título de la lección:', les.title);
    if (!nextTitle || !nextTitle.trim() || nextTitle.trim() === les.title) return;
    const res = await fetch(`/api/admin/academy/lessons/${les.id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ title: nextTitle.trim() }),
    });
    if (res.ok) {
      notify('Lección actualizada.');
      await openBuilder(selectedCourse.id);
    }
  };

  const handleDeleteAssessment = async (assId, title) => {
    if (!window.confirm(`¿Eliminar el quiz "${title}"?`)) return;
    const res = await fetch(`/api/admin/academy/assessments/${assId}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) {
      notify('Quiz eliminado.');
      await openBuilder(selectedCourse.id);
    }
  };

  const handleRenameAssessment = async (ass) => {
    const nextTitle = window.prompt('Nuevo título del quiz:', ass.title);
    if (!nextTitle || !nextTitle.trim() || nextTitle.trim() === ass.title) return;
    const res = await fetch(`/api/admin/academy/assessments/${ass.id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ title: nextTitle.trim() }),
    });
    if (res.ok) {
      notify('Quiz actualizado.');
      await openBuilder(selectedCourse.id);
    }
  };

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!selectedCourse) return;
    const res = await fetch(`/api/admin/academy/courses/${selectedCourse.id}/modules`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        ...modForm,
        orderIndex: (selectedCourse.modules?.length || 0) + 1,
      }),
    });
    if (res.ok) {
      notify('Módulo agregado al curso.');
      setModForm({ title: '', description: '', durationMinutes: 15 });
      await openBuilder(selectedCourse.id);
      await loadAll();
    } else {
      const errData = await res.json().catch(() => ({}));
      notify(errData.message || `No se pudo guardar el módulo (HTTP ${res.status}).`);
    }
  };

  const handleUploadVideo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    try {
      const fd = new FormData();
      fd.append('video', file);
      const res = await fetch('/api/admin/academy/videos/upload', {
        method: 'POST',
        headers: authHeaders(false),
        body: fd,
      });
      const data = await res.json();
      if (data.success) {
        setLessonForm((prev) => ({ ...prev, contentType: 'VIDEO', videoUrl: data.data.videoUrl }));
        notify('Video MP4 subido correctamente.');
      } else {
        notify(data.message || 'Error subiendo video MP4.');
      }
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    if (!lessonForm.moduleId) {
      notify('Selecciona un módulo para agregar la lección.');
      return;
    }
    const res = await fetch(`/api/admin/academy/modules/${lessonForm.moduleId}/lessons`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(lessonForm),
    });
    if (res.ok) {
      notify('Lección guardada correctamente.');
      setLessonForm({ moduleId: lessonForm.moduleId, title: '', contentType: 'TEXT', contentHtml: '', videoUrl: '', durationMinutes: 10 });
      await openBuilder(selectedCourse.id);
      await loadAll();
    } else {
      const errData = await res.json().catch(() => ({}));
      notify(errData.message || `No se pudo guardar la lección (HTTP ${res.status}).`);
    }
  };

  const handleSendAiChat = async (e, presetText = null) => {
    if (e) e.preventDefault();
    const text = (presetText !== null ? presetText : aiChatInput).trim();
    if (!text || aiChatLoading) return;

    const nextHistory = [...aiChatMessages, { role: 'user', text }];
    setAiChatMessages(nextHistory);
    if (presetText === null) setAiChatInput('');
    setAiChatLoading(true);

    try {
      const endpoint = selectedCourse
        ? `/api/admin/academy/courses/${selectedCourse.id}/ai-chat`
        : '/api/admin/academy/ai-chat';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          courseId: selectedCourse?.id || null,
          message: text,
          history: nextHistory.slice(-8),
          currentQuestions: quizQuestions,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        const errMsg = data.message || `Error del agente IA (HTTP ${res.status}).`;
        setAiChatMessages((prev) => [...prev, { role: 'assistant', text: errMsg, badge: 'Error' }]);
        notify(errMsg);
        return;
      }

      const payload = data.data || {};
      let badge = 'Respuesta IA';

      if (payload.action === 'CREATE_COURSE' && payload.created?.course) {
        badge = `✅ Curso creado (${payload.created.modules?.length || 0} módulos)`;
        notify(`Curso "${payload.created.course.title}" creado automáticamente con IA.`);
        await loadAll();
        await openBuilder(payload.created.course.id);
      } else if (payload.action === 'CREATE_MODULE' && payload.created?.module) {
        badge = `✅ Módulo creado (${payload.created.lessons?.length || 0} lecc. · ${payload.created.assessment?.questions?.length || 0} preg.)`;
        notify(`Módulo "${payload.created.module.title}" creado automáticamente desde el chat IA.`);
        await loadAll();
        const targetCid = selectedCourse?.id || payload.created.module.courseId;
        if (targetCid) await openBuilder(targetCid);
      } else if (payload.action === 'ADD_QUESTIONS' && Array.isArray(payload.questions) && payload.questions.length > 0) {
        setQuizQuestions((prev) => {
          const nonEmpty = prev.filter((q) => q.questionText.trim());
          return [...nonEmpty, ...payload.questions];
        });
        badge = `✅ +${payload.questions.length} preguntas agregadas al quiz`;
        notify(`Se agregaron ${payload.questions.length} preguntas con 4 opciones al formulario del quiz.`);
        setBuilderTool('quiz');
      } else if (payload.action === 'WRITE_OPTIONS' && Array.isArray(payload.questions) && payload.questions.length > 0) {
        const generatedQ = payload.questions[0];
        const targetIdx = Number(payload.targetQuestionIndex);
        setQuizQuestions((prev) => {
          if (targetIdx >= 0 && targetIdx < prev.length) {
            return prev.map((item, idx) =>
              idx === targetIdx
                ? {
                    ...item,
                    questionText: item.questionText.trim() || generatedQ.questionText,
                    options: generatedQ.options.slice(0, 4),
                    correctIdx: generatedQ.correctIdx,
                    explanation: generatedQ.explanation || item.explanation,
                  }
                : item
            );
          }
          const firstEmpty = prev.findIndex((item) => !item.questionText.trim());
          if (firstEmpty >= 0) {
            return prev.map((item, idx) => (idx === firstEmpty ? generatedQ : item));
          }
          return [...prev, generatedQ];
        });
        badge = '✅ 4 opciones redactadas y aplicadas';
        notify('El agente IA escribió las 4 opciones de respuesta y las aplicó al quiz.');
        setBuilderTool('quiz');
      }

      setAiChatMessages((prev) => [
        ...prev,
        { role: 'assistant', text: payload.reply || 'Solicitud completada.', badge },
      ]);
    } catch (err) {
      setAiChatMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error de conexión: ${err.message}`, badge: 'Error' },
      ]);
    } finally {
      setAiChatLoading(false);
    }
  };

  const handleAiGenerateModule = async (e) => {
    e.preventDefault();
    if (!selectedCourse || !aiModForm.topic.trim()) {
      notify('Escribe el tema del módulo para que el agente IA lo genere.');
      return;
    }
    setAiModLoading(true);
    try {
      const res = await fetch(`/api/admin/academy/courses/${selectedCourse.id}/ai-generate-module`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(aiModForm),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        notify(data.message || 'Módulo, lecciones y quiz creados automáticamente con IA.');
        setAiModForm((prev) => ({ ...prev, topic: '', instructions: '' }));
        await openBuilder(selectedCourse.id);
        await loadAll();
      } else {
        notify(data.message || `No se pudo generar el módulo con IA (HTTP ${res.status}).`);
      }
    } catch (err) {
      notify(`Error conectando con el agente IA: ${err.message}`);
    } finally {
      setAiModLoading(false);
    }
  };

  const handleAiGenerateQuizQuestions = async () => {
    if (!selectedCourse) return;
    const modTitle = (selectedCourse.modules || []).find((m) => String(m.id) === String(assessForm.moduleId))?.title || '';
    const topicToUse = aiQuizPrompt.trim() || assessForm.title.trim() || modTitle || selectedCourse.title;
    setAiQuizLoading(true);
    try {
      const res = await fetch('/api/admin/academy/ai-generate-questions', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          courseTitle: selectedCourse.title,
          topic: topicToUse,
          instructions: aiQuizPrompt.trim(),
          count: Number(aiQuizCount) || 5,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && Array.isArray(data.data?.questions) && data.data.questions.length > 0) {
        setQuizQuestions(data.data.questions);
        if (!assessForm.title.trim()) {
          setAssessForm((prev) => ({ ...prev, title: `Quiz: ${modTitle || topicToUse}` }));
        }
        notify(`Agente IA generó ${data.data.questions.length} preguntas con sus 4 opciones.`);
      } else {
        notify(data.message || 'No se pudieron generar las preguntas con IA.');
      }
    } catch (err) {
      notify(`Error conectando con el agente IA: ${err.message}`);
    } finally {
      setAiQuizLoading(false);
    }
  };

  const handleAiWriteOptionsForQuestion = async (qIdx) => {
    const q = quizQuestions[qIdx];
    if (!q?.questionText?.trim()) {
      notify('Primero escribe el texto de la pregunta para que la IA redacte las opciones.');
      return;
    }
    setAiOptionLoadingIdx(qIdx);
    try {
      const res = await fetch('/api/admin/academy/ai-generate-questions', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          courseTitle: selectedCourse?.title || 'Academia Segura SafeLink AI',
          questionText: q.questionText.trim(),
          instructions: aiQuizPrompt.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      const generated = data.data?.questions?.[0];
      if (res.ok && data.success && generated) {
        setQuizQuestions((prev) =>
          prev.map((item, idx) =>
            idx === qIdx
              ? {
                  ...item,
                  options: generated.options.slice(0, 4),
                  correctIdx: generated.correctIdx,
                  explanation: generated.explanation || item.explanation,
                }
              : item
          )
        );
        notify(`Opciones de la pregunta ${qIdx + 1} redactadas automáticamente por el agente IA.`);
      } else {
        notify(data.message || 'No se pudieron redactar las opciones con IA.');
      }
    } catch (err) {
      notify(`Error conectando con el agente IA: ${err.message}`);
    } finally {
      setAiOptionLoadingIdx(null);
    }
  };

  const handleAddAssessment = async (e) => {
    e.preventDefault();
    if (!selectedCourse) return;

    const preparedQuestions = quizQuestions
      .filter((q) => q.questionText.trim())
      .map((q) => {
        const cleanOpts = (q.options || [])
          .map((text, idx) => ({ text: text.trim(), origIdx: idx }))
          .filter((o) => o.text);
        return {
          questionText: q.questionText.trim(),
          questionType: 'SINGLE_CHOICE',
          explanation: q.explanation || '',
          options: cleanOpts.map((o) => ({
            optionText: o.text,
            isCorrect: o.origIdx === Number(q.correctIdx),
          })),
        };
      })
      .filter((q) => q.options.length >= 2);

    if (preparedQuestions.length === 0) {
      notify('Agrega al menos una pregunta con mínimo 2 opciones de respuesta.');
      return;
    }

    const ptsPerQ = Math.round(100 / preparedQuestions.length);
    const questionsPayload = preparedQuestions.map((q) => ({ ...q, points: ptsPerQ }));

    const res = await fetch('/api/admin/academy/assessments', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        courseId: selectedCourse.id,
        moduleId: assessForm.moduleId ? Number(assessForm.moduleId) : null,
        title: assessForm.title,
        passingScore: Number(assessForm.passingScore) || 80,
        questions: questionsPayload,
      }),
    });
    if (res.ok) {
      notify(`Quiz guardado correctamente con ${questionsPayload.length} preguntas.`);
      setAssessForm({ moduleId: assessForm.moduleId, title: '', passingScore: 80 });
      setQuizQuestions([emptyQuestion(), emptyQuestion(), emptyQuestion(), emptyQuestion(), emptyQuestion()]);
      await openBuilder(selectedCourse.id);
    } else {
      const errData = await res.json().catch(() => ({}));
      notify(errData.message || `No se pudo guardar la evaluación (HTTP ${res.status}).`);
    }
  };

  const handleGradeAttempt = async (attemptId, passed) => {
    const draft = gradeDrafts[attemptId] || { percentage: passed ? 100 : 50, reviewerNotes: '' };
    const res = await fetch(`/api/admin/academy/attempts/${attemptId}/grade`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({
        percentage: Number(draft.percentage),
        passed,
        reviewerNotes: draft.reviewerNotes || '',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      notify(data.message || (passed ? 'Quiz aprobado por el administrador.' : 'Quiz reprobado por el administrador.'));
      await loadAll();
    } else {
      notify(data.message || `No se pudo calificar el quiz (HTTP ${res.status}).`);
    }
  };

  const handleRevokeCert = async (certId) => {
    const res = await fetch(`/api/admin/academy/certificates/${certId}/revoke`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ reason: 'Revocado por administrador desde panel LMS' }),
    });
    if (res.ok) {
      notify('Certificado revocado y auditado.');
      await loadAll();
    }
  };

  const handleIssueDiploma = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/academy/diplomas/issue', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(diplomaForm),
    });
    const data = await res.json();
    if (data.success) {
      notify(`Diploma emitido con código ${data.data.diplomaCode}.`);
      await loadAll();
    } else {
      notify(data.message || 'No se pudo emitir el diploma.');
    }
  };

  const handleDownloadAdminDiplomaPdf = async (diplomaId, code) => {
    const token = localStorage.getItem('safelink_token');
    const res = await fetch(`/api/admin/academy/diplomas/${diplomaId}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      notify('Error descargando PDF del diploma.');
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

  const handleRevokeDiploma = async (diplomaId) => {
    const res = await fetch(`/api/admin/academy/diplomas/${diplomaId}/revoke`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ reason: 'Revocado por administración académica' }),
    });
    if (res.ok) {
      notify('Diploma revocado y registrado en auditoría.');
      await loadAll();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-text-main flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-primary" />
            Gestión de Academia Segura (LMS)
          </h1>
          <p className="text-xs text-text-muted mt-0.5">
            Administración completa de cursos, módulos, lecciones, videos MP4, evaluaciones, estudiantes y certificados en MySQL.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="px-3 py-2 rounded-xl bg-bg-card border border-border-card text-xs font-medium text-text-main hover:border-primary/40 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Actualizar
          </button>
          <button
            type="button"
            onClick={() => { setTab('courses'); setShowNewCourse(true); }}
            className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium hover:opacity-90 inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Nuevo curso
          </button>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-slate-900/95 text-white border border-primary/50 shadow-2xl text-xs font-medium backdrop-blur-md">
          {toast}
        </div>
      )}

      {/* KPIs Reales MySQL */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Cursos publicados', value: stats.publishedCourses },
            { label: 'En borrador', value: stats.draftCourses },
            { label: 'Estudiantes inscritos', value: stats.totalEnrollments },
            { label: 'Lecciones completadas', value: stats.completedLessons },
            { label: 'Certificados emitidos', value: stats.issuedCertificates },
          ].map((k) => (
            <div key={k.label} className="p-4 rounded-2xl bg-bg-card border border-border-card">
              <span className="text-[11px] text-text-muted block">{k.label}</span>
              <span className="text-2xl font-semibold text-text-main">{k.value}</span>
            </div>
          ))}
        </div>
      )}

      {/* Pestañas LMS Admin */}
      <div className="flex flex-wrap gap-2 border-b border-border-card pb-3">
        {[
          { id: 'courses', label: 'Cursos', icon: BookOpen },
          { id: 'builder', label: 'Constructor de cursos', icon: Layers },
          {
            id: 'quizzes',
            label: `Revisión de Quizzes${attempts.filter((a) => a.reviewStatus === 'PENDING_REVIEW').length > 0 ? ` (${attempts.filter((a) => a.reviewStatus === 'PENDING_REVIEW').length})` : ''}`,
            icon: FileQuestion,
          },
          { id: 'students', label: 'Estudiantes y progreso', icon: Users },
          { id: 'certificates', label: 'Diplomas y Títulos', icon: Award },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition ${
                tab === t.id
                  ? 'bg-primary text-white'
                  : 'bg-bg-card border border-border-card text-text-muted hover:text-text-main'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CURSOS */}
      {tab === 'courses' && (
        <div className="space-y-4">
          {/* CHAT BOX COMPACTO Y PLEGABLE */}
          <div className="max-w-xl rounded-2xl bg-bg-card border border-primary/35 overflow-hidden shadow-md">
            <div className="px-3.5 py-2.5 border-b border-border-card flex items-center justify-between gap-2 bg-primary/10">
              <div className="flex items-center gap-2 min-w-0">
                <MessageSquare className="w-4 h-4 text-primary shrink-0" />
                <h2 className="text-xs font-semibold text-text-main truncate">
                  Asistente de Cursos y Módulos
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                  DeepSeek
                </span>
                <button
                  type="button"
                  onClick={() => setAiChatOpen((v) => !v)}
                  className="text-[10px] px-2 py-0.5 rounded-lg border border-border-card text-text-muted hover:text-text-main"
                >
                  {aiChatOpen ? 'Ocultar' : 'Abrir chat'}
                </button>
              </div>
            </div>

            {aiChatOpen && (
              <>
                <div className="p-2.5 space-y-2 max-h-36 overflow-y-auto bg-bg-main/40">
                  {aiChatMessages.map((m, idx) => (
                    <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[88%] rounded-xl px-3 py-1.5 text-[11px] leading-relaxed whitespace-pre-line ${
                          m.role === 'user'
                            ? 'bg-primary text-white rounded-br-sm'
                            : 'bg-bg-card border border-border-card text-text-main rounded-bl-sm'
                        }`}
                      >
                        <p>{m.text}</p>
                        {m.badge && m.role === 'assistant' && (
                          <span className="mt-1 inline-block text-[9px] font-mono px-1.5 py-0.5 rounded bg-primary/15 text-primary">
                            {m.badge}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                  {aiChatLoading && (
                    <div className="text-[10px] font-mono text-primary animate-pulse px-1">
                      Procesando solicitud...
                    </div>
                  )}
                </div>

                <div className="px-2.5 pt-2 flex flex-wrap gap-1">
                  {[
                    { label: '+ Curso SINPE (5 preg.)', prompt: 'Créame un curso completo sobre estafas con SINPE Móvil con 2 módulos y 5 preguntas' },
                    { label: '+ Módulo WhatsApp (6 preg.)', prompt: 'Créame un módulo sobre phishing en WhatsApp con 6 preguntas' },
                    { label: '+ 6 preguntas banco', prompt: 'Agrega 6 preguntas sobre seguridad bancaria al quiz' },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      disabled={aiChatLoading}
                      onClick={() => handleSendAiChat(null, chip.prompt)}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-bg-main border border-border-card text-text-muted hover:text-primary hover:border-primary/40 transition disabled:opacity-50"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSendAiChat} className="p-2.5 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={aiChatInput}
                    onChange={(e) => setAiChatInput(e.target.value)}
                    placeholder="Pide un curso, módulo o 5+ preguntas..."
                    className="flex-1 bg-bg-input border border-border-card rounded-xl px-3 py-1.5 text-xs text-text-main focus:outline-none focus:border-primary"
                  />
                  <button
                    type="submit"
                    disabled={aiChatLoading || !aiChatInput.trim()}
                    className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-medium inline-flex items-center gap-1 disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                  </button>
                </form>
              </>
            )}
          </div>

          {showNewCourse && (
            <form onSubmit={handleCreateCourse} className="p-5 rounded-2xl bg-bg-card border border-primary/35 space-y-4">
              <h2 className="text-sm font-semibold text-text-main">Crear nuevo curso en Academia Segura</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Nombre del curso (ej. Prevención de estafas digitales en Costa Rica)"
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="bg-bg-input border border-border-card rounded-xl px-3.5 py-2.5 text-xs text-text-main"
                />
                <input
                  required
                  placeholder="Categoría (ej. Phishing, SINPE Móvil, Seguridad Digital)"
                  value={courseForm.category}
                  onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })}
                  className="bg-bg-input border border-border-card rounded-xl px-3.5 py-2.5 text-xs text-text-main"
                />
                <input
                  required
                  placeholder="Descripción corta del curso"
                  value={courseForm.shortDescription}
                  onChange={(e) => setCourseForm({ ...courseForm, shortDescription: e.target.value })}
                  className="md:col-span-2 bg-bg-input border border-border-card rounded-xl px-3.5 py-2.5 text-xs text-text-main"
                />
                <select
                  value={courseForm.difficulty}
                  onChange={(e) => setCourseForm({ ...courseForm, difficulty: e.target.value })}
                  className="bg-bg-input border border-border-card rounded-xl px-3.5 py-2.5 text-xs text-text-main"
                >
                  <option value="BASICO">Nivel Básico</option>
                  <option value="INTERMEDIO">Nivel Intermedio</option>
                  <option value="AVANZADO">Nivel Avanzado</option>
                </select>
                <input
                  placeholder="Duración estimada (ej. 45 min)"
                  value={courseForm.estimatedDuration}
                  onChange={(e) => setCourseForm({ ...courseForm, estimatedDuration: e.target.value })}
                  className="bg-bg-input border border-border-card rounded-xl px-3.5 py-2.5 text-xs text-text-main"
                />
                <div className="md:col-span-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-300">
                  El curso se creará en <strong>Borrador</strong>. Para habilitarlo a los estudiantes deberás agregar al menos 1 módulo, lecciones en cada módulo y al menos 1 quiz.
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button type="button" onClick={() => setShowNewCourse(false)} className="px-3.5 py-2 rounded-xl border border-border-card text-xs text-text-muted">
                  Cancelar
                </button>
                <button type="submit" disabled={savingCourse} className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium disabled:opacity-60">
                  {savingCourse ? 'Guardando curso...' : 'Guardar curso y abrir constructor'}
                </button>
              </div>
            </form>
          )}

          {courses.length === 0 ? (
            <div className="p-8 rounded-2xl bg-bg-card border border-border-card text-center space-y-2">
              <p className="text-sm font-medium text-text-main">Aún no hay cursos creados en la base de datos.</p>
              <p className="text-xs text-text-muted">Haz clic en “Nuevo curso” para crear y publicar el primer curso de la Academia Segura.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {courses.map((c) => (
                <div key={c.id} className="p-5 rounded-2xl bg-bg-card border border-border-card flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {c.difficulty} · {c.category}
                      </span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                        c.status === 'PUBLISHED'
                          ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                          : c.status === 'ARCHIVED'
                          ? 'bg-zinc-500/15 text-text-muted border-border-card'
                          : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                      }`}>
                        {c.status}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-text-main">{c.title}</h3>
                    <p className="text-xs text-text-muted line-clamp-2">{c.shortDescription}</p>
                    <p className="text-[11px] font-mono text-text-muted">
                      {c.modulesCount} módulos · {c.lessonsCount} lecciones · {c.enrollmentsCount} inscritos
                    </p>
                  </div>

                  <div className="pt-3 border-t border-border-card flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openBuilder(c.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-primary text-white text-[11px] font-medium"
                    >
                      Constructor
                    </button>
                    {c.status !== 'PUBLISHED' ? (
                      <button
                        type="button"
                        onClick={() => handleChangeStatus(c.id, 'PUBLISHED')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 text-[11px] font-medium"
                      >
                        Publicar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleChangeStatus(c.id, 'DRAFT')}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[11px] font-medium"
                      >
                        Despublicar
                      </button>
                    )}
                    <button type="button" onClick={() => handleDuplicate(c.id)} title="Duplicar" className="p-1.5 rounded-lg border border-border-card text-text-muted hover:text-text-main">
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => handleDeleteCourse(c.id)} title="Archivar o eliminar" className="p-1.5 rounded-lg border border-border-card text-rose-500 hover:bg-rose-500/10">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CONSTRUCTOR VISUAL DE CURSOS */}
      {tab === 'builder' && (
        <div className="space-y-5">
          {!selectedCourse ? (
            <div className="p-8 rounded-2xl bg-bg-card border border-border-card text-center space-y-2">
              <p className="text-sm font-medium text-text-main">Selecciona un curso desde la pestaña “Cursos” para abrir el Constructor Visual.</p>
            </div>
          ) : (
            <>
              <div className="p-4 rounded-2xl bg-bg-card border border-border-card flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono uppercase text-primary">Constructor de cursos · {selectedCourse.status}</span>
                  <h2 className="text-lg font-semibold text-text-main">{selectedCourse.title}</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await fetch(`/api/admin/academy/courses/${selectedCourse.id}`, {
                          method: 'PATCH',
                          headers: authHeaders(),
                          body: JSON.stringify({
                            title: selectedCourse.title,
                            shortDescription: selectedCourse.shortDescription,
                            status: selectedCourse.status,
                          }),
                        });
                        if (res.status === 401) {
                          notify('Tu sesión expiró. Cierra sesión y vuelve a ingresar como administrador.');
                          return;
                        }
                        if (res.ok) {
                          notify('Curso guardado correctamente.');
                          await loadAll();
                        } else {
                          const errData = await res.json().catch(() => ({}));
                          notify(errData.message || `No se pudo guardar el curso (HTTP ${res.status}).`);
                        }
                      } catch (err) {
                        notify(`Error de conexión al guardar el curso: ${err.message}`);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-medium"
                  >
                    Guardar curso
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode((v) => !v)}
                    className="px-3 py-1.5 rounded-xl border border-border-card text-xs font-medium text-text-main inline-flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" /> {previewMode ? 'Volver a edición' : 'Previsualizar'}
                  </button>
                  {(() => {
                    const mods = selectedCourse.modules || [];
                    const hasMods = mods.length >= 1;
                    const allModsHaveLessons = hasMods && mods.every((m) => (m.lessons || []).length >= 1);
                    const hasQuiz = (selectedCourse.assessments || []).some((a) => (a.questions || []).length >= 1);
                    const canPublish = hasMods && allModsHaveLessons && hasQuiz;
                    const isPublished = selectedCourse.status === 'PUBLISHED';
                    return (
                      <button
                        type="button"
                        disabled={!isPublished && !canPublish}
                        onClick={() => handleChangeStatus(selectedCourse.id, isPublished ? 'DRAFT' : 'PUBLISHED')}
                        title={!isPublished && !canPublish ? 'Completa módulos, lecciones en cada módulo y al menos 1 quiz para habilitar.' : ''}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition ${
                          isPublished
                            ? 'bg-amber-600 text-white'
                            : canPublish
                            ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                            : 'bg-bg-input text-text-muted border border-border-card cursor-not-allowed opacity-60'
                        }`}
                      >
                        {isPublished ? 'Pasar a borrador' : canPublish ? 'Habilitar / Publicar curso' : 'Faltan requisitos para habilitar'}
                      </button>
                    );
                  })()}
                </div>
              </div>

              {/* Checklist de requisitos obligatorios para habilitar el curso */}
              {(() => {
                const mods = selectedCourse.modules || [];
                const hasMods = mods.length >= 1;
                const allModsHaveLessons = hasMods && mods.every((m) => (m.lessons || []).length >= 1);
                const hasQuiz = (selectedCourse.assessments || []).some((a) => (a.questions || []).length >= 1);
                const ready = hasMods && allModsHaveLessons && hasQuiz;
                return (
                  <div className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                    ready ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30'
                  }`}>
                    <span className="font-semibold text-text-main">
                      {ready ? 'Curso listo para habilitar a estudiantes:' : 'Requisitos obligatorios para habilitar este curso:'}
                    </span>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                      <span className={hasMods ? 'text-emerald-400' : 'text-amber-300'}>
                        {hasMods ? '✓' : '○'} Módulos ({mods.length})
                      </span>
                      <span className={allModsHaveLessons ? 'text-emerald-400' : 'text-amber-300'}>
                        {allModsHaveLessons ? '✓' : '○'} Lecciones en cada módulo
                      </span>
                      <span className={hasQuiz ? 'text-emerald-400' : 'text-amber-300'}>
                        {hasQuiz ? '✓' : '○'} Al menos 1 quiz ({(selectedCourse.assessments || []).length})
                      </span>
                    </div>
                  </div>
                );
              })()}

              {previewMode ? (
                <div className="p-6 rounded-2xl bg-bg-card border border-primary/30 space-y-4">
                  <span className="text-[11px] font-mono text-primary">VISTA PREVIA ADMINISTRATIVA (sin cambiar de rol)</span>
                  <h3 className="text-xl font-semibold text-text-main">{selectedCourse.title}</h3>
                  <p className="text-xs text-text-muted">{selectedCourse.shortDescription}</p>
                  <div className="space-y-3">
                    {(selectedCourse.modules || []).map((m, i) => (
                      <div key={m.id} className="p-4 rounded-xl bg-bg-main border border-border-card space-y-2">
                        <p className="text-sm font-semibold text-text-main">Módulo {i + 1}: {m.title}</p>
                        <ul className="space-y-1 text-xs text-text-muted pl-4 list-disc">
                          {(m.lessons || []).map((l) => (
                            <li key={l.id}>{l.title} ({l.contentType} · {l.durationMinutes} min)</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Estructura actual del curso */}
                  <div className="lg:col-span-7 space-y-3">
                    {(selectedCourse.modules || []).map((mod, idx) => (
                      <div key={mod.id} className="rounded-2xl bg-bg-card border border-border-card overflow-hidden">
                        <div className="p-4 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedModules((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))}
                            className="flex items-center gap-2 text-left min-w-0 flex-1"
                          >
                            {expandedModules[mod.id] ? <ChevronDown className="w-4 h-4 text-primary shrink-0" /> : <ChevronRight className="w-4 h-4 text-text-muted shrink-0" />}
                            <span className="text-sm font-semibold text-text-main truncate">Módulo {idx + 1}: {mod.title}</span>
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] font-mono text-text-muted mr-1">{(mod.lessons || []).length} lecc.</span>
                            <button type="button" onClick={() => handleRenameModule(mod)} title="Editar módulo" className="p-1.5 rounded-lg border border-border-card text-text-muted hover:text-text-main hover:border-primary/40">
                              <PenTool className="w-3 h-3" />
                            </button>
                            <button type="button" onClick={() => handleDeleteModule(mod.id, mod.title)} title="Eliminar módulo" className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        {expandedModules[mod.id] && (
                          <div className="px-4 pb-4 space-y-2 border-t border-border-card pt-3">
                            {(mod.lessons || []).map((les) => (
                              <div key={les.id} className="p-3 rounded-xl bg-bg-main border border-border-card flex items-center justify-between gap-2 text-xs">
                                <div className="min-w-0">
                                  <p className="font-medium text-text-main truncate">{les.title}</p>
                                  <p className="text-[10px] font-mono text-text-muted">{les.contentType} · {les.durationMinutes} min {les.videoUrl ? '· Video adjunto' : ''}</p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button type="button" onClick={() => handleRenameLesson(les)} title="Editar lección" className="p-1 rounded-lg border border-border-card text-text-muted hover:text-text-main">
                                    <PenTool className="w-3 h-3" />
                                  </button>
                                  <button type="button" onClick={() => handleDeleteLesson(les.id, les.title)} title="Eliminar lección" className="p-1 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10">
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                            {(mod.lessons || []).length === 0 && (
                              <p className="text-xs text-text-muted">Sin lecciones todavía. Agrégalas desde el panel derecho.</p>
                            )}
                            {(selectedCourse.assessments || [])
                              .filter((a) => Number(a.moduleId) === Number(mod.id))
                              .map((q) => (
                                <div key={q.id} className="p-3 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-between gap-2 text-xs">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FileQuestion className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span className="font-medium text-text-main truncate">{q.title}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="text-[10px] font-mono text-primary">
                                      Quiz · {(q.questions || []).length} preg. · {q.passingScore}%
                                    </span>
                                    <button type="button" onClick={() => handleRenameAssessment(q)} title="Editar quiz" className="p-1 rounded-lg border border-primary/30 text-primary hover:bg-primary/20">
                                      <PenTool className="w-3 h-3" />
                                    </button>
                                    <button type="button" onClick={() => handleDeleteAssessment(q.id, q.title)} title="Eliminar quiz" className="p-1 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10">
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    ))}

                    {(selectedCourse.assessments || []).length > 0 && (
                      <div className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                          <FileQuestion className="w-4 h-4" /> Evaluaciones del curso
                        </h3>
                        {selectedCourse.assessments.map((a) => (
                          <div key={a.id} className="p-3 rounded-xl bg-bg-main border border-border-card text-xs flex justify-between">
                            <span className="font-medium text-text-main">{a.title}</span>
                            <span className="font-mono text-text-muted">Aprobación: {a.passingScore}% · {(a.questions || []).length} preg.</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Panel derecho ordenado por pestañas (sin tener que bajar hasta abajo) */}
                  <div className="lg:col-span-5 lg:sticky lg:top-4 self-start space-y-3">
                    <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-bg-card border border-border-card">
                      {[
                        { id: 'module', label: '+ Módulo' },
                        { id: 'lesson', label: '+ Lección' },
                        { id: 'quiz', label: '+ Quiz' },
                        { id: 'ai', label: 'Chat IA' },
                      ].map((tool) => (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => setBuilderTool(tool.id)}
                          className={`py-2 px-2 rounded-xl text-[11px] font-semibold transition text-center ${
                            builderTool === tool.id
                              ? 'bg-primary text-white shadow-sm'
                              : 'text-text-muted hover:text-text-main hover:bg-bg-main'
                          }`}
                        >
                          {tool.label}
                        </button>
                      ))}
                    </div>

                    {builderTool === 'ai' && (
                    <div className="space-y-3">
                    {/* CHAT BOX COMPACTO Y PLEGABLE */}
                    <div className="rounded-2xl bg-bg-card border border-primary/35 overflow-hidden shadow-md">
                      <div className="px-3.5 py-2.5 border-b border-border-card flex items-center justify-between gap-2 bg-primary/10">
                        <div className="flex items-center gap-2 min-w-0">
                          <MessageSquare className="w-4 h-4 text-primary shrink-0" />
                          <h3 className="text-xs font-semibold text-text-main truncate">Asistente del Constructor</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAiChatOpen((v) => !v)}
                          className="text-[10px] px-2 py-0.5 rounded-lg border border-border-card text-text-muted hover:text-text-main shrink-0"
                        >
                          {aiChatOpen ? 'Ocultar' : 'Abrir'}
                        </button>
                      </div>

                      {aiChatOpen && (
                        <>
                          <div className="p-2.5 space-y-2 max-h-40 overflow-y-auto bg-bg-main/40">
                            {aiChatMessages.map((m, idx) => (
                              <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                                <div
                                  className={`max-w-[90%] rounded-xl px-3 py-1.5 text-[11px] leading-relaxed whitespace-pre-line ${
                                    m.role === 'user'
                                      ? 'bg-primary text-white rounded-br-sm'
                                      : 'bg-bg-card border border-border-card text-text-main rounded-bl-sm'
                                  }`}
                                >
                                  <p>{m.text}</p>
                                  {m.badge && m.role === 'assistant' && (
                                    <span className="mt-1 inline-block text-[9px] font-mono px-1.5 py-0.5 rounded bg-primary/15 text-primary">
                                      {m.badge}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                            {aiChatLoading && (
                              <div className="text-[10px] font-mono text-primary animate-pulse px-1">
                                Procesando solicitud...
                              </div>
                            )}
                          </div>

                          <div className="px-2.5 pt-2 flex flex-wrap gap-1">
                            {[
                              { label: '+ Módulo (6 preg.)', prompt: 'Créame un módulo sobre estafas por WhatsApp con 6 preguntas' },
                              { label: '+ 6 preguntas SINPE', prompt: 'Agrega 6 preguntas sobre SINPE Móvil al quiz' },
                              { label: 'Opciones preg. 1', prompt: 'Escribe las 4 opciones para la pregunta 1' },
                            ].map((chip) => (
                              <button
                                key={chip.label}
                                type="button"
                                disabled={aiChatLoading}
                                onClick={() => handleSendAiChat(null, chip.prompt)}
                                className="text-[10px] px-2 py-0.5 rounded-full bg-bg-main border border-border-card text-text-muted hover:text-primary hover:border-primary/40 transition disabled:opacity-50"
                              >
                                {chip.label}
                              </button>
                            ))}
                          </div>

                          <form onSubmit={handleSendAiChat} className="p-2.5 flex items-center gap-1.5">
                            <input
                              type="text"
                              value={aiChatInput}
                              onChange={(e) => setAiChatInput(e.target.value)}
                              placeholder="Pide módulo, preguntas u opciones..."
                              className="flex-1 bg-bg-input border border-border-card rounded-xl px-3 py-1.5 text-xs text-text-main focus:outline-none focus:border-primary"
                            />
                            <button
                              type="submit"
                              disabled={aiChatLoading || !aiChatInput.trim()}
                              className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-medium inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <Send className="w-3 h-3" />
                            </button>
                          </form>
                        </>
                      )}
                    </div>

                    {/* AGENTE IA CREADOR AUTOMÁTICO DE MÓDULOS Y QUIZZES */}
                    <form onSubmit={handleAiGenerateModule} className="p-4 rounded-2xl bg-gradient-to-br from-primary/15 via-bg-card to-bg-card border border-primary/40 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-text-main flex items-center gap-1.5">
                          <Layers className="w-4 h-4 text-primary" /> Agente IA · Crear módulo automático
                        </h3>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/15 text-primary">DeepSeek AI</span>
                      </div>
                      <p className="text-[11px] text-text-muted">
                        Escribe el tema y el agente creará automáticamente el módulo, sus lecciones educativas y un quiz completo con 5 o más preguntas.
                      </p>
                      <input
                        required
                        placeholder="Ej. Estafas con SINPE Móvil y comprobantes falsos en comercios"
                        value={aiModForm.topic}
                        onChange={(e) => setAiModForm({ ...aiModForm, topic: e.target.value })}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                      />
                      <input
                        placeholder="Instrucciones extra para el agente (opcional)"
                        value={aiModForm.instructions}
                        onChange={(e) => setAiModForm({ ...aiModForm, instructions: e.target.value })}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={aiModForm.lessonsCount}
                          onChange={(e) => setAiModForm({ ...aiModForm, lessonsCount: Number(e.target.value) })}
                          className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                        >
                          <option value={1}>1 lección</option>
                          <option value={2}>2 lecciones</option>
                          <option value={3}>3 lecciones</option>
                          <option value={4}>4 lecciones</option>
                        </select>
                        <select
                          value={aiModForm.questionsCount}
                          onChange={(e) => setAiModForm({ ...aiModForm, questionsCount: Number(e.target.value) })}
                          className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                        >
                          <option value={5}>Quiz de 5 preguntas</option>
                          <option value={6}>Quiz de 6 preguntas</option>
                          <option value={8}>Quiz de 8 preguntas</option>
                          <option value={10}>Quiz de 10 preguntas</option>
                        </select>
                      </div>
                      <button
                        type="submit"
                        disabled={aiModLoading}
                        className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                      >
                        <ListPlus className="w-3.5 h-3.5" />
                        {aiModLoading ? 'Generando módulo con IA...' : 'Generar y guardar módulo con IA'}
                      </button>
                    </form>
                    </div>
                    )}

                    {builderTool === 'module' && (
                    <form onSubmit={handleAddModule} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2.5">
                      <h3 className="text-xs font-semibold text-text-main">1. Agregar módulo</h3>
                      <input
                        required
                        placeholder="Nombre del módulo"
                        value={modForm.title}
                        onChange={(e) => setModForm({ ...modForm, title: e.target.value })}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                      />
                      <input
                        required
                        placeholder="Descripción del módulo"
                        value={modForm.description}
                        onChange={(e) => setModForm({ ...modForm, description: e.target.value })}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                      />
                      <button type="submit" className="w-full py-2 rounded-xl bg-primary text-white text-xs font-medium">
                        Guardar módulo
                      </button>
                    </form>
                    )}

                    {builderTool === 'lesson' && (
                    <form onSubmit={handleAddLesson} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-2.5">
                      <h3 className="text-xs font-semibold text-text-main">2. Agregar lección o video MP4</h3>
                      <select
                        required
                        value={lessonForm.moduleId}
                        onChange={(e) => setLessonForm({ ...lessonForm, moduleId: e.target.value })}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                      >
                        <option value="">Selecciona el módulo...</option>
                        {(selectedCourse.modules || []).map((m) => (
                          <option key={m.id} value={m.id}>{m.title}</option>
                        ))}
                      </select>
                      <input
                        required
                        placeholder="Título de la lección"
                        value={lessonForm.title}
                        onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                      />
                      <select
                        value={lessonForm.contentType}
                        onChange={(e) => setLessonForm({ ...lessonForm, contentType: e.target.value })}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                      >
                        <option value="TEXT">Texto educativo</option>
                        <option value="VIDEO">Video educativo (MP4 / YouTube)</option>
                        <option value="CASE_STUDY">Caso práctico Costa Rica</option>
                        <option value="PDF">Documento PDF</option>
                        <option value="LINK">Enlace educativo</option>
                      </select>
                      <textarea
                        rows={3}
                        placeholder="Contenido educativo (HTML seguro o texto)"
                        value={lessonForm.contentHtml}
                        onChange={(e) => setLessonForm({ ...lessonForm, contentHtml: e.target.value })}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                      />
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer px-3 py-2 rounded-xl bg-bg-main border border-border-card text-[11px] text-text-main inline-flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5 text-primary" />
                          {uploadingVideo ? 'Subiendo...' : 'Subir MP4 (NotebookLM)'}
                          <input type="file" accept="video/mp4" onChange={handleUploadVideo} className="hidden" />
                        </label>
                        {lessonForm.videoUrl && <span className="text-[10px] font-mono text-emerald-500 truncate">{lessonForm.videoUrl}</span>}
                      </div>
                      <button type="submit" className="w-full py-2 rounded-xl bg-primary text-white text-xs font-medium">
                        Guardar lección
                      </button>
                    </form>
                    )}

                    {builderTool === 'quiz' && (
                    <form onSubmit={handleAddAssessment} className="p-4 rounded-2xl bg-bg-card border border-border-card space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-text-main">3. Crear quiz del módulo ({quizQuestions.length} preguntas)</h3>
                        <span className="text-[10px] font-mono text-primary">5+ preguntas + IA</span>
                      </div>
                      <select
                        value={assessForm.moduleId}
                        onChange={(e) => setAssessForm({ ...assessForm, moduleId: e.target.value })}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                      >
                        <option value="">Evaluación general del curso (todos los módulos)</option>
                        {(selectedCourse.modules || []).map((m) => (
                          <option key={m.id} value={m.id}>Quiz para: {m.title}</option>
                        ))}
                      </select>
                      <input
                        required
                        placeholder="Título del quiz (ej. Quiz Módulo 1)"
                        value={assessForm.title}
                        onChange={(e) => setAssessForm({ ...assessForm, title: e.target.value })}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                      />

                      {/* Asistente IA para generar preguntas y opciones */}
                      <div className="p-3 rounded-xl bg-primary/10 border border-primary/30 space-y-2">
                        <p className="text-[11px] font-medium text-text-main flex items-center gap-1.5">
                          <ListPlus className="w-3.5 h-3.5 text-primary" /> Pedirle al agente IA preguntas y opciones
                        </p>
                        <input
                          placeholder="Escribe al agente (ej. Crea preguntas sobre phishing bancario en Costa Rica)"
                          value={aiQuizPrompt}
                          onChange={(e) => setAiQuizPrompt(e.target.value)}
                          className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-1.5 text-xs text-text-main"
                        />
                        <div className="flex gap-2">
                          <select
                            value={aiQuizCount}
                            onChange={(e) => setAiQuizCount(Number(e.target.value))}
                            className="bg-bg-input border border-border-card rounded-xl px-2.5 py-1.5 text-xs text-text-main"
                          >
                            <option value={5}>5 preguntas</option>
                            <option value={6}>6 preguntas</option>
                            <option value={8}>8 preguntas</option>
                            <option value={10}>10 preguntas</option>
                          </select>
                          <button
                            type="button"
                            disabled={aiQuizLoading}
                            onClick={handleAiGenerateQuizQuestions}
                            className="flex-1 py-1.5 px-3 rounded-xl bg-primary text-white text-xs font-medium inline-flex items-center justify-center gap-1 disabled:opacity-60"
                          >
                            <ListPlus className="w-3.5 h-3.5" />
                            {aiQuizLoading ? 'Generando...' : 'Generar preguntas con IA'}
                          </button>
                        </div>
                      </div>

                      {/* Lista dinámica de preguntas (sin límite de 4) */}
                      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                        {quizQuestions.map((q, qIdx) => (
                          <div key={qIdx} className="p-3 rounded-xl bg-bg-main border border-border-card space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-primary">Pregunta {qIdx + 1}</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={aiOptionLoadingIdx === qIdx}
                                  onClick={() => handleAiWriteOptionsForQuestion(qIdx)}
                                  className="px-2 py-1 rounded-lg bg-primary/15 text-primary hover:bg-primary/25 text-[10px] font-medium inline-flex items-center gap-1 disabled:opacity-50"
                                >
                                  <PenTool className="w-3 h-3" />
                                  {aiOptionLoadingIdx === qIdx ? 'Escribiendo...' : 'IA: escribir opciones'}
                                </button>
                                {quizQuestions.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => setQuizQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                                    className="px-1.5 py-1 rounded-lg text-red-400 hover:bg-red-500/10 text-[10px]"
                                  >
                                    Quitar
                                  </button>
                                )}
                              </div>
                            </div>
                            <input
                              placeholder={`Escribe la pregunta ${qIdx + 1}...`}
                              value={q.questionText}
                              onChange={(e) =>
                                setQuizQuestions((prev) =>
                                  prev.map((item, i) => (i === qIdx ? { ...item, questionText: e.target.value } : item))
                                )
                              }
                              className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main"
                            />
                            <div className="grid grid-cols-1 gap-1.5">
                              {[0, 1, 2, 3].map((optIdx) => (
                                <input
                                  key={optIdx}
                                  placeholder={`Opción ${optIdx + 1}${optIdx >= 2 ? ' (opcional)' : ''}`}
                                  value={q.options?.[optIdx] || ''}
                                  onChange={(e) =>
                                    setQuizQuestions((prev) =>
                                      prev.map((item, i) => {
                                        if (i !== qIdx) return item;
                                        const nextOpts = [...(item.options || ['', '', '', ''])];
                                        nextOpts[optIdx] = e.target.value;
                                        return { ...item, options: nextOpts };
                                      })
                                    )
                                  }
                                  className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1 text-xs text-text-main"
                                />
                              ))}
                            </div>
                            <select
                              value={q.correctIdx}
                              onChange={(e) =>
                                setQuizQuestions((prev) =>
                                  prev.map((item, i) => (i === qIdx ? { ...item, correctIdx: Number(e.target.value) } : item))
                                )
                              }
                              className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1 text-xs text-text-main"
                            >
                              <option value={0}>Respuesta correcta: Opción 1</option>
                              <option value={1}>Respuesta correcta: Opción 2</option>
                              <option value={2}>Respuesta correcta: Opción 3</option>
                              <option value={3}>Respuesta correcta: Opción 4</option>
                            </select>
                            <input
                              placeholder="Explicación educativa (opcional)"
                              value={q.explanation}
                              onChange={(e) =>
                                setQuizQuestions((prev) =>
                                  prev.map((item, i) => (i === qIdx ? { ...item, explanation: e.target.value } : item))
                                )
                              }
                              className="w-full bg-bg-input border border-border-card rounded-lg px-2.5 py-1 text-xs text-text-main"
                            />
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setQuizQuestions((prev) => [...prev, emptyQuestion()])}
                        className="w-full py-2 rounded-xl border border-dashed border-primary/50 text-primary text-xs font-medium hover:bg-primary/10 inline-flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Agregar otra pregunta ({quizQuestions.length + 1})
                      </button>

                      <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-medium">
                        Guardar quiz ({quizQuestions.filter((q) => q.questionText.trim()).length} preguntas)
                      </button>
                    </form>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2B: REVISIÓN Y CALIFICACIÓN DE QUIZZES POR EL ADMINISTRADOR */}
      {tab === 'quizzes' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-bg-card border border-border-card flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-text-main flex items-center gap-2">
                <FileQuestion className="w-4 h-4 text-primary" /> Revisión y calificación de quizzes de estudiantes
              </h2>
              <p className="text-xs text-text-muted">
                Revisa las respuestas enviadas por cada estudiante, asigna la calificación final y aprueba o reprueba el quiz.
              </p>
            </div>
            <span className="text-xs font-mono px-3 py-1 rounded-full bg-amber-500/15 text-amber-400">
              Pendientes: {attempts.filter((a) => a.reviewStatus === 'PENDING_REVIEW').length}
            </span>
          </div>

          {attempts.length === 0 ? (
            <div className="p-8 rounded-2xl bg-bg-card border border-border-card text-center text-xs text-text-muted">
              Aún no hay quizzes enviados por estudiantes para revisar.
            </div>
          ) : (
            <div className="space-y-4">
              {attempts.map((att) => {
                const draft = gradeDrafts[att.id] || { percentage: att.autoPercentage ?? 80, reviewerNotes: att.reviewerNotes || '' };
                const isPending = att.reviewStatus === 'PENDING_REVIEW';
                const isExpanded = expandedAttemptId === att.id;
                return (
                  <div key={att.id} className="p-5 rounded-2xl bg-bg-card border border-border-card space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-text-main">{att.assessment?.title || `Quiz #${att.assessmentId}`}</span>
                          <span
                            className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full ${
                              isPending
                                ? 'bg-amber-500/15 text-amber-400'
                                : att.passed
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-red-500/15 text-red-400'
                            }`}
                          >
                            {isPending ? 'PENDIENTE DE REVISIÓN' : att.passed ? `APROBADO (${att.percentage}%)` : `REPROBADO (${att.percentage}%)`}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">
                          Estudiante: <strong className="text-text-main">{att.student?.fullName}</strong> ({att.student?.email}) · Enviado: {new Date(att.submittedAt).toLocaleString('es-CR')}
                        </p>
                        <p className="text-[11px] font-mono text-primary">
                          Pre-revisión automática: {att.correctCount}/{att.totalQuestions} respuestas correctas ({att.autoPercentage}% sugerido · mínimo {att.assessment?.passingScore || 80}%)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedAttemptId(isExpanded ? null : att.id)}
                        className="px-3 py-1.5 rounded-xl border border-border-card text-xs text-text-main hover:border-primary/40"
                      >
                        {isExpanded ? 'Ocultar respuestas' : 'Ver respuestas del estudiante'}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="space-y-2 border-t border-border-card pt-3">
                        {(att.details || []).map((d, idx) => (
                          <div key={d.questionId || idx} className="p-3 rounded-xl bg-bg-main border border-border-card text-xs space-y-1">
                            <p className="font-medium text-text-main">{idx + 1}. {d.questionText}</p>
                            <p className={d.isCorrect ? 'text-emerald-400' : 'text-red-400'}>
                              Respuesta del estudiante: {d.selectedOptionText} ({d.isCorrect ? 'Correcta' : 'Incorrecta'})
                            </p>
                            {!d.isCorrect && (
                              <p className="text-text-muted">Respuesta esperada: {d.correctOptionText}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end border-t border-border-card pt-3">
                      <div className="md:col-span-3">
                        <label className="block text-[11px] text-text-muted mb-1">Nota final (0 - 100%)</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={draft.percentage}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [att.id]: { ...draft, percentage: e.target.value },
                            }))
                          }
                          className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                        />
                      </div>
                      <div className="md:col-span-5">
                        <label className="block text-[11px] text-text-muted mb-1">Observaciones del administrador</label>
                        <input
                          type="text"
                          placeholder="Retroalimentación para el estudiante..."
                          value={draft.reviewerNotes}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [att.id]: { ...draft, reviewerNotes: e.target.value },
                            }))
                          }
                          className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                        />
                      </div>
                      <div className="md:col-span-4 flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleGradeAttempt(att.id, true)}
                          className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                        >
                          Aprobar quiz
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGradeAttempt(att.id, false)}
                          className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-medium"
                        >
                          Reprobar quiz
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ESTUDIANTES Y PROGRESO */}
      {tab === 'students' && (
        <div className="rounded-2xl bg-bg-card border border-border-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-card text-[11px] uppercase text-text-muted">
              <tr>
                <th className="p-3.5">Estudiante</th>
                <th className="p-3.5">Curso</th>
                <th className="p-3.5">Progreso</th>
                <th className="p-3.5">Estado</th>
                <th className="p-3.5">Certificado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-card">
              {students.map((st) => (
                <tr key={st.enrollmentId}>
                  <td className="p-3.5 font-medium text-text-main">{st.student?.fullName || 'Usuario'}</td>
                  <td className="p-3.5 text-text-muted">{st.course?.title}</td>
                  <td className="p-3.5 font-mono text-text-main">{st.progressPercent}%</td>
                  <td className="p-3.5">{st.status}</td>
                  <td className="p-3.5 font-mono text-primary">{st.certificateCode || '—'}</td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr><td colSpan={5} className="p-6 text-center text-text-muted">Aún no hay estudiantes inscritos en cursos.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: DIPLOMAS, TÍTULOS Y CERTIFICADOS */}
      {tab === 'certificates' && (
        <div className="space-y-6">
          {/* Formulario para otorgar diploma/título a un estudiante */}
          <form onSubmit={handleIssueDiploma} className="p-5 rounded-2xl bg-bg-card border border-primary/35 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-text-main flex items-center gap-2">
                <Award className="w-4 h-4 text-primary" />
                Otorgar título / diploma a un estudiante
              </h2>
              <p className="text-[11px] text-text-muted mt-0.5">
                Emite un diploma verificable con código único y PDF descargable A4 horizontal (acción auditada en MySQL).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-text-muted mb-1">Estudiante</label>
                <select
                  required
                  value={diplomaForm.userId}
                  onChange={(e) => setDiplomaForm({ ...diplomaForm, userId: e.target.value })}
                  className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                >
                  <option value="">Selecciona un estudiante...</option>
                  {selectableUsers.map((u) => (
                    <option key={u.id} value={u.id}>{u.fullName} ({u.email})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-text-muted mb-1">Programa de formación</label>
                <select
                  required
                  value={diplomaForm.programId}
                  onChange={(e) => {
                    const selected = programs.find((p) => String(p.id) === e.target.value);
                    setDiplomaForm({
                      ...diplomaForm,
                      programId: e.target.value,
                      title: selected?.diplomaTitle || diplomaForm.title,
                      hours: selected?.estimatedHours || diplomaForm.hours,
                    });
                  }}
                  className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                >
                  <option value="">Selecciona un programa...</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] text-text-muted mb-1">Nombre del título / diploma</label>
                <input
                  required
                  value={diplomaForm.title}
                  onChange={(e) => setDiplomaForm({ ...diplomaForm, title: e.target.value })}
                  placeholder="Diploma de Formación en Ciberseguridad y Prevención de Estafas Digitales"
                  className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                />
              </div>

              <div>
                <label className="block text-[11px] text-text-muted mb-1">Horas de formación</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={diplomaForm.hours}
                  onChange={(e) => setDiplomaForm({ ...diplomaForm, hours: Number(e.target.value) })}
                  className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                />
              </div>

              <div>
                <label className="block text-[11px] text-text-muted mb-1">Justificación (auditoría)</label>
                <input
                  value={diplomaForm.justification}
                  onChange={(e) => setDiplomaForm({ ...diplomaForm, justification: e.target.value })}
                  className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium hover:opacity-90 transition"
              >
                Otorgar título y generar diploma PDF
              </button>
            </div>
          </form>

          {/* Tabla de Diplomas emitidos */}
          <div className="rounded-2xl bg-bg-card border border-border-card overflow-x-auto">
            <div className="p-4 border-b border-border-card text-xs font-semibold text-text-main">
              Diplomas de Formación emitidos ({diplomas.length})
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border-card text-[11px] uppercase text-text-muted">
                <tr>
                  <th className="p-3.5">Código</th>
                  <th className="p-3.5">Estudiante</th>
                  <th className="p-3.5">Título / Programa</th>
                  <th className="p-3.5">Estado</th>
                  <th className="p-3.5">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-card">
                {diplomas.map((dip) => (
                  <tr key={dip.id}>
                    <td className="p-3.5 font-mono text-primary">{dip.diplomaCode}</td>
                    <td className="p-3.5 text-text-main font-medium">{dip.studentNameSnapshot}</td>
                    <td className="p-3.5 text-text-muted">{dip.title}</td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${dip.revoked ? 'bg-rose-500/15 text-rose-500' : 'bg-emerald-500/15 text-emerald-500'}`}>
                        {dip.revoked ? 'Revocado' : 'Válido'}
                      </span>
                    </td>
                    <td className="p-3.5 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDownloadAdminDiplomaPdf(dip.id, dip.diplomaCode)}
                        className="px-2.5 py-1 rounded-lg bg-primary/15 text-primary text-[11px] font-medium"
                      >
                        PDF
                      </button>
                      <a
                        href={`/verify-certificate/${encodeURIComponent(dip.diplomaCode)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg border border-border-card text-text-main text-[11px]"
                      >
                        Verificar
                      </a>
                      {!dip.revoked && (
                        <button
                          type="button"
                          onClick={() => handleRevokeDiploma(dip.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 text-[11px] font-medium"
                        >
                          Revocar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {diplomas.length === 0 && (
                  <tr><td colSpan={5} className="p-6 text-center text-text-muted">Aún no se han emitido diplomas finales.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Tabla de Certificados individuales por curso */}
          <div className="rounded-2xl bg-bg-card border border-border-card overflow-x-auto">
            <div className="p-4 border-b border-border-card text-xs font-semibold text-text-main">
              Certificados individuales por curso ({certificates.length})
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border-card text-[11px] uppercase text-text-muted">
                <tr>
                  <th className="p-3.5">Código único</th>
                  <th className="p-3.5">Estudiante</th>
                  <th className="p-3.5">Curso</th>
                  <th className="p-3.5">Estado</th>
                  <th className="p-3.5">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-card">
                {certificates.map((cert) => (
                  <tr key={cert.id}>
                    <td className="p-3.5 font-mono text-primary">{cert.certificateCode}</td>
                    <td className="p-3.5 text-text-main">{cert.student?.fullName}</td>
                    <td className="p-3.5 text-text-muted">{cert.course?.title}</td>
                    <td className="p-3.5">{cert.revoked ? 'Revocado' : 'Vigente'}</td>
                    <td className="p-3.5">
                      {!cert.revoked && (
                        <button
                          type="button"
                          onClick={() => handleRevokeCert(cert.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 text-[11px] font-medium"
                        >
                          Revocar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {certificates.length === 0 && (
                  <tr><td colSpan={5} className="p-6 text-center text-text-muted">Aún no se han emitido certificados individuales.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
