import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import {
  ShieldCheck, Activity, Search, AlertTriangle, ShieldAlert, CheckCircle2,
  FileText, Users, Eye, Database, Lock, Mail, Link as LinkIcon, MessageSquare,
  Image as ImageIcon, Briefcase, Headphones, GraduationCap, ChevronRight, Download,
  ArrowRight, Shield, Layers, HelpCircle, AlertOctagon, History, UserCheck,
  Smartphone, Monitor, LogOut, CheckSquare, Compass, Filter, RefreshCw,
  Sun, Moon, Menu, X, Building2, DollarSign, Trash2, Plus, Bell, ChevronLeft, Info,
  LayoutDashboard, ScanSearch, Radar, Landmark, Clock, BellRing, BookOpen,
  PlayCircle, Flag, HeartHandshake, UserCircle2, SlidersHorizontal, FolderKanban,
  ClipboardCheck, UserX, Fingerprint, BarChart3, Award, Globe, MessagesSquare,
  Receipt, LifeBuoy, Lightbulb, MessageCircle, ChevronDown, Cloud, EyeOff
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';
import Login3DBackground from './components/Login3DBackground';
import IntegrationsDashboard from './components/IntegrationsDashboard';
import AdminAcademyManager from './components/AdminAcademyManager';
import UserAcademyLMS from './components/UserAcademyLMS';
import VerifyCertificatePage from './components/VerifyCertificatePage';
import UserProgressCharts from './components/UserProgressCharts';
import AdminAnalyticsCharts from './components/AdminAnalyticsCharts';
import {
  AdminUsersCrud,
  AdminThreatsCrud,
  AdminRagCrud,
  AdminReportsCrud,
} from './components/AdminCrudsPanel';
import {
  AdminMediaLibraryCrud,
  AdminDeletionRequestsCrud,
  AdminDailyTipsCrud,
  AdminPoliciesCrud,
  AdminCoachScenariosCrud,
  AdminDomainsAndAgentsCrud,
} from './components/AdminExtendedCruds';

const LandingPage = lazy(() => import('./components/landing/LandingPage'));

export default function App() {
  const { user, login, logout, setSession, updateUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const chatEndRef = useRef(null);

  // Determina el dashboard exclusivo según el rol de la sesión iniciada
  const getDashboardForRole = (role) => {
    if (role === 'ROLE_ADMIN') return '06 Dashboard administrador';
    if (role === 'ROLE_SECURITY_ANALYST') return '05 Dashboard analista';
    if (role === 'ROLE_AUDITOR') return '07 Dashboard auditor';
    return '04 Dashboard usuario';
  };

  const userDashboard = user ? getDashboardForRole(user.role) : '01 Login';

  // Vista activa: si hay sesión iniciada abre su panel; si no, abre Landing pública
  const [activeScreen, setActiveScreen] = useState(() => (user ? getDashboardForRole(user.role) : '00 Landing'));
  const [previewMode, setPreviewMode] = useState('RESPONSIVE'); // 'RESPONSIVE' | 'DESKTOP' | 'MOBILE'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [agentsSubmenuOpen, setAgentsSubmenuOpen] = useState(false);
  const [featureSearch, setFeatureSearch] = useState('');
  const [floatingChatOpen, setFloatingChatOpen] = useState(false);
  const [systemOnline, setSystemOnline] = useState(true);

  useEffect(() => {
    fetch('/health')
      .then((r) => r.json())
      .then((d) => setSystemOnline(d?.status === 'ONLINE'))
      .catch(() => setSystemOnline(false));
  }, []);

  const navigateTo = (screenId) => {
    setActiveScreen(screenId);
    setAgentResult(null);
    setAgentError('');
    setAuthMsg({ text: '', isError: false });
    setRegMsg({ text: '', isError: false });
    setResetMsg({ text: '', isError: false });
    setProfileMsg({ text: '', isError: false });
    setMobileMenuOpen(false);
  };

  // Guardia estricta de sesión y autorización por rol (RBAC en interfaz)
  useEffect(() => {
    const publicScreens = ['00 Landing', '01 Login', '02 Registro', '03 Recuperación', '18 Política de privacidad', '19 Términos y condiciones', '21 Estado de baja'];
    if (!user) {
      if (!publicScreens.includes(activeScreen)) {
        setActiveScreen('00 Landing');
      }
      return;
    }

    // Si ya inició sesión, no mezclar pantallas de Landing/Login/Registro
    if (['00 Landing', '01 Login', '02 Registro', '03 Recuperación'].includes(activeScreen)) {
      setActiveScreen(getDashboardForRole(user.role));
      return;
    }

    // Validar acceso a dashboards y módulos según el rol de la sesión (RBAC estricto)
    const role = user.role || 'ROLE_USER';
    const isAdminOnly = [
      '14 Administración',
      '06 Dashboard administrador',
      '34 Gestión Academia LMS',
      '35 Gestión de usuarios',
      '37 Biblioteca Multimedia Drive',
      '38 Consejos del Día',
      '39 Simulaciones SafeCoach',
      '40 Dominios y Agentes'
    ].includes(activeScreen);
    const isAuditAllowed = ['16 Gobernanza y bitácoras', '22 Gestión de bajas', '07 Dashboard auditor'].includes(activeScreen);
    const isAnalystAllowed = ['15 Documentos RAG', '05 Dashboard analista'].includes(activeScreen);
    const isStudentOnly = ['33 Academia', '04 Dashboard usuario'].includes(activeScreen);

    if (isAdminOnly && role !== 'ROLE_ADMIN') {
      setActiveScreen(getDashboardForRole(role));
    } else if (role === 'ROLE_ADMIN' && isStudentOnly) {
      setActiveScreen(activeScreen === '33 Academia' ? '34 Gestión Academia LMS' : '06 Dashboard administrador');
    } else if (isAuditAllowed && !['ROLE_ADMIN', 'ROLE_AUDITOR'].includes(role)) {
      setActiveScreen(getDashboardForRole(role));
    } else if (isAnalystAllowed && !['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST'].includes(role)) {
      setActiveScreen(getDashboardForRole(role));
    }
  }, [user, activeScreen]);

  // Estados de inputs
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMsg, setAuthMsg] = useState({ text: '', isError: false });

  // Registro (RF-01)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regGender, setRegGender] = useState('');
  const [regPass, setRegPass] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [regTerms, setRegTerms] = useState(true);
  const [regLoading, setRegLoading] = useState(false);
  const [regMsg, setRegMsg] = useState({ text: '', isError: false });

  // Recuperación (RF-03)
  const [recoverEmail, setRecoverEmail] = useState('');
  const [recoverMsg, setRecoverMsg] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetMsg, setResetMsg] = useState({ text: '', isError: false });

  // Perfil (RF-19) - Sincronizado siempre con la sesión activa
  const [profileName, setProfileName] = useState(user?.fullName || '');
  const [profilePhone, setProfilePhone] = useState(user?.phoneNumber || '');
  const [profileMsg, setProfileMsg] = useState({ text: '', isError: false });

  useEffect(() => {
    setProfileName(user?.fullName || '');
    setProfilePhone(user?.phoneNumber || '');
  }, [user]);

  // Historial Real (RF-14) + Búsqueda y Filtros
  const [historyList, setHistoryList] = useState([]);
  const [historyActionMsg, setHistoryActionMsg] = useState({ text: '', isError: false });
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');

  // Dashboards Métricas y Actividad Semanal Real (RF-05)
  const [dashboardMetrics, setDashboardMetrics] = useState([
    { label: 'Análisis', value: 0 },
    { label: 'Alertas', value: 0 },
    { label: 'Sin alertas', value: 0 }
  ]);
  const [weeklyActivity, setWeeklyActivity] = useState([]);

  // Agentes (Escáner + MailGuard extra + OfferGuard extra + VisionGuard archivo Base64 / URL)
  const [agentInput, setAgentInput] = useState('');
  const [mailFrom, setMailFrom] = useState('');
  const [mailSubject, setMailSubject] = useState('');
  const [mailHeaders, setMailHeaders] = useState('');
  const [offerCompany, setOfferCompany] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptImageUrl, setReceiptImageUrl] = useState('');
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentError, setAgentError] = useState('');
  const [agentResult, setAgentResult] = useState(null);

  // Agente 6: SafeAssistant Chat interactivo
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'bot',
      text: 'Hola, soy SafeAssistant. Puedo orientarte sobre estafas en SINPE Móvil, SMS falsos del Ministerio de Hacienda, suplantación bancaria o llamadas carcelarias en Costa Rica. ¿Qué deseas verificar hoy?',
      tips: ['Nunca compartas códigos token u OTP', 'Verifica siempre en tu aplicación bancaria oficial']
    }
  ]);

  // Agente 7: SafeCoach Simulador interactivo
  const [coachCategory, setCoachCategory] = useState('SINPE_MOVIL');
  const [coachDifficulty, setCoachDifficulty] = useState('MEDIA');
  const [coachScenario, setCoachScenario] = useState(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState('');
  const [coachSelectedOption, setCoachSelectedOption] = useState(null);

  // Agente 8: ThreatIntel CR + Centro de Amenazas
  const [threatOverview, setThreatOverview] = useState(null);
  // Notificaciones y Automatizaciones n8n
  const [notifications, setNotifications] = useState([]);
  const [workflowExecutions, setWorkflowExecutions] = useState([]);
  const [workflowSummary, setWorkflowSummary] = useState({ total: 0, completed: 0, failed: 0, pending: 0 });
  const [alertForm, setAlertForm] = useState({
    title: '',
    category: 'PHISHING_BANCARIO',
    severity: 'MODERADA',
    description: '',
    recommendedAction: ''
  });
  const [alertMsg, setAlertMsg] = useState({ text: '', isError: false });

  // Reportes Ciudadanos (Pantalla 13)
  const [reportsList, setReportsList] = useState([]);
  const [reportForm, setReportForm] = useState({
    incidentType: 'Falso Comprobante SINPE',
    suspectEntity: '',
    scamEvidence: '',
    lossAmountCrc: ''
  });
  const [reportMsg, setReportMsg] = useState({ text: '', isError: false });

  // SafeDoc AI: Generador Automático de Documentación con IA (OpenRouter + MySQL)
  const [aiDocType, setAiDocType] = useState('EJECUTIVO_CIBERSEGURIDAD');
  const [aiDocNotes, setAiDocNotes] = useState('');
  const [aiDocLoading, setAiDocLoading] = useState(false);
  const [aiDocResult, setAiDocResult] = useState(null);
  const [aiDocError, setAiDocError] = useState('');

  // Academia Digital (Pantalla 12) + Quiz interactivo y progreso
  const [academyModules, setAcademyModules] = useState([]);
  const [academyActionMsg, setAcademyActionMsg] = useState({ text: '', isError: false });
  const [activeLesson, setActiveLesson] = useState(null);
  const [lessonQuizChoice, setLessonQuizChoice] = useState(null);
  const [completedLessonIds, setCompletedLessonIds] = useState([]);
  const [academyFilter, setAcademyFilter] = useState('TODOS');

  // Administración (14), RAG (15), Gobernanza (16), Bajas Ley 8968 (22)
  const [agentsStatus, setAgentsStatus] = useState([]);
  const [openRouterConfigured, setOpenRouterConfigured] = useState(false);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminError, setAdminError] = useState('');
  const [adminActionMsg, setAdminActionMsg] = useState({ text: '', isError: false });
  const [ragDocs, setRagDocs] = useState([]);
  const [ragForm, setRagForm] = useState({ title: '', category: 'MODUS_OPERANDI', content: '' });
  const [ragMsg, setRagMsg] = useState({ text: '', isError: false });
  const [govPolicies, setGovPolicies] = useState([]);
  const [policyForm, setPolicyForm] = useState({ version: '', title: '', content: '' });
  const [policyMsg, setPolicyMsg] = useState({ text: '', isError: false });
  const [deletionResult, setDeletionResult] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('safelink_deletion_result')) || { ok: null, message: '' };
    } catch {
      return { ok: null, message: '' };
    }
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [govError, setGovError] = useState('');
  const [deletionRequests, setDeletionRequests] = useState([]);
  const [deletionError, setDeletionError] = useState('');
  const [deletionActionMsg, setDeletionActionMsg] = useState('');

  // Progreso académico real del usuario en el Dashboard
  const [userLmsCourses, setUserLmsCourses] = useState([]);
  const [userLmsResults, setUserLmsResults] = useState([]);
  const [userLmsCertsCount, setUserLmsCertsCount] = useState(0);
  const [activeDailyTip, setActiveDailyTip] = useState(null);

  // Analítica académica real en el Dashboard de Administrador
  const [adminLmsStats, setAdminLmsStats] = useState(null);
  const [adminLmsCourses, setAdminLmsCourses] = useState([]);
  const [adminLmsStudents, setAdminLmsStudents] = useState([]);
  const [adminLmsAttempts, setAdminLmsAttempts] = useState([]);
  const [adminLmsInitialTab, setAdminLmsInitialTab] = useState('courses');

  // APIs Externas Oficiales de Costa Rica (Hacienda & BCCR)
  const [haciendaCedula, setHaciendaCedula] = useState('3101012019');
  const [haciendaResult, setHaciendaResult] = useState(null);
  const [haciendaLoading, setHaciendaLoading] = useState(false);
  const [bccrData, setBccrData] = useState(null);

  // Menú lateral independiente por rol (RBAC estricto: ADMIN vs USER)
  const menuItems = user?.role === 'ROLE_ADMIN'
    ? [
        { id: '06 Dashboard administrador', label: 'Dashboard Admin', icon: LayoutDashboard },
        { id: '34 Gestión Academia LMS', label: 'Academia Segura (LMS)', icon: BookOpen },
        { id: '13 Reportes', label: 'Reportes de seguridad', icon: Flag },
        { id: '11 Centro de amenazas', label: 'Gestión de amenazas', icon: BellRing },
        { id: '17 Perfil', label: 'Mi perfil admin', icon: UserCircle2 }
      ]
    : [
        { id: userDashboard, label: 'Mi dashboard', icon: LayoutDashboard },
        { id: '08 Centro de análisis', label: 'Nuevo análisis', icon: ScanSearch },
        { id: '23 MailGuard', label: 'Agentes IA', icon: Radar },
        { id: '31 Reputación externa', label: 'Hacienda & BCCR', icon: Landmark },
        { id: '09 Historial', label: 'Historial de análisis', icon: Clock },
        { id: '11 Centro de amenazas', label: 'Mis alertas', icon: BellRing },
        { id: '33 Academia', label: 'Academia Segura', icon: BookOpen },
        { id: '12 Academia digital', label: 'Información', icon: PlayCircle },
        { id: '13 Reportes', label: 'Mis reportes', icon: Flag },
        { id: '32 Quienes somos', label: 'Quiénes somos', icon: HeartHandshake },
        { id: '17 Perfil', label: 'Mi cuenta', icon: UserCircle2 }
      ];

  // Módulos adicionales visibles SOLO según el rol autenticado (RBAC)
  const roleMenuItems = [
    ...(user?.role === 'ROLE_ADMIN'
      ? [
          { id: '35 Gestión de usuarios', label: 'Gestión de usuarios', icon: Users },
          { id: '37 Biblioteca Multimedia Drive', label: 'Biblioteca Drive', icon: Cloud },
          { id: '38 Consejos del Día', label: 'Consejos del día', icon: Lightbulb },
          { id: '39 Simulaciones SafeCoach', label: 'Escenarios SafeCoach', icon: Compass },
          { id: '40 Dominios y Agentes', label: 'Dominios y Agentes', icon: Globe },
          { id: '14 Administración', label: 'Integraciones y APIs', icon: SlidersHorizontal }
        ]
      : []),
    ...(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST'].includes(user?.role)
      ? [{ id: '15 Documentos RAG', label: 'Base de conocimiento RAG', icon: FolderKanban }]
      : []),
    ...(['ROLE_ADMIN', 'ROLE_AUDITOR'].includes(user?.role)
      ? [
          { id: '16 Gobernanza y bitácoras', label: 'Políticas y gobernanza', icon: ClipboardCheck },
          { id: '22 Gestión de bajas', label: 'Bajas Ley 8968', icon: UserX }
        ]
      : [])
  ];

  // Submenú de los 9 Agentes IA (con icono propio)
  const agentTabs = [
    { id: '23 MailGuard', label: 'MailGuard', icon: Mail },
    { id: '24 LinkGuard', label: 'LinkGuard', icon: Globe },
    { id: '25 ScamGuard', label: 'ScamGuard', icon: MessagesSquare },
    { id: '26 VisionGuard', label: 'VisionGuard', icon: Receipt },
    { id: '27 OfferGuard', label: 'OfferGuard', icon: Briefcase },
    { id: '36 CallGuard', label: 'CallGuard', icon: Smartphone },
    { id: '28 SafeAssistant', label: 'SafeAssistant', icon: LifeBuoy },
    { id: '29 SafeCoach', label: 'SafeCoach', icon: Compass },
    { id: '30 ThreatIntel', label: 'ThreatIntel', icon: Radar }
  ];

  // Auto-scroll del chat SafeAssistant
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  // Cargar métricas dinámicas y actividad semanal real desde MySQL (con token JWT)
  useEffect(() => {
    if (!user) return;
    const token = localStorage.getItem('safelink_token');
    const authHeaders = token ? { 'Authorization': `Bearer ${token}` } : {};
    let roleQuery = 'ROLE_USER';
    if (activeScreen.includes('analista')) roleQuery = 'ROLE_SECURITY_ANALYST';
    else if (activeScreen.includes('administrador')) roleQuery = 'ROLE_ADMIN';
    else if (activeScreen.includes('auditor')) roleQuery = 'ROLE_AUDITOR';

    fetch(`/api/analysis/dashboard-metrics?role=${roleQuery}`, { headers: authHeaders })
      .then(res => res.json())
      .then(d => {
        if (d.success && d.metrics) setDashboardMetrics(d.metrics);
        if (d.success && Array.isArray(d.weeklyActivity)) setWeeklyActivity(d.weeklyActivity);
      })
      .catch(() => {});
  }, [activeScreen, user]);

  // Cargar datos reales de MySQL según la pantalla activa
  useEffect(() => {
    const token = localStorage.getItem('safelink_token');
    const authHeaders = token ? { 'Authorization': `Bearer ${token}` } : {};

    if (activeScreen === '09 Historial' || activeScreen.includes('Dashboard')) {
      fetch('/api/analysis/history', { headers: authHeaders })
        .then(res => res.json())
        .then(d => { if (d.success && d.data) setHistoryList(d.data); })
        .catch(() => {});
      if (token) {
        fetch('/api/workflows/notifications', { headers: authHeaders })
          .then(res => res.json())
          .then(d => { if (d.success && Array.isArray(d.data)) setNotifications(d.data); })
          .catch(() => {});
      }
      if (token && activeScreen === '04 Dashboard usuario') {
        Promise.all([
          fetch('/api/academy/my-courses', { headers: authHeaders }).then(r => r.json()).catch(() => ({})),
          fetch('/api/academy/my-progress', { headers: authHeaders }).then(r => r.json()).catch(() => ({})),
          fetch('/api/academy/my-results', { headers: authHeaders }).then(r => r.json()).catch(() => ({})),
          fetch('/api/admin-config/daily-tips/active').then(r => r.json()).catch(() => ({}))
        ]).then(([cData, pData, rData, tipData]) => {
          if (cData?.success && Array.isArray(cData.data)) setUserLmsCourses(cData.data);
          if (pData?.success && pData.data) {
            if (Array.isArray(pData.data.completedLessonIds)) setCompletedLessonIds(pData.data.completedLessonIds);
            setUserLmsCertsCount(Number(pData.data.certificatesCount) || 0);
          }
          if (rData?.success && Array.isArray(rData.data)) setUserLmsResults(rData.data);
          if (tipData?.success && tipData.data) setActiveDailyTip(tipData.data);
        });
      }
      if (token && activeScreen === '06 Dashboard administrador' && user?.role === 'ROLE_ADMIN') {
        Promise.all([
          fetch('/api/admin/academy/statistics', { headers: authHeaders }).then(r => r.json()).catch(() => ({})),
          fetch('/api/admin/academy/courses', { headers: authHeaders }).then(r => r.json()).catch(() => ({})),
          fetch('/api/admin/academy/students', { headers: authHeaders }).then(r => r.json()).catch(() => ({})),
          fetch('/api/admin/academy/attempts', { headers: authHeaders }).then(r => r.json()).catch(() => ({}))
        ]).then(([stData, cData, sData, aData]) => {
          if (stData?.success) setAdminLmsStats(stData.data || null);
          if (cData?.success && Array.isArray(cData.data)) setAdminLmsCourses(cData.data);
          if (sData?.success && Array.isArray(sData.data)) setAdminLmsStudents(sData.data);
          if (aData?.success && Array.isArray(aData.data)) setAdminLmsAttempts(aData.data);
        });
      }
    }

    if (activeScreen === '11 Centro de amenazas' || activeScreen === '30 ThreatIntel') {
      fetch('/api/agents/threat-intel/overview')
        .then(res => res.json())
        .then(d => { if (d.success && d.data) setThreatOverview(d.data); })
        .catch(() => {});
    }

    if (activeScreen === '12 Academia digital' || activeScreen === '33 Academia') {
      fetch('/api/academy/modules')
        .then(res => res.json())
        .then(d => { if (d.success && d.data) setAcademyModules(d.data); })
        .catch(() => {});
      if (token) {
        fetch('/api/academy/progress', { headers: authHeaders })
          .then(res => res.json())
          .then(d => {
            if (d.success && Array.isArray(d.data)) {
              setCompletedLessonIds(d.data.filter(p => p.completed).map(p => p.lessonId));
            }
          })
          .catch(() => {});
      }
    }

    if (activeScreen === '13 Reportes') {
      fetch('/api/reports')
        .then(res => res.json())
        .then(d => { if (d.success && d.data) setReportsList(d.data); })
        .catch(() => {});
    }

    if (activeScreen === '14 Administración') {
      setAdminError('');
      fetch('/api/agents/status')
        .then(res => res.json())
        .then(d => {
          if (d.success && d.data) {
            setAgentsStatus(d.data);
            setOpenRouterConfigured(Boolean(d.openRouterConfigured));
          }
        })
        .catch(() => {});

      fetch('/api/governance/users', { headers: authHeaders })
        .then(res => res.json())
        .then(d => {
          if (d.success && d.data) setAdminUsers(d.data);
          else setAdminError(d.message || 'Inicie sesión como Administrador para ver el directorio de usuarios.');
        })
        .catch(() => setAdminError('Error al conectar con el servicio de administración.'));

      fetch('/api/workflows/executions', { headers: authHeaders })
        .then(res => res.json())
        .then(d => {
          if (d.success) {
            setWorkflowExecutions(d.data || []);
            if (d.summary) setWorkflowSummary(d.summary);
          }
        })
        .catch(() => {});
    }

    if (activeScreen === '15 Documentos RAG') {
      fetch('/api/governance/rag-documents')
        .then(res => res.json())
        .then(d => { if (d.success && d.data) setRagDocs(d.data); })
        .catch(() => {});
    }

    if (activeScreen === '16 Gobernanza y bitácoras') {
      setGovError('');
      fetch('/api/governance/policies')
        .then(res => res.json())
        .then(d => { if (d.success && d.data) setGovPolicies(d.data); })
        .catch(() => {});

      fetch('/api/governance/audit-logs', { headers: authHeaders })
        .then(res => res.json())
        .then(d => {
          if (d.success && d.data) setAuditLogs(d.data);
          else setGovError(d.message || 'Inicie sesión con rol AUDITOR o ADMIN para ver la bitácora inmutable.');
        })
        .catch(() => setGovError('Error al consultar bitácora de auditoría.'));
    }

    if (activeScreen === '22 Gestión de bajas') {
      setDeletionError('');
      fetch('/api/governance/data-deletion-requests', { headers: authHeaders })
        .then(res => res.json())
        .then(d => {
          if (d.success && d.data) setDeletionRequests(d.data);
          else setDeletionError(d.message || 'Inicie sesión como ADMIN o AUDITOR para revisar las bajas Ley 8968.');
        })
        .catch(() => setDeletionError('Error al consultar solicitudes de baja.'));
    }

    if (activeScreen === '29 SafeCoach') {
      loadCoachScenario(coachCategory, coachDifficulty);
    }

    if (activeScreen === '31 Reputación externa' && !bccrData) {
      fetch('/api/external/bccr-exchange-rate')
        .then(res => res.json())
        .then(data => setBccrData(data))
        .catch(() => {});
    }
  }, [activeScreen]);

  const loadCoachScenario = async (category, difficulty = coachDifficulty) => {
    setCoachCategory(category);
    setCoachDifficulty(difficulty);
    setCoachSelectedOption(null);
    setCoachLoading(true);
    setCoachError('');
    try {
      const res = await fetch(`/api/agents/coach/simulation?category=${category}&difficulty=${difficulty}`);
      const d = await res.json();
      if (d.success && d.data) setCoachScenario(d.data);
      else setCoachError(d.message || 'No se pudo cargar la simulación.');
    } catch {
      setCoachError('Error al conectar con SafeCoach.');
    } finally {
      setCoachLoading(false);
    }
  };

  const handleSendChat = async (e, overrideText = null) => {
    if (e) e.preventDefault();
    const trimmed = (overrideText ?? chatInput).trim();
    if (!trimmed || chatLoading) return;

    const userMsg = { sender: 'user', text: trimmed };
    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    if (!overrideText) setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/agents/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, conversationHistory: chatMessages })
      });
      const data = await res.json();
      if (data.success && data.data) {
        setChatMessages(prev => [
          ...prev,
          { sender: 'bot', text: data.data.reply, tips: data.data.guidanceTips || [], provider: data.data.provider }
        ]);
      } else {
        setChatMessages(prev => [
          ...prev,
          { sender: 'bot', text: data.message || 'No se pudo procesar tu consulta en este momento.', tips: [] }
        ]);
      }
    } catch {
      setChatMessages(prev => [
        ...prev,
        { sender: 'bot', text: 'No se pudo conectar con SafeAssistant en este momento.', tips: [] }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleCreateReport = async (e) => {
    e.preventDefault();
    setReportMsg({ text: '', isError: false });
    const token = localStorage.getItem('safelink_token');
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(reportForm)
      });
      const data = await res.json();
      if (data.success && data.data) {
        setReportsList(prev => [data.data, ...prev]);
        setReportForm({ incidentType: 'Falso Comprobante SINPE', suspectEntity: '', scamEvidence: '', lossAmountCrc: '' });
        setReportMsg({ text: data.message || 'Reporte guardado exitosamente.', isError: false });
      } else {
        setReportMsg({ text: data.message || 'Revise los datos del reporte.', isError: true });
      }
    } catch {
      setReportMsg({ text: 'Error al conectar con el backend.', isError: true });
    }
  };

  const handleUpdateReportStatus = async (reportId, newStatus) => {
    setReportMsg({ text: '', isError: false });
    const token = localStorage.getItem('safelink_token');
    try {
      const res = await fetch(`/api/reports/${reportId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (data.success) {
        setReportsList(prev => prev.map(r => (r.id === reportId ? { ...r, status: newStatus } : r)));
        setReportMsg({ text: `Estado del reporte #${reportId} actualizado a ${newStatus}.`, isError: false });
      } else {
        setReportMsg({ text: data.message || 'Solo analistas o administradores pueden cambiar estados.', isError: true });
      }
    } catch {
      setReportMsg({ text: 'Error al actualizar estado.', isError: true });
    }
  };

  // SafeDoc AI: Generar documentación automática en Markdown desde MySQL + OpenRouter
  const handleGenerateAiDoc = async (e) => {
    if (e) e.preventDefault();
    setAiDocLoading(true);
    setAiDocError('');
    const token = localStorage.getItem('safelink_token');
    try {
      const res = await fetch('/api/reports/generate-ai-doc', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          reportType: aiDocType,
          customNotes: aiDocNotes
        })
      });
      const data = await res.json();
      if (data.success && data.data) {
        setAiDocResult(data.data);
      } else {
        setAiDocError(data.message || 'No se pudo generar la documentación.');
      }
    } catch {
      setAiDocError('Error al conectar con el generador SafeDoc AI.');
    } finally {
      setAiDocLoading(false);
    }
  };

  // Exportar documentación generada por IA en Markdown (.md)
  const handleDownloadAiDocMarkdown = () => {
    if (!aiDocResult?.markdown) return;
    const blob = new Blob([aiDocResult.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${aiDocResult.docCode || 'SafeLink-Documentacion'}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Exportar documentación generada por IA como Word (.doc) o vista imprimible PDF
  const buildFormattedDocHtml = (doc) => {
    const escaped = (doc.markdown || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/^### (.*)$/gm, '<h3>$1</h3>')
      .replace(/^## (.*)$/gm, '<h2>$1</h2>')
      .replace(/^# (.*)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br/>');

    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>${doc.docCode} - ${doc.title}</title>
<style>
  body { font-family: Arial, sans-serif; color: #181126; max-width: 820px; margin: 32px auto; line-height: 1.6; padding: 0 20px; }
  h1 { color: #7E22CE; border-bottom: 2px solid #A855F7; padding-bottom: 8px; }
  h2 { color: #581C87; margin-top: 24px; }
  h3 { color: #6B21A8; }
  code { background: #F3E8FF; padding: 2px 5px; border-radius: 4px; font-family: Consolas, monospace; }
  .meta { font-size: 12px; color: #6B7280; margin-bottom: 18px; }
</style>
</head>
<body>
  <div class="meta">SafeLink AI · Documentación Automática (${doc.provider}) · Código: ${doc.docCode}</div>
  <div>${escaped}</div>
</body>
</html>`;
  };

  const handleDownloadAiDocWord = () => {
    if (!aiDocResult) return;
    const html = buildFormattedDocHtml(aiDocResult);
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${aiDocResult.docCode || 'SafeLink-Reporte'}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintAiDocPdf = () => {
    if (!aiDocResult) return;
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) return;
    win.document.write(buildFormattedDocHtml(aiDocResult));
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  // Descarga real del informe preventivo en archivo .txt
  const handleExportReport = (record) => {
    const r = record || {
      id: 'ANL-DEMO',
      targetType: 'URL',
      verdict: 'ALTO_RIESGO',
      riskScore: 88,
      redactedInput: 'dominio-ejemplo.invalid',
      indicators: ['Suplantación de identidad', 'Lenguaje de urgencia'],
      summary: 'Verificar mediante canales oficiales',
      createdAt: new Date().toISOString()
    };

    const content = [
      '======================================================',
      '  SAFELINK AI - INFORME PREVENTIVO DE CIBERSEGURIDAD  ',
      '  Costa Rica · Antes de confiar, verifica             ',
      '======================================================',
      `ID de Análisis: ${r.id || 'N/A'}`,
      `Fecha: ${new Date(r.createdAt || Date.now()).toLocaleString('es-CR')}`,
      `Tipo de Vector: ${r.targetType || 'GENERAL'}`,
      `Veredicto Preventivo: ${r.verdict}`,
      `Índice de Riesgo: ${r.riskScore} / 100`,
      '',
      '--- Evidencia Sanitizada (Ley 8968) ---',
      r.redactedInput || '',
      '',
      '--- Indicadores Detectados ---',
      ...(r.indicators || []).map((ind, idx) => `${idx + 1}. ${ind}`),
      '',
      '--- Recomendación Preventiva ---',
      r.summary || 'Verifique siempre en canales oficiales.',
      '',
      'Nota: Informe orientativo preventivo. No constituye dictamen judicial.'
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SafeLink-Informe-${r.id || 'preventivo'}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Consulta en tiempo real de Ministerio de Hacienda
  const handleQueryHacienda = async (e) => {
    if (e) e.preventDefault();
    setHaciendaLoading(true);
    setHaciendaResult(null);
    try {
      const res = await fetch(`/api/external/hacienda/${haciendaCedula}`);
      const data = await res.json();
      setHaciendaResult(data);
    } catch {
      setHaciendaResult({ success: false, message: 'No se pudo conectar con el servicio del Ministerio de Hacienda.' });
    } finally {
      setHaciendaLoading(false);
    }
  };

  // Handler Login real con MySQL / Modo Demo -> redirige al panel exclusivo del rol autenticado
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthMsg({ text: '', isError: false });
    try {
      const res = await login(loginEmail, loginPass);
      if (res.success) {
        setAuthMsg({ text: 'Acceso seguro concedido.', isError: false });
        const targetDashboard = getDashboardForRole(res.user?.role);
        setTimeout(() => setActiveScreen(targetDashboard), 250);
      } else {
        setAuthMsg({ text: res.message || 'Credenciales inválidas', isError: true });
      }
    } finally {
      setAuthLoading(false);
    }
  };

  // Saludo personalizado distinguiendo género (Bienvenido / Bienvenida)
  const getWelcomeGreeting = (u) => {
    const rawFirst = (u?.fullName || '').trim().split(/\s+/)[0] || '';
    const firstName = rawFirst ? rawFirst.charAt(0).toUpperCase() + rawFirst.slice(1) : '';
    let word = 'Bienvenido';
    if (u?.gender === 'F') {
      word = 'Bienvenida';
    } else if (u?.gender === 'M') {
      word = 'Bienvenido';
    } else if (rawFirst) {
      const n = rawFirst
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      const femaleExplicit = new Set([
        'carmen', 'isabel', 'raquel', 'beatriz', 'nuria', 'nicole', 'michelle', 'jennifer',
        'katherine', 'kimberly', 'stephanie', 'ashley', 'keylin', 'yendry', 'giselle', 'abigail',
        'jazmin', 'miriam', 'lilian', 'ruth', 'esther', 'ingrid', 'astrid', 'evelyn', 'sharon',
        'karen', 'keren', 'carol', 'marisol', 'pilar', 'rocio', 'consuelo', 'amparo', 'mercedes',
        'dolores', 'lourdes', 'soledad', 'aracely', 'nayeli', 'flor', 'luz', 'sol', 'paz', 'ines',
        'irene', 'celeste', 'noemi', 'belen', 'helen', 'wendy', 'cindy', 'kathy', 'jenny', 'nancy'
      ]);
      const maleEndingA = new Set([
        'joshua', 'luca', 'bautista', 'borja', 'nikola', 'mustafa', 'ezra', 'noa', 'garcia', 'sasha'
      ]);
      if (femaleExplicit.has(n) || (n.endsWith('a') && !maleEndingA.has(n))) {
        word = 'Bienvenida';
      }
    }
    return `¡${word}${firstName ? `, ${firstName}` : ''}!`;
  };

  // Evaluación en vivo de seguridad de contraseña (registro de cuentas nuevas)
  const getPasswordChecks = (pwd = '') => {
    const checks = {
      minLength: pwd.length >= 8,
      hasUpper: /[A-Z]/.test(pwd),
      hasLower: /[a-z]/.test(pwd),
      hasNumber: /[0-9]/.test(pwd),
      hasSymbol: /[^A-Za-z0-9\s]/.test(pwd),
    };
    const score = Object.values(checks).filter(Boolean).length;
    const isStrong = score === 5;
    return { ...checks, score, isStrong };
  };

  // Handler Registro real (RF-01)
  const handleRegister = async (e) => {
    e.preventDefault();
    setRegMsg({ text: '', isError: false });
    if (!regTerms) {
      setRegMsg({ text: 'Debe aceptar las políticas de privacidad y términos bajo la Ley 8968.', isError: true });
      return;
    }
    const pwdCheck = getPasswordChecks(regPass);
    if (!pwdCheck.minLength) {
      setRegMsg({ text: 'La contraseña debe tener al menos 8 caracteres.', isError: true });
      return;
    }
    if (!pwdCheck.hasUpper) {
      setRegMsg({ text: 'La contraseña debe incluir al menos una letra mayúscula (A-Z).', isError: true });
      return;
    }
    if (!pwdCheck.hasLower) {
      setRegMsg({ text: 'La contraseña debe incluir al menos una letra minúscula (a-z).', isError: true });
      return;
    }
    if (!pwdCheck.hasNumber) {
      setRegMsg({ text: 'La contraseña debe incluir al menos un número (0-9).', isError: true });
      return;
    }
    if (!pwdCheck.hasSymbol) {
      setRegMsg({ text: 'La contraseña debe incluir al menos un signo especial (ej. ! @ # $ % _ -).', isError: true });
      return;
    }
    setRegLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: regName.trim(),
          email: regEmail.trim(),
          password: regPass,
          phoneNumber: regPhone.trim() || undefined,
          gender: regGender || undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        setRegName('');
        setRegEmail('');
        setRegPhone('');
        setRegGender('');
        setRegPass('');
        setLoginEmail(data.user?.email || '');
        setLoginPass('');
        if (data.token && data.user) {
          setSession(data.user, data.token);
          setActiveScreen(getDashboardForRole(data.user.role));
        } else {
          setAuthMsg({ text: 'Cuenta creada exitosamente. Ingresa tu contraseña para iniciar sesión.', isError: false });
          setActiveScreen('01 Login');
        }
      } else {
        const firstValidationErr = Array.isArray(data.errors) && data.errors[0]?.message;
        setRegMsg({ text: firstValidationErr || data.message || 'No se pudo completar el registro.', isError: true });
      }
    } catch {
      setRegMsg({ text: 'Error al conectar con el servidor.', isError: true });
    } finally {
      setRegLoading(false);
    }
  };

  // Handler Recuperación (RF-03)
  const handleRecover = async (e) => {
    e.preventDefault();
    setRecoverMsg('');
    setResetMsg({ text: '', isError: false });
    try {
      const res = await fetch('/api/auth/recover-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: recoverEmail.trim() })
      });
      const data = await res.json();
      setRecoverMsg(data.message || 'Solicitud procesada.');
      if (data.resetToken) setResetToken(data.resetToken);
    } catch {
      setRecoverMsg('Error al solicitar recuperación.');
    }
  };

  // Handler Restablecer Contraseña (RF-03)
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetMsg({ text: '', isError: false });
    if (newPassword.length < 8) {
      setResetMsg({ text: 'La nueva contraseña debe tener al menos 8 caracteres.', isError: true });
      return;
    }
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetToken, newPassword })
      });
      const data = await res.json();
      if (data.success) {
        setResetToken('');
        setNewPassword('');
        setRecoverEmail('');
        setRecoverMsg('');
        setAuthMsg({ text: data.message || 'Contraseña actualizada. Inicie sesión con su nueva clave.', isError: false });
        setActiveScreen('01 Login');
      } else {
        setResetMsg({ text: data.message || 'Token inválido o expirado.', isError: true });
      }
    } catch {
      setResetMsg({ text: 'Error al restablecer la contraseña.', isError: true });
    }
  };

  // Handler Actualizar Perfil (RF-19) - Sincroniza AuthContext y localStorage
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg({ text: '', isError: false });
    try {
      const token = localStorage.getItem('safelink_token');
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ fullName: profileName.trim(), phoneNumber: profilePhone.trim() || null })
      });
      const data = await res.json();
      if (data.success) {
        updateUser({ fullName: data.user?.fullName || profileName.trim(), phoneNumber: data.user?.phoneNumber ?? profilePhone.trim() });
        setProfileMsg({ text: 'Perfil actualizado correctamente en la sesión y base de datos.', isError: false });
      } else {
        setProfileMsg({ text: data.message || 'Error al actualizar el perfil.', isError: true });
      }
    } catch {
      setProfileMsg({ text: 'Error al conectar con el servidor.', isError: true });
    }
  };

  // Ejecución real de agente (RF-06 a RF-13) incluyendo MailGuard extra, OfferGuard extra y VisionGuard FormData
  const handleRunAgent = async (codeName) => {
    setAgentError('');
    setAgentResult(null);
    const token = localStorage.getItem('safelink_token');

    if (codeName.includes('vision')) {
      if (!receiptFile && !receiptImageUrl.trim() && !agentInput.trim()) {
        setAgentError('Adjunte una imagen del comprobante SINPE, pegue su URL o escriba el texto visible.');
        return;
      }
    } else if (!agentInput.trim() && !(codeName.includes('mail') && (mailFrom.trim() || mailSubject.trim() || mailHeaders.trim()))) {
      setAgentError('Ingrese el contenido o texto sospechoso antes de iniciar el análisis.');
      return;
    }

    setAgentLoading(true);
    try {
      if (codeName.includes('vision')) {
        const formData = new FormData();
        if (receiptFile) formData.append('receipt', receiptFile);
        if (receiptImageUrl.trim()) formData.append('imageUrl', receiptImageUrl.trim());
        if (agentInput.trim()) formData.append('simulatedText', agentInput.trim());

        const res = await fetch('/api/analysis/scan-receipt', {
          method: 'POST',
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
          body: formData
        });
        const data = await res.json();
        if (data.success && data.data) {
          setAgentResult(data.data);
        } else {
          setAgentError(data.message || 'No se pudo procesar el comprobante SINPE.');
        }
      } else {
        let type = 'TEXT_MESSAGE';
        if (codeName.includes('mail')) type = 'EMAIL';
        else if (codeName.includes('link')) type = 'URL';
        else if (codeName.includes('offer')) type = 'JOB_OFFER';
        else if (codeName.includes('call')) type = 'CALL_REPORT';

        const extra = {};
        if (type === 'EMAIL') {
          if (mailFrom.trim()) extra.from = mailFrom.trim();
          if (mailSubject.trim()) extra.subject = mailSubject.trim();
          if (mailHeaders.trim()) extra.headers = mailHeaders.trim();
        }
        if (type === 'JOB_OFFER' && offerCompany.trim()) {
          extra.companyName = offerCompany.trim();
        }

        const res = await fetch('/api/analysis/scan', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          body: JSON.stringify({
            type,
            content: agentInput.trim() || `${mailSubject.trim()} ${mailFrom.trim()}`.trim(),
            channel: 'WEB',
            extra: Object.keys(extra).length > 0 ? extra : undefined
          })
        });
        const data = await res.json();
        if (data.success && data.data) {
          setAgentResult(data.data);
        } else {
          setAgentError(data.message || data.errors?.[0]?.message || 'No se pudo completar el análisis.');
        }
      }
    } catch {
      setAgentError('No se pudo contactar al backend. Verifique que el servidor Express esté ejecutándose en el puerto 5000.');
    } finally {
      setAgentLoading(false);
    }
  };

  const handleDeleteHistory = async (recordId) => {
    const token = localStorage.getItem('safelink_token');
    setHistoryActionMsg({ text: '', isError: false });
    if (!token) {
      setHistoryActionMsg({ text: 'Inicie sesión para eliminar un registro.', isError: true });
      return;
    }
    try {
      const res = await fetch(`/api/analysis/history/${recordId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setHistoryList(prev => prev.filter(item => item.id !== recordId));
        setHistoryActionMsg({ text: 'Registro eliminado del historial.', isError: false });
      } else {
        setHistoryActionMsg({ text: data.message || 'No se pudo eliminar el registro.', isError: true });
      }
    } catch {
      setHistoryActionMsg({ text: 'Error al conectar con el servicio del historial.', isError: true });
    }
  };

  const handleCompleteLesson = async (lessonId, isCorrect) => {
    const token = localStorage.getItem('safelink_token');
    if (!token) {
      setAcademyActionMsg({ text: 'Inicie sesión para guardar su progreso.', isError: true });
      return;
    }
    try {
      // Sin quiz en la interfaz no hay puntaje real: solo se envía score cuando existe una evaluación
      const payload = isCorrect === undefined ? {} : { score: isCorrect ? 100 : 60 };
      const res = await fetch(`/api/academy/lessons/${lessonId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setCompletedLessonIds(prev => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
        setAcademyActionMsg({ text: 'Progreso de la lección guardado.', isError: false });
      } else {
        setAcademyActionMsg({ text: data.message || 'No se pudo guardar el progreso.', isError: true });
      }
    } catch {
      setAcademyActionMsg({ text: 'Error al conectar con la Academia.', isError: true });
    }
  };

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    setAlertMsg({ text: '', isError: false });
    const token = localStorage.getItem('safelink_token');
    try {
      const res = await fetch('/api/agents/threat-intel/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(alertForm)
      });
      const data = await res.json();
      if (data.success) {
        setAlertMsg({ text: 'Alerta comunitaria publicada.', isError: false });
        setAlertForm({ title: '', category: 'PHISHING_BANCARIO', severity: 'MODERADA', description: '', recommendedAction: '' });
        const fresh = await fetch('/api/agents/threat-intel/overview').then(r => r.json());
        if (fresh.success && fresh.data) setThreatOverview(fresh.data);
      } else {
        setAlertMsg({ text: data.message || 'Error al publicar alerta.', isError: true });
      }
    } catch {
      setAlertMsg({ text: 'Error al conectar con el backend.', isError: true });
    }
  };

  const handleCreatePolicy = async (e) => {
    e.preventDefault();
    setPolicyMsg({ text: '', isError: false });
    const token = localStorage.getItem('safelink_token');
    try {
      const res = await fetch('/api/governance/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(policyForm)
      });
      const data = await res.json();
      if (data.success) {
        setPolicyMsg({ text: data.message || 'Política creada.', isError: false });
        setPolicyForm({ version: '', title: '', content: '' });
        const fresh = await fetch('/api/governance/policies').then(r => r.json());
        if (fresh.success && fresh.data) setGovPolicies(fresh.data);
      } else {
        setPolicyMsg({ text: data.message || 'No se pudo crear la política.', isError: true });
      }
    } catch {
      setPolicyMsg({ text: 'Error al conectar con el backend.', isError: true });
    }
  };

  const handlePublishPolicy = async (policyId) => {
    const token = localStorage.getItem('safelink_token');
    try {
      const res = await fetch(`/api/governance/policies/${policyId}/publish`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setGovPolicies(prev => prev.map(p => (p.id === policyId ? { ...p, status: 'PUBLICADA' } : p)));
        setPolicyMsg({ text: data.message || 'Política publicada.', isError: false });
      } else {
        setPolicyMsg({ text: data.message || 'No se pudo publicar la política.', isError: true });
      }
    } catch {
      setPolicyMsg({ text: 'Error al conectar con el servicio de gobernanza.', isError: true });
    }
  };

  const handleCreateRagDoc = async (e) => {
    e.preventDefault();
    setRagMsg({ text: '', isError: false });
    const token = localStorage.getItem('safelink_token');
    try {
      const res = await fetch('/api/governance/rag-documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(ragForm)
      });
      const data = await res.json();
      if (data.success && data.data) {
        setRagDocs(prev => [data.data, ...prev]);
        setRagForm({ title: '', category: 'MODUS_OPERANDI', content: '' });
        setRagMsg({ text: 'Documento RAG guardado correctamente.', isError: false });
      } else {
        setRagMsg({ text: data.message || 'No se pudo guardar el documento RAG.', isError: true });
      }
    } catch {
      setRagMsg({ text: 'Error al conectar con el backend.', isError: true });
    }
  };

  const handleToggleUserActive = async (targetUser) => {
    setAdminActionMsg({ text: '', isError: false });
    const token = localStorage.getItem('safelink_token');
    try {
      const res = await fetch(`/api/governance/users/${targetUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ isActive: !targetUser.isActive })
      });
      const data = await res.json();
      if (data.success) {
        setAdminUsers(prev => prev.map(u => (u.id === targetUser.id ? { ...u, isActive: !u.isActive } : u)));
        setAdminActionMsg({ text: data.message || `Usuario ${targetUser.isActive ? 'desactivado' : 'activado'}.`, isError: false });
      } else {
        setAdminActionMsg({ text: data.message || 'No se pudo actualizar el usuario.', isError: true });
      }
    } catch {
      setAdminActionMsg({ text: 'Error al conectar con el servicio de administración.', isError: true });
    }
  };

  const isMobilePreview = previewMode === 'MOBILE';
  const isAuthScreen = ['01 Login', '02 Registro', '03 Recuperación'].includes(activeScreen);

  // Determinación de clases de contenedor según el modo seleccionado
  const containerClasses = () => {
    if (isMobilePreview) {
      return 'max-w-[395px] h-[80vh] min-h-[620px] max-h-[820px] relative flex-col border-2 border-primary/40 rounded-[2rem] shadow-2xl mobile-preview';
    }
    if (previewMode === 'DESKTOP') {
      return 'w-full flex-1 flex-row';
    }
    // RESPONSIVE: se adapta al 100% en teléfonos, tablets y monitores
    return 'w-full flex-1 flex-col md:flex-row';
  };

  // Ruta pública de verificación por código QR (/verify-certificate/:code)
  const verifyMatch = typeof window !== 'undefined' ? window.location.pathname.match(/^\/verify-certificate\/([^/]+)$/) : null;
  if (verifyMatch) {
    return (
      <VerifyCertificatePage
        code={decodeURIComponent(verifyMatch[1])}
        onBackHome={() => {
          window.history.pushState({}, '', '/');
          navigateTo('00 Landing');
        }}
      />
    );
  }

  if (!user && activeScreen === '00 Landing') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-bg-main text-text-main flex items-center justify-center">
            <div className="flex items-center gap-3 text-sm font-medium text-text-muted">
              <img src="/logo.png" alt="SafeLink AI" className="h-8 w-auto rounded-lg bg-white/95 p-0.5" />
              <span>Cargando SafeLink AI...</span>
            </div>
          </div>
        }
      >
        <LandingPage
          theme={theme}
          toggleTheme={toggleTheme}
          onNavigateLogin={() => navigateTo('01 Login')}
          onNavigateRegister={() => navigateTo('02 Registro')}
          onNavigatePrivacy={() => navigateTo('18 Política de privacidad')}
          onNavigateTerms={() => navigateTo('19 Términos y condiciones')}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-bg-main text-text-main font-sans flex flex-col transition-colors duration-300">
      
      {/* Barra superior limpia (sin selectores de pantallas ni mezcla de interfaces) */}
      <header className="bg-bg-card border-b border-border-card px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs sticky top-0 z-40">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => navigateTo(user ? userDashboard : '00 Landing')}
            className="flex items-center gap-2 hover:opacity-85 transition shrink-0"
          >
            <img src="/logo.png" alt="SafeLink AI" className="h-8 w-auto object-contain rounded-lg bg-white/95 p-0.5" />
            <span className="font-mono text-lavender font-bold tracking-tight">SAFELINK AI</span>
          </button>
          <span className="hidden md:inline text-[11px] text-text-muted font-mono">
            · Prevención de Fraudes Digitales CR
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {user && (
            <div className="hidden md:flex items-center relative">
              <Search className="w-3.5 h-3.5 text-text-muted absolute left-2.5" />
              <input
                type="text"
                value={featureSearch}
                onChange={(e) => setFeatureSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && featureSearch.trim()) {
                    const q = featureSearch.toLowerCase();
                    const found = [...menuItems, ...roleMenuItems].find((m) => m.label.toLowerCase().includes(q));
                    if (found) {
                      navigateTo(found.id);
                      setFeatureSearch('');
                    }
                  }
                }}
                placeholder="Buscar módulo..."
                aria-label="Buscar módulo"
                className="bg-bg-main border border-border-card rounded-xl pl-8 pr-3 py-1 text-xs text-text-main focus:outline-none focus:border-primary w-40"
              />
            </div>
          )}

          {user && (
            <button
              type="button"
              onClick={() => navigateTo(userDashboard)}
              className="relative p-1.5 rounded-xl bg-bg-elevated border border-border-card text-text-main hover:border-primary transition"
              title="Notificaciones"
              aria-label="Notificaciones"
            >
              <Bell className="w-3.5 h-3.5 text-lavender" />
              {notifications.filter((n) => !n.isRead).length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-alert text-white text-[9px] font-bold flex items-center justify-center">
                  {notifications.filter((n) => !n.isRead).length}
                </span>
              )}
            </button>
          )}

          {/* Botón de Alternancia Modo Claro / Modo Oscuro */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-bg-elevated border border-border-card text-text-main hover:border-primary transition font-mono text-xs"
            title="Alternar Modo Claro / Modo Oscuro"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-yellow-400" />
                <span className="hidden sm:inline">Claro</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-purple-600" />
                <span className="hidden sm:inline">Oscuro</span>
              </>
            )}
          </button>

          {/* Selector de Vista de Dispositivo */}
          <div className="flex items-center bg-bg-main border border-border-card rounded-xl p-0.5">
            <button
              onClick={() => setPreviewMode('RESPONSIVE')}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono transition ${
                previewMode === 'RESPONSIVE' ? 'bg-bg-elevated text-lavender font-bold' : 'text-text-muted hover:text-text-main'
              }`}
              title="Adaptable a cualquier dispositivo"
            >
              Auto
            </button>
            <button
              onClick={() => setPreviewMode('DESKTOP')}
              className={`hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono transition ${
                previewMode === 'DESKTOP' ? 'bg-bg-elevated text-lavender font-bold' : 'text-text-muted hover:text-text-main'
              }`}
            >
              <Monitor className="w-3 h-3" /> PC
            </button>
            <button
              onClick={() => setPreviewMode('MOBILE')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono transition ${
                previewMode === 'MOBILE' ? 'bg-bg-elevated text-lavender font-bold' : 'text-text-muted hover:text-text-main'
              }`}
            >
              <Smartphone className="w-3 h-3" /> Móvil
            </button>
          </div>

          <div className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-bg-main border border-border-card font-mono text-[11px] ${systemOnline ? 'text-safe' : 'text-alert'}`}>
            <span className={`w-2 h-2 rounded-full ${systemOnline ? 'bg-safe animate-pulse' : 'bg-alert'}`}></span>
            {user ? user.role.replace('ROLE_', '') : (systemOnline ? 'EN LÍNEA' : 'SIN CONEXIÓN')}
          </div>
        </div>
      </header>

      {/* Contenedor Adaptable y Responsivo */}
      <div className={`flex-1 flex ${isMobilePreview ? 'justify-center items-center p-3' : 'p-0'} overflow-y-auto`}>
        <div className={`w-full bg-bg-main flex overflow-hidden transition-all ${containerClasses()}`}>

          {/* SIDEBAR PLEGABLE (Solo cuando hay sesión iniciada y en Desktop/Tablet) */}
          {user && (previewMode === 'DESKTOP' || previewMode === 'RESPONSIVE') && !isAuthScreen && (
            <aside className={`${sidebarCollapsed ? 'w-[72px] px-2.5 py-4' : 'w-64 p-4'} bg-[#2E0E4F] border-r border-white/10 flex-col justify-between shrink-0 transition-all duration-200 overflow-y-auto overflow-x-hidden text-white ${
              previewMode === 'RESPONSIVE' ? 'hidden md:flex' : 'flex'
            }`}>
              <div className="space-y-5">
                {/* Logo SafeLink AI + Botón Plegar */}
                <div className={`flex ${sidebarCollapsed ? 'flex-col items-center gap-2.5' : 'items-center justify-between gap-2'}`}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src="/logo.png"
                      alt="SafeLink AI"
                      className={`${sidebarCollapsed ? 'h-9 w-9' : 'h-10 w-auto'} object-contain rounded-lg bg-white/95 p-0.5 shrink-0`}
                    />
                    {!sidebarCollapsed && (
                      <div className="min-w-0">
                        <span className="font-bold text-base text-white tracking-tight block truncate">SafeLink AI</span>
                        <span className="text-[10px] text-purple-200/70 block truncate">Costa Rica</span>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSidebarCollapsed((v) => !v)}
                    className="p-1.5 rounded-lg bg-white/10 border border-white/15 text-purple-200 hover:text-white hover:bg-white/20 transition shrink-0"
                    title={sidebarCollapsed ? 'Expandir menú' : 'Plegar menú'}
                  >
                    {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Subtítulo GENERAL */}
                <div>
                  {!sidebarCollapsed ? (
                    <span className="text-[10px] font-mono uppercase tracking-wider text-purple-200/60 block mb-2 px-3">
                      GENERAL
                    </span>
                  ) : (
                    <div className="h-px bg-white/10 mb-2 mx-1" />
                  )}
                  <nav className="space-y-1">
                    {menuItems.map((item) => {
                      const Icon = item.icon;
                      const isAgentsParent = item.id === '23 MailGuard';
                      const isAgentGroup = isAgentsParent && agentTabs.some(t => t.id === activeScreen);
                      const isActive = activeScreen === item.id || isAgentGroup;

                      if (isAgentsParent) {
                        return (
                          <div key={item.id} className="space-y-1">
                            <button
                              type="button"
                              title={item.label}
                              onClick={() => {
                                if (sidebarCollapsed) {
                                  setSidebarCollapsed(false);
                                  setAgentsSubmenuOpen(true);
                                } else {
                                  setAgentsSubmenuOpen((v) => !v);
                                }
                                if (!isAgentGroup) navigateTo('23 MailGuard');
                              }}
                              className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3.5 py-2.5'} rounded-xl text-xs font-medium transition ${
                                isActive
                                  ? 'bg-[#5B21B6] text-white border border-purple-400/30 shadow-[0_4px_14px_rgba(147,51,234,0.35)] font-semibold'
                                  : 'text-purple-100/80 hover:text-white hover:bg-white/10'
                              }`}
                            >
                              <span className="flex items-center gap-3 min-w-0">
                                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-purple-200/70'}`} />
                                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                              </span>
                              {!sidebarCollapsed && (
                                agentsSubmenuOpen
                                  ? <ChevronDown className="w-3.5 h-3.5 shrink-0 text-purple-200/80" />
                                  : <ChevronRight className="w-3.5 h-3.5 shrink-0 text-purple-200/80" />
                              )}
                            </button>

                            {!sidebarCollapsed && agentsSubmenuOpen && (
                              <div className="ml-4 pl-2.5 border-l border-white/15 space-y-0.5 py-0.5">
                                {agentTabs.map((ag) => {
                                  const AgIcon = ag.icon;
                                  const agActive = activeScreen === ag.id;
                                  return (
                                    <button
                                      key={ag.id}
                                      type="button"
                                      onClick={() => navigateTo(ag.id)}
                                      className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition ${
                                        agActive
                                          ? 'bg-white/15 text-white font-semibold'
                                          : 'text-purple-200/75 hover:text-white hover:bg-white/10'
                                      }`}
                                    >
                                      <AgIcon className={`w-3.5 h-3.5 shrink-0 ${agActive ? 'text-pink-300' : 'text-purple-300/70'}`} />
                                      <span className="truncate">{ag.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      }

                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={item.label}
                          onClick={() => navigateTo(item.id)}
                          className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3.5 py-2.5'} rounded-xl text-xs font-medium transition ${
                            isActive
                              ? 'bg-[#5B21B6] text-white border border-purple-400/30 shadow-[0_4px_14px_rgba(147,51,234,0.35)] font-semibold'
                              : 'text-purple-100/80 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-purple-200/70'}`} />
                          {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {/* Módulos exclusivos del rol autenticado (RBAC) */}
                {roleMenuItems.length > 0 && (
                  <div>
                    {!sidebarCollapsed ? (
                      <span className="text-[10px] font-mono uppercase tracking-wider text-purple-200/60 block mb-2 px-3">
                        GESTIÓN ({user.role.replace('ROLE_', '')})
                      </span>
                    ) : (
                      <div className="h-px bg-white/10 mb-2 mx-1" />
                    )}
                    <nav className="space-y-1">
                      {roleMenuItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeScreen === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            title={item.label}
                            onClick={() => navigateTo(item.id)}
                            className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3.5 py-2.5'} rounded-xl text-xs font-medium transition ${
                              isActive
                                ? 'bg-[#5B21B6] text-white border border-purple-400/30 shadow-[0_4px_14px_rgba(147,51,234,0.35)] font-semibold'
                                : 'text-purple-100/80 hover:text-white hover:bg-white/10'
                            }`}
                          >
                            <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-purple-200/70'}`} />
                            {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                          </button>
                        );
                      })}
                    </nav>
                  </div>
                )}
              </div>

              {/* Botón Cerrar Sesión */}
              <div className="pt-4 border-t border-white/10">
                <button
                  type="button"
                  title="Cerrar sesión"
                  onClick={async () => {
                    await logout();
                    navigateTo('01 Login');
                  }}
                  className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white/10 border border-white/15 text-xs text-purple-100 hover:text-white hover:bg-rose-500/20 hover:border-rose-400/40 transition"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  {!sidebarCollapsed && <span>Cerrar sesión</span>}
                </button>
              </div>
            </aside>
          )}

          {/* MENU DRAWER MÓVIL (Solo cuando hay sesión iniciada) */}
          {user && mobileMenuOpen && (
            <div className={`${isMobilePreview ? 'absolute inset-0' : 'fixed inset-0 md:hidden'} z-50 bg-black/60 backdrop-blur-sm flex`}>
              <div className="w-72 max-w-[82%] bg-bg-card border-r border-border-card p-5 flex flex-col justify-between h-full shadow-2xl overflow-y-auto">
                <div className="space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-border-card">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-lavender" />
                      <span className="font-bold text-sm text-text-main">SafeLink AI</span>
                    </div>
                    <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg bg-bg-elevated text-text-muted hover:text-text-main">
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <nav className="space-y-1">
                    {menuItems.map((item) => {
                      const isAgentGroup = item.id === '23 MailGuard' && agentTabs.some(t => t.id === activeScreen);
                      const isActive = activeScreen === item.id || isAgentGroup;
                      return (
                        <button
                          key={item.id}
                          onClick={() => navigateTo(item.id)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium ${
                            isActive ? 'bg-bg-elevated text-lavender font-bold border border-primary/30' : 'text-text-muted hover:text-text-main'
                          }`}
                        >
                          <item.icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </nav>

                  {roleMenuItems.length > 0 && (
                    <div className="pt-2 border-t border-border-card space-y-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted block mb-1.5 px-2">
                        GESTIÓN ({user.role.replace('ROLE_', '')})
                      </span>
                      {roleMenuItems.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => navigateTo(item.id)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium ${
                            activeScreen === item.id ? 'bg-bg-elevated text-lavender font-bold border border-primary/30' : 'text-text-muted hover:text-text-main'
                          }`}
                        >
                          <item.icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={async () => {
                    await logout();
                    navigateTo('01 Login');
                  }}
                  className="mt-4 w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-bg-main border border-border-card text-xs text-alert"
                >
                  <LogOut className="w-4 h-4" />
                  Cerrar sesión
                </button>
              </div>
              <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
            </div>
          )}

          {/* CONTENIDO CENTRAL */}
          <div className="flex-1 flex flex-col bg-bg-main overflow-hidden min-h-0">
            {/* Header de Vista */}
            <div className={`${isMobilePreview ? 'px-3.5 py-3' : 'p-4'} border-b border-border-card flex items-center justify-between gap-2 bg-bg-card/80 shrink-0`}>
              <div className="flex items-center gap-2 min-w-0">
                {/* Botón Hamburguesa solo cuando hay sesión iniciada */}
                {user && !isAuthScreen && (
                  <button
                    onClick={() => setMobileMenuOpen(true)}
                    className={`p-1.5 rounded-lg border border-border-card bg-bg-elevated text-text-main hover:border-primary transition ${
                      isMobilePreview ? 'inline-flex' : 'inline-flex md:hidden'
                    }`}
                    title="Abrir Menú"
                  >
                    <Menu className="w-4 h-4" />
                  </button>
                )}
                <ShieldCheck className="w-4 h-4 text-lavender shrink-0" />
                <span className="font-bold text-sm tracking-tight text-text-main truncate">SafeLink AI</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted shrink-0">
                {user ? (
                  <span className={`text-text-muted truncate ${isMobilePreview ? 'max-w-[140px]' : 'max-w-[150px] sm:max-w-none'}`}>
                    {isMobilePreview ? user.fullName.split(' ')[0] : user.fullName} (<strong className="text-lavender">{user.role.replace('ROLE_', '')}</strong>)
                  </span>
                ) : (
                  <span className="text-safe">● ACTIVO</span>
                )}
              </div>
            </div>

            {/* ÁREA DE CONTENIDO VARIABLE */}
            <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
              
              {/* ---------------- 01 LOGIN (RF-02) ---------------- */}
              {activeScreen === '01 Login' && (
                <div className="relative min-h-[calc(100vh-10rem)] flex items-center justify-center py-4 sm:py-8">
                  <Login3DBackground />
                  <div className="relative z-10 w-full max-w-5xl mx-auto">
                  <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-bg-card border border-border-card shadow-2xl">
                    {/* Panel izquierdo: Marca e identidad SafeLink AI */}
                    <div className="lg:col-span-5 relative bg-gradient-to-br from-[#2E0E4F] via-[#4C1D75] to-[#7E22CE] text-white p-8 sm:p-10 flex flex-col justify-between overflow-hidden">
                      <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-[#DB2777]/25 blur-3xl pointer-events-none" />
                      <div className="absolute -bottom-20 -left-16 w-64 h-64 rounded-full bg-purple-400/20 blur-3xl pointer-events-none" />

                      <div className="relative z-10 space-y-6">
                        <div className="inline-flex items-center gap-3 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-3.5 py-2">
                          <img
                            src="/logo.png"
                            alt="SafeLink AI - Navega Segura, Evita Estafas"
                            className="h-9 w-auto object-contain rounded-lg bg-white/95 p-0.5"
                          />
                          <div>
                            <p className="text-sm font-bold tracking-tight leading-none">SafeLink AI</p>
                            <p className="text-[11px] text-purple-200/80 mt-0.5">Costa Rica</p>
                          </div>
                        </div>

                        <div className="space-y-3 pt-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 border border-white/15 text-purple-100">
                            <ShieldCheck className="w-3.5 h-3.5 text-pink-300" />
                            Ciberseguridad Ciudadana
                          </span>
                          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">
                            Navega con confianza, evita estafas digitales.
                          </h1>
                          <p className="text-xs sm:text-sm text-purple-100/85 leading-relaxed">
                            Protege tu identidad, tus cuentas y tu dinero con análisis inteligente en tiempo real.
                          </p>
                        </div>

                        <div className="space-y-3 pt-2">
                          <div className="flex items-start gap-3 bg-white/10 border border-white/10 rounded-2xl p-3 backdrop-blur-sm">
                            <ShieldCheck className="w-4 h-4 text-pink-300 shrink-0 mt-0.5" />
                            <p className="text-xs text-purple-50 leading-snug">
                              9 agentes de IA especializados en phishing, SINPE Móvil y suplantación local.
                            </p>
                          </div>
                          <div className="flex items-start gap-3 bg-white/10 border border-white/10 rounded-2xl p-3 backdrop-blur-sm">
                            <Lock className="w-4 h-4 text-purple-200 shrink-0 mt-0.5" />
                            <p className="text-xs text-purple-50 leading-snug">
                              Privacidad y resguardo de datos conforme a la Ley N.° 8968 de Costa Rica.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="relative z-10 pt-8 mt-6 border-t border-white/15 flex items-center justify-between text-[11px] text-purple-200/80">
                        <span>Prevenir · Educar · Proteger</span>
                        <span className="font-mono">v2.0 CR</span>
                      </div>
                    </div>

                    {/* Panel derecho: Formulario de inicio de sesión */}
                    <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center space-y-6">
                      <div className="space-y-1.5">
                        <h2 className="text-2xl font-bold text-text-main tracking-tight">Bienvenido de nuevo</h2>
                        <p className="text-xs sm:text-sm text-text-muted">
                          Ingresa tus credenciales para acceder a tu espacio de seguridad.
                        </p>
                      </div>

                      {authMsg.text && (
                        <div className={`p-3.5 rounded-xl text-xs font-medium border flex items-center gap-2 ${
                          authMsg.isError ? 'bg-alert/10 border-alert/30 text-alert' : 'bg-safe/10 border-safe/30 text-safe'
                        }`}>
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>{authMsg.text}</span>
                        </div>
                      )}

                      <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-text-main mb-1.5">Correo electrónico</label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="email"
                              value={loginEmail}
                              onChange={(e) => setLoginEmail(e.target.value)}
                              placeholder="nombre@correo.com"
                              className="w-full bg-bg-input border border-border-card rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-semibold text-text-main">Contraseña</label>
                            <button
                              type="button"
                              onClick={() => navigateTo('03 Recuperación')}
                              className="text-[11px] font-medium text-primary hover:underline"
                            >
                              ¿Olvidaste tu clave?
                            </button>
                          </div>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="password"
                              value={loginPass}
                              onChange={(e) => setLoginPass(e.target.value)}
                              placeholder="••••••••••"
                              className="w-full bg-bg-input border border-border-card rounded-xl pl-10 pr-4 py-3 text-xs sm:text-sm text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={authLoading}
                          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#6D28D9] via-[#9333EA] to-[#DB2777] hover:opacity-95 disabled:opacity-60 text-xs sm:text-sm font-bold text-white transition shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2"
                        >
                          <span>{authLoading ? 'Verificando credenciales...' : 'Iniciar sesión'}</span>
                          {!authLoading && <ArrowRight className="w-4 h-4" />}
                        </button>
                      </form>

                      <div className="flex items-center justify-center gap-1.5 text-xs text-text-muted">
                        <span>¿No tienes cuenta?</span>
                        <button
                          type="button"
                          onClick={() => navigateTo('02 Registro')}
                          className="font-semibold text-primary hover:underline"
                        >
                          Crear cuenta gratis
                        </button>
                      </div>

                      {/* Accesos rápidos de prueba por rol */}
                      <div className="pt-4 border-t border-border-card space-y-2.5">
                        <span className="block text-[11px] font-medium text-text-muted text-center">
                          Accesos rápidos de prueba por rol
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-medium">
                          <button
                            type="button"
                            onClick={() => { setLoginEmail('admin@safelink.cr'); setLoginPass('SafeLink2026!'); setAuthMsg({ text: '', isError: false }); }}
                            className="py-2 px-3 rounded-xl bg-bg-main border border-border-card hover:border-primary hover:text-primary text-text-main transition"
                          >
                            Admin
                          </button>
                          <button
                            type="button"
                            onClick={() => { setLoginEmail('analyst@safelink.cr'); setLoginPass('SafeLink2026!'); setAuthMsg({ text: '', isError: false }); }}
                            className="py-2 px-3 rounded-xl bg-bg-main border border-border-card hover:border-primary hover:text-primary text-text-main transition"
                          >
                            Analista
                          </button>
                          <button
                            type="button"
                            onClick={() => { setLoginEmail('auditor@safelink.cr'); setLoginPass('SafeLink2026!'); setAuthMsg({ text: '', isError: false }); }}
                            className="py-2 px-3 rounded-xl bg-bg-main border border-border-card hover:border-primary hover:text-primary text-text-main transition"
                          >
                            Auditor
                          </button>
                          <button
                            type="button"
                            onClick={() => { setLoginEmail('mariana@safelink.cr'); setLoginPass('SafeLink2026!'); setAuthMsg({ text: '', isError: false }); }}
                            className="py-2 px-3 rounded-xl bg-bg-main border border-border-card hover:border-primary hover:text-primary text-text-main transition"
                          >
                            Usuario
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                </div>
              )}

              {/* ---------------- 02 REGISTRO (RF-01) ---------------- */}
              {activeScreen === '02 Registro' && (
                <div className="max-w-md mx-auto my-auto pt-4 sm:pt-6 space-y-6">
                  <div className="text-center space-y-2">
                    <h1 className="text-2xl sm:text-3xl font-bold text-text-main">Registro</h1>
                    <p className="text-xs font-mono text-lavender">Acceso seguro</p>
                    <p className="text-xs text-text-muted">Protege tu identidad digital</p>
                  </div>

                  {regMsg.text && (
                    <div className={`p-3 rounded-xl text-xs font-mono border ${
                      regMsg.isError ? 'bg-alert/10 border-alert/30 text-alert' : 'bg-safe/10 border-safe/30 text-safe'
                    }`}>
                      {regMsg.text}
                    </div>
                  )}

                  <form onSubmit={handleRegister} className="bg-bg-card border border-border-card rounded-2xl p-6 space-y-4 shadow-lg">
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Nombre completo</label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Tu nombre completo"
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Correo</label>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="nombre@correo.com"
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Teléfono (opcional)</label>
                      <input
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="+506 8888-0000"
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Género</label>
                      <select
                        value={regGender}
                        onChange={(e) => setRegGender(e.target.value)}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                      >
                        <option value="">Selecciona una opción (opcional)</option>
                        <option value="M">Masculino (Bienvenido)</option>
                        <option value="F">Femenino (Bienvenida)</option>
                        <option value="O">Prefiero no decirlo</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Contraseña segura</label>
                      <div className="relative">
                        <input
                          type={showRegPass ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={regPass}
                          onChange={(e) => setRegPass(e.target.value)}
                          placeholder="Ej: SafeLink2026!"
                          className="w-full bg-bg-input border border-border-card rounded-xl pl-4 pr-10 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPass((v) => !v)}
                          aria-label={showRegPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main transition"
                        >
                          {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      {(() => {
                        const chk = getPasswordChecks(regPass);
                        const barColor =
                          chk.score <= 2 ? 'bg-alert' : chk.score <= 4 ? 'bg-amber-400' : 'bg-safe';
                        const label =
                          regPass.length === 0
                            ? 'Requisitos de contraseña segura'
                            : chk.score <= 2
                              ? 'Seguridad: Débil'
                              : chk.score <= 4
                                ? 'Seguridad: Media'
                                : 'Seguridad: Fuerte';
                        const rules = [
                          { ok: chk.minLength, text: 'Mínimo 8 caracteres' },
                          { ok: chk.hasUpper, text: 'Al menos 1 mayúscula (A-Z)' },
                          { ok: chk.hasLower, text: 'Al menos 1 minúscula (a-z)' },
                          { ok: chk.hasNumber, text: 'Al menos 1 número (0-9)' },
                          { ok: chk.hasSymbol, text: 'Al menos 1 signo (!@#$%._-)' },
                        ];
                        return (
                          <div className="mt-2.5 p-3 rounded-xl bg-bg-elevated/60 border border-border-card space-y-2">
                            <div className="flex items-center justify-between text-[11px] font-mono">
                              <span className={chk.isStrong ? 'text-safe font-bold' : 'text-text-muted'}>{label}</span>
                              <span className="text-text-muted">{chk.score}/5</span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-border-card overflow-hidden">
                              <div
                                className={`h-full transition-all duration-300 ${barColor}`}
                                style={{ width: `${(chk.score / 5) * 100}%` }}
                              />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-0.5">
                              {rules.map((r) => (
                                <div key={r.text} className="flex items-center gap-1.5 text-[11px]">
                                  <CheckCircle2
                                    className={`w-3.5 h-3.5 shrink-0 ${r.ok ? 'text-safe' : 'text-text-muted/40'}`}
                                  />
                                  <span className={r.ok ? 'text-text-main' : 'text-text-muted'}>{r.text}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-text-muted">
                      <input
                        type="checkbox"
                        id="terms"
                        checked={regTerms}
                        onChange={(e) => setRegTerms(e.target.checked)}
                        className="accent-primary"
                      />
                      <label htmlFor="terms">Acepto términos y privacidad (Ley 8968)</label>
                    </div>

                    <button
                      type="submit"
                      disabled={regLoading}
                      className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 disabled:opacity-60 text-xs font-bold text-white transition"
                    >
                      {regLoading ? 'Creando cuenta...' : 'Crear cuenta'}
                    </button>

                    <div className="text-center pt-2 text-[11px] text-text-muted font-mono">
                      <button type="button" onClick={() => navigateTo('01 Login')} className="hover:text-lavender">
                        Volver al acceso / Iniciar sesión
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ---------------- 03 RECUPERACIÓN (RF-03) ---------------- */}
              {activeScreen === '03 Recuperación' && (
                <div className="max-w-md mx-auto my-auto pt-6 space-y-6">
                  <div className="text-center space-y-2">
                    <h1 className="text-2xl font-bold text-text-main">Recuperación</h1>
                    <p className="text-xs font-mono text-lavender">Acceso seguro</p>
                    <p className="text-xs text-text-muted">Protege tu identidad digital</p>
                  </div>

                  {recoverMsg && (
                    <div className="p-3 rounded-xl bg-bg-elevated border border-primary/30 text-xs text-lavender font-mono">
                      {recoverMsg}
                    </div>
                  )}

                  {resetMsg.text && (
                    <div className={`p-3 rounded-xl text-xs font-mono border ${
                      resetMsg.isError ? 'bg-alert/10 border-alert/30 text-alert' : 'bg-safe/10 border-safe/30 text-safe'
                    }`}>
                      {resetMsg.text}
                    </div>
                  )}

                  <form onSubmit={handleRecover} className="bg-bg-card border border-border-card rounded-2xl p-6 space-y-4">
                    <div>
                      <label className="block text-xs font-mono text-text-muted mb-1">Correo</label>
                      <input
                        type="email"
                        required
                        value={recoverEmail}
                        onChange={(e) => setRecoverEmail(e.target.value)}
                        placeholder="nombre@correo.com"
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition"
                    >
                      Enviar recuperación
                    </button>
                  </form>

                  {/* Formulario de Restablecimiento si se generó el token */}
                  {resetToken && (
                    <form onSubmit={handleResetPassword} className="bg-bg-card border border-safe/30 rounded-2xl p-6 space-y-4">
                      <h3 className="text-xs font-bold text-safe font-mono">ESTABLECER NUEVA CONTRASEÑA</h3>
                      <div>
                        <label className="block text-xs font-mono text-text-muted mb-1">Nueva Contraseña</label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Mínimo 8 caracteres"
                          className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs text-text-main focus:outline-none focus:border-primary"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-safe text-white text-xs font-bold transition"
                      >
                        Restablecer clave ahora
                      </button>
                    </form>
                  )}

                  <div className="text-center pt-2 text-[11px] text-text-muted font-mono">
                    <button onClick={() => navigateTo('01 Login')} className="hover:text-lavender">
                      Volver al acceso / Iniciar sesión
                    </button>
                  </div>
                </div>
              )}

              {/* ---------------- 04 DASHBOARD USUARIO (EXCLUSIVO CIUDADANO) ---------------- */}
              {activeScreen === '04 Dashboard usuario' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-text-main">{getWelcomeGreeting(user)}</h1>
                    <p className="text-xs text-text-muted mt-1">Tu seguridad digital comienza aquí.</p>
                  </div>

                  {/* Hero Banner Morado Profundo */}
                  <div className="rounded-2xl bg-[#4C1D75] text-white p-6 sm:p-8 flex items-center justify-between gap-6 shadow-md">
                    <div className="space-y-3 max-w-xl">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-purple-200 block">
                        PREVENIR · EDUCAR · PROTEGER
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-bold leading-tight">Navega con confianza</h2>
                      <p className="text-xs sm:text-sm text-purple-100">
                        Verifica antes de hacer clic o compartir tus datos.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigateTo('08 Centro de análisis')}
                        className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white text-xs font-bold transition shadow-md"
                      >
                        <span>Realizar análisis</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-[#DB2777] items-center justify-center shrink-0 shadow-lg">
                      <Fingerprint className="w-9 h-9 text-white" />
                    </div>
                  </div>

                  {/* 6 Tarjetas de Estadísticas Reales (Seguridad + Academia) */}
                  {(() => {
                    const totalEnrolled = userLmsCourses.length;
                    const completedCoursesCount = userLmsCourses.filter(
                      (c) => c.status === 'COMPLETED' || Number(c.progressPercent) >= 100
                    ).length;
                    const avgCoursePct =
                      totalEnrolled > 0
                        ? Math.round(
                            userLmsCourses.reduce((acc, c) => acc + (Number(c.progressPercent) || 0), 0) /
                              totalEnrolled
                          )
                        : 0;
                    const approvedQuizzesCount = userLmsResults.filter(
                      (r) => r.reviewStatus !== 'PENDING_REVIEW' && r.passed
                    ).length;

                    return (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          <div className="bg-bg-card border border-border-card rounded-2xl p-5 flex items-center justify-between shadow-sm">
                            <div>
                              <span className="text-xs text-text-muted block">Análisis realizados</span>
                              <p className="text-2xl font-bold font-mono text-text-main mt-1">{dashboardMetrics[0]?.value ?? 0}</p>
                            </div>
                            <div className="w-9 h-9 rounded-xl bg-bg-elevated flex items-center justify-center text-lavender">
                              <BarChart3 className="w-4 h-4" />
                            </div>
                          </div>
                          <div className="bg-bg-card border border-border-card rounded-2xl p-5 flex items-center justify-between shadow-sm">
                            <div>
                              <span className="text-xs text-text-muted block">Alertas detectadas</span>
                              <p className="text-2xl font-bold font-mono text-text-main mt-1">{dashboardMetrics[1]?.value ?? 0}</p>
                            </div>
                            <div className="w-9 h-9 rounded-xl bg-bg-elevated flex items-center justify-center text-lavender">
                              <BellRing className="w-4 h-4" />
                            </div>
                          </div>
                          <div className="bg-bg-card border border-border-card rounded-2xl p-5 flex items-center justify-between shadow-sm">
                            <div>
                              <span className="text-xs text-text-muted block">Lecciones completadas</span>
                              <p className="text-2xl font-bold font-mono text-text-main mt-1">{completedLessonIds.length}</p>
                            </div>
                            <div className="w-9 h-9 rounded-xl bg-bg-elevated flex items-center justify-center text-lavender">
                              <BookOpen className="w-4 h-4" />
                            </div>
                          </div>
                          <div className="bg-bg-card border border-border-card rounded-2xl p-5 flex items-center justify-between shadow-sm">
                            <div>
                              <span className="text-xs text-text-muted block">Cursos completados</span>
                              <p className="text-2xl font-bold font-mono text-text-main mt-1">
                                {completedCoursesCount}
                                <span className="text-sm font-normal text-text-muted"> / {totalEnrolled}</span>
                              </p>
                            </div>
                            <div className="w-9 h-9 rounded-xl bg-bg-elevated flex items-center justify-center text-emerald-400">
                              <CheckCircle2 className="w-4 h-4" />
                            </div>
                          </div>
                          <div className="bg-bg-card border border-border-card rounded-2xl p-5 flex items-center justify-between shadow-sm">
                            <div>
                              <span className="text-xs text-text-muted block">Avance promedio en cursos</span>
                              <p className="text-2xl font-bold font-mono text-text-main mt-1">{avgCoursePct}%</p>
                            </div>
                            <div className="w-9 h-9 rounded-xl bg-bg-elevated flex items-center justify-center text-primary">
                              <Compass className="w-4 h-4" />
                            </div>
                          </div>
                          <div className="bg-bg-card border border-border-card rounded-2xl p-5 flex items-center justify-between shadow-sm">
                            <div>
                              <span className="text-xs text-text-muted block">Quizzes aprobados</span>
                              <p className="text-2xl font-bold font-mono text-text-main mt-1">{approvedQuizzesCount}</p>
                            </div>
                            <div className="w-9 h-9 rounded-xl bg-bg-elevated flex items-center justify-center text-amber-400">
                              <Award className="w-4 h-4" />
                            </div>
                          </div>
                        </div>

                        {/* Gráficos interactivos de progreso por curso y resumen global */}
                        <UserProgressCharts
                          myCourses={userLmsCourses}
                          myResults={userLmsResults}
                          certificatesCount={userLmsCertsCount}
                          onOpenAcademy={() => navigateTo('33 Academia')}
                        />
                      </>
                    );
                  })()}

                  {/* Herramientas de seguridad (4 tarjetas) */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-text-main">Herramientas de seguridad</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {[
                        { title: 'Verificar enlace', desc: 'Analiza una URL.', target: '24 LinkGuard', icon: Globe },
                        { title: 'Analizar mensaje', desc: 'WhatsApp y SMS.', target: '25 ScamGuard', icon: MessagesSquare },
                        { title: 'Verificar SINPE', desc: 'Revisa comprobantes.', target: '26 VisionGuard', icon: Receipt },
                        { title: 'Asistente IA', desc: 'Resuelve tus dudas.', target: '28 SafeAssistant', icon: LifeBuoy }
                      ].map((card) => {
                        const CardIcon = card.icon;
                        return (
                          <button
                            key={card.title}
                            type="button"
                            onClick={() => navigateTo(card.target)}
                            className="text-left p-4 rounded-2xl bg-bg-card border border-border-card hover:border-primary transition space-y-3 shadow-sm group"
                          >
                            <div className="w-9 h-9 rounded-xl bg-bg-elevated flex items-center justify-center text-lavender group-hover:bg-primary group-hover:text-white transition">
                              <CardIcon className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-text-main">{card.title}</p>
                              <p className="text-[11px] text-text-muted mt-0.5">{card.desc}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Consejo de seguridad del día */}
                  <div className="rounded-2xl bg-alert/10 border border-alert/25 p-4 flex items-center gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#DB2777] text-white flex items-center justify-center shrink-0">
                      <Lightbulb className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-xs font-bold text-text-main">
                          {activeDailyTip?.title || 'Consejo de seguridad del día'}
                        </p>
                        {activeDailyTip?.category && (
                          <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-mono font-bold">
                            {activeDailyTip.category}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-text-muted">
                        {activeDailyTip?.message || 'Nunca compartas códigos de verificación por WhatsApp.'}
                      </p>
                    </div>
                  </div>

                  {/* Banner Principal SafeLink AI Costa Rica */}
                  <div className="max-w-3xl mx-auto rounded-2xl overflow-hidden border border-border-card shadow-sm bg-bg-card">
                    <img
                      src="/banner-safelink-cr.jpg"
                      alt="SafeLink AI - Estrategias de ciberseguridad y prevención de estafas digitales en Costa Rica"
                      className="w-full h-auto object-contain block"
                    />
                  </div>

                  {/* Acciones Rápidas Ciudadanas */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
                    <div>
                      <h3 className="text-sm font-bold text-text-main">¿Qué quieres verificar hoy?</h3>
                      <p className="text-xs text-text-muted">Selecciona una herramienta preventiva</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {[
                        { title: 'Verificar enlace o mensaje', desc: 'Analiza URLs, correos o mensajes sospechosos', target: '08 Centro de análisis', icon: ScanSearch },
                        { title: 'SafeAssistant 24/7', desc: 'Pregunta al asistente preventivo de CR', target: '28 SafeAssistant', icon: LifeBuoy },
                        { title: 'Hacienda & BCCR', desc: 'Consulta cédulas y tipo de cambio oficial', target: '31 Reputación externa', icon: Landmark },
                        { title: 'Reportar estafa', desc: 'Registra incidentes y protege a la comunidad', target: '13 Reportes', icon: Flag },
                        { title: 'Alertas activas CR', desc: 'Revisa campañas recientes de fraude', target: '11 Centro de amenazas', icon: BellRing },
                        { title: 'Información y videos', desc: 'Aprende a identificar estafas digitales', target: '12 Academia digital', icon: PlayCircle }
                      ].map((card) => {
                        const CardIcon = card.icon;
                        return (
                          <button
                            key={card.title}
                            type="button"
                            onClick={() => navigateTo(card.target)}
                            className="text-left p-4 rounded-xl bg-bg-input border border-border-card hover:border-primary transition flex items-start gap-3 group"
                          >
                            <div className="w-9 h-9 rounded-lg bg-bg-elevated border border-border-card flex items-center justify-center text-lavender shrink-0 group-hover:border-primary/40">
                              <CardIcon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-text-main group-hover:text-lavender transition">{card.title}</p>
                              <p className="text-[11px] text-text-muted mt-0.5">{card.desc}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Resumen Personal del Usuario */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {dashboardMetrics.map((m, idx) => (
                      <div key={idx} className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-1 shadow-sm">
                        <span className="text-xs font-mono text-text-muted">{m.label}</span>
                        <p className="text-3xl font-bold font-mono text-lavender">{m.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Mis verificaciones recientes */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-sm font-bold text-text-main">Mis verificaciones recientes</h3>
                        <p className="text-xs text-text-muted">Últimos análisis realizados</p>
                      </div>
                      <button
                        onClick={() => setActiveScreen('09 Historial')}
                        className="text-xs font-mono text-lavender hover:underline"
                      >
                        Ver historial →
                      </button>
                    </div>
                    <div className="space-y-2 font-mono text-xs">
                      {historyList.length > 0 ? (
                        historyList.slice(0, 4).map((r, i) => (
                          <div key={i} className="p-3 bg-bg-input border border-border-card rounded-xl flex items-center justify-between hover:border-primary/40 transition">
                            <div className="flex items-center gap-2 truncate pr-2">
                              <span className="text-text-main font-semibold shrink-0">{r.targetType}</span>
                              <span className="hidden sm:inline text-text-muted text-[11px] truncate">({r.redactedInput})</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                              r.verdict === 'ALTO_RIESGO'
                                ? 'bg-alert/20 text-alert border border-alert/30'
                                : (r.verdict === 'POSIBLE_RIESGO'
                                  ? 'bg-lavender/20 text-lavender border border-lavender/30'
                                  : 'bg-safe/20 text-safe border border-safe/30')
                            }`}>
                              {r.verdict === 'ALTO_RIESGO' ? 'Riesgo Alto' : (r.verdict === 'POSIBLE_RIESGO' ? 'Revisar' : 'Seguro')}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 bg-bg-input border border-border-card rounded-xl text-center text-text-muted">
                          Aún no has realizado verificaciones. Usa las herramientas de arriba para empezar.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Centro de Notificaciones del Usuario */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 sm:p-6 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-text-main">Centro de Notificaciones</h3>
                        <p className="text-xs text-text-muted">Avisos de bienvenida, alertas de seguridad y estado de solicitudes</p>
                      </div>
                      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-bg-elevated border border-border-card text-lavender">
                        {notifications.filter(n => !n.isRead).length} sin leer
                      </span>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs font-mono text-text-muted">No tienes notificaciones pendientes.</p>
                    ) : (
                      <div className="space-y-2">
                        {notifications.slice(0, 5).map((n) => (
                          <div key={n.id} className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-3 ${n.isRead ? 'bg-bg-input border-border-card text-text-muted' : 'bg-bg-elevated border-primary/40 text-text-main'}`}>
                            <div>
                              <p className="font-bold">{n.title}</p>
                              <p className="text-[11px] mt-0.5">{n.message}</p>
                            </div>
                            {!n.isRead && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const t = localStorage.getItem('safelink_token');
                                  const r = await fetch(`/api/workflows/notifications/${n.id}/read`, { method: 'PATCH', headers: { Authorization: `Bearer ${t}` } });
                                  if (r.ok) setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, isRead: true } : x));
                                }}
                                className="text-[10px] font-mono text-lavender hover:underline shrink-0"
                              >
                                Marcar leída
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mapa de Ubicación: San José, Costa Rica */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 sm:p-6 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-text-main">Ubicación · San José, Costa Rica</h3>
                        <p className="text-xs font-mono text-text-muted">Centro de operaciones y prevención digital SafeLink AI</p>
                      </div>
                      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-bg-elevated border border-border-card text-safe">
                        ● SAN JOSÉ, CR
                      </span>
                    </div>
                    <div className="rounded-xl overflow-hidden border border-border-card h-64 bg-bg-input">
                      <iframe
                        title="Mapa de San José, Costa Rica"
                        src="https://maps.google.com/maps?q=San%20Jose,%20Costa%20Rica&t=&z=13&ie=UTF8&iwloc=&output=embed"
                        className="w-full h-full border-0"
                        loading="lazy"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- 05-07 DASHBOARDS ADMINISTRATIVOS (RF-05) ---------------- */}
              {['05 Dashboard analista', '06 Dashboard administrador', '07 Dashboard auditor'].includes(activeScreen) && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">{activeScreen.slice(3)}</h1>
                      <p className="text-xs text-text-muted">Centro de supervisión, gobernanza y monitoreo operativo en MySQL</p>
                    </div>
                    <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-alert/15 border border-alert/40 text-alert font-bold">
                      PANEL OPERATIVO · {user?.role?.replace('ROLE_', '')}
                    </span>
                  </div>

                  {/* 3 Métricas Operativas (interactivas con navegación directa) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {dashboardMetrics.map((m, idx) => {
                      const MIcon = idx === 0 ? Users : idx === 1 ? ShieldCheck : ShieldAlert;
                      const targetScreen =
                        user?.role === 'ROLE_ADMIN'
                          ? idx === 0
                            ? '35 Gestión de usuarios'
                            : idx === 2
                            ? '11 Centro de amenazas'
                            : '14 Administración'
                          : idx === 2
                          ? '11 Centro de amenazas'
                          : '09 Historial';
                      const ctaLabel =
                        idx === 0
                          ? 'Administrar usuarios →'
                          : idx === 1
                          ? 'Gestionar agentes →'
                          : 'Ver alertas activas →';
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => navigateTo(targetScreen)}
                          className="text-left bg-bg-card border border-border-card hover:border-primary/60 hover:-translate-y-0.5 rounded-2xl p-5 flex items-center justify-between shadow-sm transition group"
                        >
                          <div>
                            <span className="text-xs text-text-muted block group-hover:text-text-main transition">{m.label}</span>
                            <p className="text-2xl font-bold font-mono text-text-main mt-1">{m.value}</p>
                            <span className="text-[10px] font-mono text-lavender opacity-80 group-hover:opacity-100 mt-1 inline-block">
                              {ctaLabel}
                            </span>
                          </div>
                          <div className="w-10 h-10 rounded-xl bg-bg-elevated group-hover:bg-primary group-hover:text-white flex items-center justify-center text-lavender shrink-0 transition">
                            <MIcon className="w-5 h-5" />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Métricas y gráficos ejecutivos de Academia Segura (solo ROLE_ADMIN) */}
                  {activeScreen === '06 Dashboard administrador' && user?.role === 'ROLE_ADMIN' && (
                    <AdminAnalyticsCharts
                      stats={adminLmsStats}
                      courses={adminLmsCourses}
                      students={adminLmsStudents}
                      attempts={adminLmsAttempts}
                      onOpenLms={(targetTab = 'courses') => {
                        setAdminLmsInitialTab(typeof targetTab === 'string' ? targetTab : 'courses');
                        navigateTo('34 Gestión Academia LMS');
                      }}
                    />
                  )}

                  {/* Módulos de supervisión (Tarjetas en cuadrícula 3 columnas) */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-text-main">Módulos de supervisión</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {[
                        ...(user?.role === 'ROLE_ADMIN' ? [
                          { title: 'Academia Segura (LMS)', desc: 'Cursos, módulos, quizzes, IA y diplomas.', target: '34 Gestión Academia LMS', icon: BookOpen },
                          { title: 'Usuarios y agentes', desc: 'Roles, permisos y agentes IA.', target: '14 Administración', icon: Users }
                        ] : []),
                        ...(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST'].includes(user?.role) ? [{ title: 'Base RAG', desc: 'Fuentes y documentos indexados.', target: '15 Documentos RAG', icon: Database }] : []),
                        ...(['ROLE_ADMIN', 'ROLE_AUDITOR'].includes(user?.role) ? [
                          { title: 'Gobernanza y bitácoras', desc: 'Trazabilidad y auditoría técnica.', target: '16 Gobernanza y bitácoras', icon: Layers },
                          { title: 'Bajas — Ley 8968', desc: 'Solicitudes de supresión de datos.', target: '22 Gestión de bajas', icon: CheckSquare }
                        ] : []),
                        { title: 'Reportes y SafeDoc', desc: 'Informes ejecutivos y documentos.', target: '13 Reportes', icon: FileText }
                      ].map((mod) => {
                        const ModIcon = mod.icon;
                        return (
                          <button
                            key={mod.title}
                            type="button"
                            onClick={() => navigateTo(mod.target)}
                            className="text-left bg-bg-card border border-border-card hover:border-primary rounded-2xl p-5 space-y-3 shadow-sm transition group"
                          >
                            <div className="w-9 h-9 rounded-xl bg-bg-elevated flex items-center justify-center text-lavender group-hover:bg-primary group-hover:text-white transition">
                              <ModIcon className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-text-main">{mod.title}</p>
                              <p className="text-xs text-text-muted mt-0.5">{mod.desc}</p>
                            </div>
                            <span className="text-xs font-mono text-lavender font-semibold inline-block">Acceder →</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Actividad reciente conectada a MySQL */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-sm font-bold text-text-main">Actividad reciente</h3>
                        <p className="text-xs font-mono text-text-muted">Estado de los registros en base de datos</p>
                      </div>
                      <button
                        onClick={() => setActiveScreen('09 Historial')}
                        className="text-xs font-mono text-lavender hover:underline"
                      >
                        Ver todo →
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      {historyList.length > 0 ? (
                        <table className="w-full text-left border-collapse text-xs font-mono">
                          <thead>
                            <tr className="border-b border-border-card text-[10px] text-text-muted uppercase">
                              <th className="py-2 pr-3">Registro</th>
                              <th className="py-2 pr-3">Tipo de análisis</th>
                              <th className="py-2 pr-3">Descripción</th>
                              <th className="py-2 pr-3">Fecha y hora</th>
                              <th className="py-2 pr-3">Estado</th>
                              <th className="py-2 text-right">Acciones</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border-card">
                            {historyList.slice(0, 6).map((r, i) => (
                              <tr key={i} className="hover:bg-bg-elevated/50 transition">
                                <td className="py-2.5 pr-3 text-text-muted font-semibold">REC-{r.id.replace('ANL-', '')}</td>
                                <td className="py-2.5 pr-3 text-text-main font-semibold">{r.targetType}</td>
                                <td className="py-2.5 pr-3 text-text-muted max-w-[220px] truncate">{r.redactedInput}</td>
                                <td className="py-2.5 pr-3 text-text-muted text-[11px]">{new Date(r.createdAt).toLocaleString('es-CR')}</td>
                                <td className="py-2.5 pr-3">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    r.verdict === 'ALTO_RIESGO'
                                      ? 'bg-alert/20 text-alert border border-alert/30'
                                      : (r.verdict === 'POSIBLE_RIESGO'
                                        ? 'bg-lavender/20 text-lavender border border-lavender/30'
                                        : 'bg-safe/20 text-safe border border-safe/30')
                                  }`}>
                                    {r.verdict === 'ALTO_RIESGO' ? 'Riesgo alto' : (r.verdict === 'POSIBLE_RIESGO' ? 'Riesgo medio' : 'Completado')}
                                  </span>
                                </td>
                                <td className="py-2.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedRecord(r);
                                      navigateTo('10 Detalle de análisis');
                                    }}
                                    className="text-lavender hover:underline font-semibold"
                                  >
                                    Inspeccionar
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <div className="p-4 bg-bg-input border border-border-card rounded-xl text-center text-text-muted text-xs font-mono">
                          Cargando registros recientes desde MySQL...
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Centro de Notificaciones del Usuario */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 sm:p-6 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-text-main">Centro de Notificaciones</h3>
                        <p className="text-xs text-text-muted">Avisos de bienvenida, alertas de seguridad y estado de solicitudes</p>
                      </div>
                      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-bg-elevated border border-border-card text-lavender">
                        {notifications.filter(n => !n.isRead).length} sin leer
                      </span>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs font-mono text-text-muted">No tienes notificaciones pendientes.</p>
                    ) : (
                      <div className="space-y-2">
                        {notifications.slice(0, 5).map((n) => (
                          <div key={n.id} className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-3 ${n.isRead ? 'bg-bg-input border-border-card text-text-muted' : 'bg-bg-elevated border-primary/40 text-text-main'}`}>
                            <div>
                              <p className="font-bold">{n.title}</p>
                              <p className="text-[11px] mt-0.5">{n.message}</p>
                            </div>
                            {!n.isRead && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const t = localStorage.getItem('safelink_token');
                                  const r = await fetch(`/api/workflows/notifications/${n.id}/read`, { method: 'PATCH', headers: { Authorization: `Bearer ${t}` } });
                                  if (r.ok) setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, isRead: true } : x));
                                }}
                                className="text-[10px] font-mono text-lavender hover:underline shrink-0"
                              >
                                Marcar leída
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mapa de Ubicación: San José, Costa Rica */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 sm:p-6 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-text-main">Ubicación · San José, Costa Rica</h3>
                        <p className="text-xs font-mono text-text-muted">Centro de operaciones y prevención digital SafeLink AI</p>
                      </div>
                      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-bg-elevated border border-border-card text-safe">
                        ● SAN JOSÉ, CR
                      </span>
                    </div>
                    <div className="rounded-xl overflow-hidden border border-border-card h-64 bg-bg-input">
                      <iframe
                        title="Mapa de San José, Costa Rica"
                        src="https://maps.google.com/maps?q=San%20Jose,%20Costa%20Rica&t=&z=13&ie=UTF8&iwloc=&output=embed"
                        className="w-full h-full border-0"
                        loading="lazy"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- 08 CENTRO DE ANÁLISIS ---------------- */}
              {activeScreen === '08 Centro de análisis' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-text-main">Centro de análisis</h1>
                    <p className="text-xs text-text-muted">Seleccione el vector digital que desea inspeccionar preventivamente</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { name: 'Correo electrónico', target: '23 MailGuard', icon: Mail },
                      { name: 'Enlace o dominio', target: '24 LinkGuard', icon: LinkIcon },
                      { name: 'Mensaje sospechoso', target: '25 ScamGuard', icon: MessageSquare },
                      { name: 'Captura de pantalla', target: '26 VisionGuard', icon: ImageIcon },
                      { name: 'Oferta comercial', target: '27 OfferGuard', icon: Briefcase }
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => navigateTo(item.target)}
                          className="w-full text-left p-5 rounded-2xl bg-bg-card border border-border-card hover:border-primary transition flex items-center justify-between group shadow-sm"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-bg-elevated flex items-center justify-center text-lavender">
                              <Icon className="w-5 h-5" />
                            </div>
                            <span className="text-sm font-bold text-text-main">{item.name}</span>
                          </div>
                          <span className="text-xs font-mono text-lavender group-hover:translate-x-1 transition-transform flex items-center gap-1 font-semibold">
                            Iniciar análisis →
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ---------------- 09 HISTORIAL (RF-14) CON BÚSQUEDA Y FILTRO REAL ---------------- */}
              {activeScreen === '09 Historial' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">Historial de análisis</h1>
                      <p className="text-xs text-text-muted">Registros y trazabilidad real de análisis almacenados en MySQL</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 sm:flex-none">
                        <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Buscar evidencia o tipo..."
                          className="bg-bg-card border border-border-card rounded-xl pl-8 pr-3 py-1.5 text-xs font-mono text-text-main focus:outline-none focus:border-primary w-full sm:w-52"
                        />
                      </div>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="bg-bg-card border border-border-card rounded-xl px-3 py-1.5 text-xs font-mono text-text-main"
                      >
                        <option value="TODOS">Todos los veredictos</option>
                        <option value="ALTO_RIESGO">Riesgo Alto</option>
                        <option value="POSIBLE_RIESGO">Posible Riesgo</option>
                        <option value="SEGURO">Seguro</option>
                      </select>
                    </div>
                  </div>

                  <div className="bg-bg-card border border-border-card rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-4 border-b border-border-card text-xs font-mono text-text-muted flex justify-between">
                      <span>Registros en MySQL</span>
                      <span>Veredicto / Acción</span>
                    </div>
                    {historyActionMsg.text && (
                      <p role="status" className={`px-4 py-2 text-xs font-mono ${historyActionMsg.isError ? 'text-alert' : 'text-safe'}`}>
                        {historyActionMsg.text}
                      </p>
                    )}
                    <div className="divide-y divide-border-card text-xs font-mono">
                      {(() => {
                        const filtered = historyList.filter((r) => {
                          const matchText =
                            !searchQuery.trim() ||
                            (r.redactedInput || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (r.targetType || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (r.id || '').toLowerCase().includes(searchQuery.toLowerCase());
                          const matchVerdict = statusFilter === 'TODOS' || r.verdict === statusFilter;
                          return matchText && matchVerdict;
                        });
                        if (filtered.length === 0) {
                          return (
                            <div className="p-6 text-center text-text-muted">
                              No se encontraron registros con los filtros aplicados.
                            </div>
                          );
                        }
                        return filtered.map((r, i) => (
                          <div key={i} className="p-4 flex items-center justify-between gap-3 hover:bg-bg-elevated transition">
                            <div className="truncate pr-2">
                              <p className="text-text-main font-semibold truncate">
                                {r.id} · {r.targetType}: {r.redactedInput?.slice(0, 60)}
                              </p>
                              <span className="text-[10px] text-text-muted">{new Date(r.createdAt).toLocaleString('es-CR')}</span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                r.verdict === 'ALTO_RIESGO'
                                  ? 'bg-alert/20 text-alert border border-alert/30'
                                  : (r.verdict === 'POSIBLE_RIESGO'
                                    ? 'bg-lavender/20 text-lavender border border-lavender/30'
                                    : 'bg-safe/20 text-safe border border-safe/30')
                              }`}>
                                {r.verdict} ({r.riskScore}%)
                              </span>
                              <button
                                onClick={() => {
                                  setSelectedRecord(r);
                                  setActiveScreen('10 Detalle de análisis');
                                }}
                                className="text-lavender hover:underline flex items-center gap-1 font-semibold"
                              >
                                Revisar →
                              </button>
                              <button type="button" onClick={() => handleDeleteHistory(r.id)} className="text-alert hover:underline font-semibold">
                                Eliminar
                              </button>
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- 11 CENTRO DE AMENAZAS (MySQL Alertas + IoCs) ---------------- */}
              {activeScreen === '11 Centro de amenazas' && user?.role === 'ROLE_ADMIN' && (
                <AdminThreatsCrud />
              )}
              {activeScreen === '11 Centro de amenazas' && user?.role !== 'ROLE_ADMIN' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-text-main">Centro de amenazas (Costa Rica)</h1>
                    <p className="text-xs text-text-muted">Alertas comunitarias activas e Indicadores de Compromiso (IoCs) desde MySQL</p>
                  </div>

                  {/* Alertas Comunitarias */}
                  <div className="space-y-3">
                    <h2 className="text-xs font-mono font-bold text-lavender uppercase">Alertas comunitarias vigentes</h2>
                    {(threatOverview?.data?.communityAlerts || []).length > 0 ? (
                      threatOverview.data.communityAlerts.map((al) => (
                        <div key={al.id} className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-2 shadow-sm">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <h3 className="text-sm font-bold text-text-main">{al.title}</h3>
                            <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold ${
                              al.severity === 'CRITICA'
                                ? 'bg-alert/20 text-alert border border-alert/40'
                                : 'bg-lavender/20 text-lavender border border-lavender/40'
                            }`}>
                              {al.severity} · {al.category}
                            </span>
                          </div>
                          <p className="text-xs text-text-muted">{al.description}</p>
                          <div className="p-3 bg-bg-input border border-border-card rounded-xl text-xs text-safe font-mono">
                            Acción recomendada: {al.recommendedAction}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-5 bg-bg-card border border-border-card rounded-2xl text-xs font-mono text-text-muted text-center">
                        Cargando alertas comunitarias desde MySQL...
                      </div>
                    )}
                  </div>

                  {['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST'].includes(user?.role) && (
                    <form onSubmit={handleCreateAlert} className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-3">
                      <h3 className="text-xs font-mono font-bold text-lavender uppercase">Publicar alerta comunitaria</h3>
                      <input required minLength={4} value={alertForm.title} onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })} placeholder="Título de la alerta" className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <select value={alertForm.category} onChange={(e) => setAlertForm({ ...alertForm, category: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
                          <option value="PHISHING_BANCARIO">Phishing bancario</option><option value="SINPE_MOVIL">SINPE Móvil</option><option value="ESTAFA_HACIENDA">Estafa Hacienda</option><option value="LLAMADA_CARCELARIA">Llamada carcelaria</option>
                        </select>
                        <select value={alertForm.severity} onChange={(e) => setAlertForm({ ...alertForm, severity: e.target.value })} className="bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main">
                          <option value="BAJA">Baja</option><option value="MODERADA">Moderada</option><option value="ALTA">Alta</option><option value="CRITICA">Crítica</option>
                        </select>
                      </div>
                      <textarea required minLength={10} rows={3} value={alertForm.description} onChange={(e) => setAlertForm({ ...alertForm, description: e.target.value })} placeholder="Descripción y señales observadas" className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
                      <input required minLength={4} value={alertForm.recommendedAction} onChange={(e) => setAlertForm({ ...alertForm, recommendedAction: e.target.value })} placeholder="Acción preventiva recomendada" className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main" />
                      {alertMsg.text && <p role="status" className={`text-xs font-mono ${alertMsg.isError ? 'text-alert' : 'text-safe'}`}>{alertMsg.text}</p>}
                      <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold">Publicar alerta</button>
                    </form>
                  )}

                  {/* IoCs Activos */}
                  <div className="bg-bg-card border border-border-card rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-4 border-b border-border-card text-xs font-mono text-lavender font-bold">
                      INDICADORES DE COMPROMISO (IoCs) ACTIVOS
                    </div>
                    <div className="divide-y divide-border-card text-xs font-mono">
                      {(threatOverview?.data?.latestIoCs || []).map((ioc, idx) => (
                        <div key={idx} className="p-4 flex items-center justify-between gap-3">
                          <div className="truncate">
                            <span className="text-lavender font-bold mr-2">[{ioc.type}]</span>
                            <span className="text-text-main">{ioc.value}</span>
                            {ioc.category && <p className="text-[11px] text-text-muted mt-0.5">{ioc.category}</p>}
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            ioc.severity === 'ALTA' ? 'bg-alert/20 text-alert' : 'bg-lavender/20 text-lavender'
                          }`}>
                            {ioc.severity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- 13 REPORTES CIUDADANOS + GENERADOR DE DOCUMENTACIÓN IA ---------------- */}
              {activeScreen === '13 Reportes' && user?.role === 'ROLE_ADMIN' && (
                <AdminReportsCrud />
              )}
              {activeScreen === '13 Reportes' && user?.role !== 'ROLE_ADMIN' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-text-main">Reportes y Documentación Automática IA</h1>
                    <p className="text-xs text-text-muted">Registro de incidentes en MySQL y generación automática de informes con SafeDoc AI (OpenRouter)</p>
                  </div>

                  {/* TARJETA SAFEDOC AI: GENERADOR AUTOMÁTICO DE DOCUMENTACIÓN */}
                  <div className="bg-bg-card border border-primary/40 rounded-2xl p-5 space-y-4 shadow-md">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Compass className="w-5 h-5 text-primary" />
                        <div>
                          <h2 className="text-sm font-bold text-text-main">SafeDoc AI · Documentación Automática</h2>
                          <p className="text-[11px] text-text-muted">Redacta informes técnicos, ejecutivos o de auditoría Ley 8968 usando tus datos reales de MySQL</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-bg-elevated border border-primary/30 text-lavender font-bold">
                        OPENROUTER AI + MYSQL
                      </span>
                    </div>

                    <form onSubmit={handleGenerateAiDoc} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-mono text-text-muted mb-1">Tipo de documentación a generar</label>
                          <select
                            value={aiDocType}
                            onChange={(e) => setAiDocType(e.target.value)}
                            className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                          >
                            <option value="EJECUTIVO_CIBERSEGURIDAD">Informe Ejecutivo de Ciberseguridad (CR)</option>
                            <option value="INCIDENTES_Y_REPORTES">Documentación Técnica de Incidentes e IoCs</option>
                            <option value="AUDITORIA_LEY_8968">Informe de Auditoría y Cumplimiento Ley 8968</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono text-text-muted mb-1">Enfoque o instrucciones (opcional)</label>
                          <input
                            type="text"
                            value={aiDocNotes}
                            onChange={(e) => setAiDocNotes(e.target.value)}
                            placeholder="Ej: Destacar estafas SINPE Móvil y recomendaciones para pymes..."
                            className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={aiDocLoading}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition flex items-center justify-center gap-2 shadow-md"
                      >
                        {aiDocLoading ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Redactando documentación con IA...</span>
                          </>
                        ) : (
                          <>
                            <Compass className="w-3.5 h-3.5" />
                            <span>Generar Documentación Automática</span>
                          </>
                        )}
                      </button>
                    </form>

                    {aiDocError && (
                      <div className="p-3 rounded-xl bg-alert/10 border border-alert/30 text-alert text-xs font-mono">
                        {aiDocError}
                      </div>
                    )}

                    {aiDocResult && (
                      <div className="space-y-3 pt-3 border-t border-border-card">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-mono font-bold text-safe">✓ {aiDocResult.docCode}</span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-bg-input border border-border-card text-lavender">
                              {aiDocResult.provider}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={handleDownloadAiDocMarkdown}
                              className="px-3 py-1.5 rounded-lg bg-bg-elevated border border-border-card hover:border-primary text-[11px] font-mono text-lavender flex items-center gap-1.5 transition"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>.MD</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleDownloadAiDocWord}
                              className="px-3 py-1.5 rounded-lg bg-bg-elevated border border-border-card hover:border-primary text-[11px] font-mono text-lavender flex items-center gap-1.5 transition"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Word (.doc)</span>
                            </button>
                            <button
                              type="button"
                              onClick={handlePrintAiDocPdf}
                              className="px-3 py-1.5 rounded-lg bg-primary text-[11px] font-mono font-bold text-white flex items-center gap-1.5 hover:opacity-90 transition"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Guardar PDF</span>
                            </button>
                          </div>
                        </div>

                        <pre className="p-4 rounded-xl bg-bg-input border border-border-card text-xs font-mono text-text-main whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
                          {aiDocResult.markdown}
                        </pre>
                      </div>
                    )}
                  </div>

                  {reportMsg.text && (
                    <div role="status" className={`p-3 rounded-xl text-xs font-mono border ${reportMsg.isError ? 'bg-alert/10 border-alert/30 text-alert' : 'bg-safe/10 border-safe/30 text-safe'}`}>
                      {reportMsg.text}
                    </div>
                  )}

                  {/* Formulario de Nuevo Reporte */}
                  <form onSubmit={handleCreateReport} className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-4 shadow-sm">
                    <h3 className="text-xs font-mono font-bold text-lavender uppercase">Reportar un nuevo intento de estafa</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-mono text-text-muted mb-1">Tipo de incidente</label>
                        <select
                          value={reportForm.incidentType}
                          onChange={(e) => setReportForm({ ...reportForm, incidentType: e.target.value })}
                          className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                        >
                          <option value="Falso Comprobante SINPE">Falso Comprobante SINPE</option>
                          <option value="Phishing Bancario CR">Phishing Bancario (BAC/BNCR/BCR)</option>
                          <option value="SMS Falso Ministerio de Hacienda">SMS Falso Ministerio de Hacienda</option>
                          <option value="Llamada Carcelaria / Extorsión">Llamada Carcelaria / Extorsión</option>
                          <option value="Oferta Laboral Fraudulenta">Oferta Laboral Fraudulenta</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono text-text-muted mb-1">Entidad suplantada / Remitente</label>
                        <input
                          type="text"
                          required
                          value={reportForm.suspectEntity}
                          onChange={(e) => setReportForm({ ...reportForm, suspectEntity: e.target.value })}
                          placeholder="Ej: SMS número corto o perfil falso"
                          className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-mono text-text-muted mb-1">Descripción / Evidencia (se sanitiza PII automáticamente)</label>
                      <textarea
                        rows={2}
                        required
                        value={reportForm.scamEvidence}
                        onChange={(e) => setReportForm({ ...reportForm, scamEvidence: e.target.value })}
                        placeholder="Describe el mensaje, enlace o modalidad recibida..."
                        className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs text-text-main resize-none"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                      <input
                        type="number"
                        min="0"
                        value={reportForm.lossAmountCrc}
                        onChange={(e) => setReportForm({ ...reportForm, lossAmountCrc: e.target.value })}
                        placeholder="Monto tentativo en colones (₡, opcional)"
                        className="w-full sm:w-64 bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs font-mono text-text-main"
                      />
                      <button
                        type="submit"
                        className="w-full sm:w-auto px-5 py-2 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition"
                      >
                        Enviar reporte a MySQL
                      </button>
                    </div>
                  </form>

                  {/* Lista de Reportes */}
                  <div className="bg-bg-card border border-border-card rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-4 border-b border-border-card text-xs font-mono text-text-muted flex justify-between">
                      <span>Reportes registrados ({reportsList.length})</span>
                      <span>Estado / Gestión Analista</span>
                    </div>
                    <div className="divide-y divide-border-card text-xs font-mono">
                      {reportsList.length === 0 ? (
                        <div className="p-6 text-center text-text-muted">Aún no hay reportes registrados. ¡Envía el primero arriba!</div>
                      ) : (
                        reportsList.map((rep) => (
                          <div key={rep.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-1">
                              <p className="text-text-main font-bold">#{rep.id} · {rep.incidentType}</p>
                              <p className="text-[11px] text-lavender">{rep.suspectEntity}</p>
                              <p className="text-[11px] text-text-muted">{rep.scamEvidence}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <select
                                value={rep.status}
                                onChange={(e) => handleUpdateReportStatus(rep.id, e.target.value)}
                                className="bg-bg-input border border-border-card rounded-lg px-2.5 py-1 text-[11px] text-lavender"
                                title="Cambiar estado (requiere rol Analista o Admin)"
                              >
                                <option value="RECIBIDO">RECIBIDO</option>
                                <option value="EN_REVISION">EN_REVISION</option>
                                <option value="CONFIRMADO">CONFIRMADO</option>
                                <option value="DESCARTADO">DESCARTADO</option>
                              </select>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- 14 ADMINISTRACIÓN (Agentes + Directorio Usuarios RBAC) ---------------- */}
              {activeScreen === '14 Administración' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-text-main">Administración del sistema</h1>
                    <p className="text-xs text-text-muted">Estado de los Agentes IA, directorio de usuarios e Integraciones y servicios externos (ROLE_ADMIN)</p>
                  </div>

                  {/* Panel de Integraciones y servicios externos (24 APIs) */}
                  <IntegrationsDashboard isAdmin={user?.role === 'ROLE_ADMIN'} />

                  {/* Catálogo de 8 Agentes */}
                  <div className="bg-bg-card border border-border-card rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-4 border-b border-border-card text-xs font-mono text-lavender font-bold">
                      CATÁLOGO DE 8 AGENTES IA (MySQL · system_agents)
                    </div>
                    <div className="divide-y divide-border-card text-xs font-mono">
                      {agentsStatus.map((ag) => (
                        <div key={ag.code} className="p-4 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-text-main font-bold">{ag.name} <span className="text-text-muted font-normal">({ag.code})</span></p>
                            <p className="text-[11px] text-text-muted">{ag.role}</p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-safe/20 text-safe text-[10px] font-bold shrink-0">
                            ● {ag.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Directorio de Usuarios (RBAC) */}
                  <div className="bg-bg-card border border-border-card rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-4 border-b border-border-card text-xs font-mono text-lavender font-bold">
                      USUARIOS REGISTRADOS (Exclusivo ROLE_ADMIN)
                    </div>
                    {adminError ? (
                      <div className="p-5 text-xs font-mono text-alert">{adminError}</div>
                    ) : (
                      <div className="divide-y divide-border-card text-xs font-mono">
                        {adminActionMsg.text && <p role="status" className={`p-3 ${adminActionMsg.isError ? 'text-alert' : 'text-safe'}`}>{adminActionMsg.text}</p>}
                        {adminUsers.map((u) => (
                          <div key={u.id} className="p-4 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-text-main font-bold">{u.fullName}</p>
                              <p className="text-[11px] text-text-muted">{u.email}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="px-2 py-0.5 rounded bg-bg-elevated text-lavender text-[10px] font-bold">{u.role}</span>
                              <span className={`text-[10px] font-bold ${u.isActive ? 'text-safe' : 'text-alert'}`}>
                                {u.isActive ? 'ACTIVO' : 'INACTIVO'}
                              </span>
                              <button
                                onClick={() => handleToggleUserActive(u)}
                                className="px-2 py-0.5 rounded border border-border-card text-[10px] font-bold text-text-muted hover:text-text-main hover:border-primary/50 transition"
                              >
                                {u.isActive ? 'Desactivar' : 'Activar'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ---------------- 15 DOCUMENTOS RAG (MySQL) ---------------- */}
              {activeScreen === '15 Documentos RAG' && user?.role === 'ROLE_ADMIN' && (
                <AdminRagCrud />
              )}
              {activeScreen === '15 Documentos RAG' && user?.role !== 'ROLE_ADMIN' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-text-main">Base de conocimiento RAG (Costa Rica)</h1>
                    <p className="text-xs text-text-muted">Documentos de referencia normativa y modus operandi cargados desde MySQL</p>
                  </div>

                  <form onSubmit={handleCreateRagDoc} className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-3 shadow-sm">
                    <p className="text-xs font-mono text-lavender font-bold">NUEVO DOCUMENTO RAG</p>
                    <input
                      type="text"
                      required
                      minLength={4}
                      value={ragForm.title}
                      onChange={(e) => setRagForm({ ...ragForm, title: e.target.value })}
                      placeholder="Título del documento"
                      className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs font-mono text-text-main focus:outline-none focus:border-primary"
                    />
                    <select
                      value={ragForm.category}
                      onChange={(e) => setRagForm({ ...ragForm, category: e.target.value })}
                      className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs font-mono text-text-main"
                    >
                      <option value="MODUS_OPERANDI">Modus operandi</option>
                      <option value="NORMATIVA_CR">Normativa CR</option>
                      <option value="TELEFONOS_OFICIALES">Teléfonos oficiales</option>
                      <option value="BANCA_SEGURA">Banca segura</option>
                    </select>
                    <textarea
                      required
                      minLength={10}
                      rows={3}
                      value={ragForm.content}
                      onChange={(e) => setRagForm({ ...ragForm, content: e.target.value })}
                      placeholder="Contenido"
                      className="w-full bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs font-mono text-text-main focus:outline-none focus:border-primary"
                    />
                    {ragMsg.text && (
                      <p className={`text-xs font-mono ${ragMsg.isError ? 'text-alert' : 'text-safe'}`}>{ragMsg.text}</p>
                    )}
                    <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-mono font-bold hover:opacity-90 transition">
                      Guardar documento
                    </button>
                  </form>
                  <div className="space-y-4">
                    {ragDocs.map((doc) => (
                      <div key={doc.id} className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-2 shadow-sm">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-text-main">{doc.title}</h3>
                          <span className="px-2.5 py-0.5 rounded-full bg-bg-elevated text-lavender text-[10px] font-mono font-bold">
                            {doc.category}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted leading-relaxed">{doc.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ---------------- 16 GOBERNANZA Y BITÁCORAS (MySQL + RBAC) ---------------- */}
              {activeScreen === '16 Gobernanza y bitácoras' && (
                <div className="space-y-6">
                  {user?.role === 'ROLE_ADMIN' ? (
                    <AdminPoliciesCrud />
                  ) : (
                    <>
                      <div>
                        <h1 className="text-2xl font-bold text-text-main">Gobernanza de IA y Bitácora de Auditoría</h1>
                        <p className="text-xs text-text-muted">Políticas éticas publicadas y registros inmutables de seguridad (MySQL)</p>
                      </div>
                      {/* Políticas Éticas (solo lectura para Auditor) */}
                      <div className="space-y-3">
                        {govPolicies.map((pol) => (
                          <div key={pol.id} className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-2 shadow-sm">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-sm font-bold text-text-main">{pol.title} ({pol.version})</h3>
                              <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${pol.status === 'PUBLICADA' ? 'bg-safe/20 text-safe' : 'bg-bg-elevated text-text-muted'}`}>{pol.status}</span>
                            </div>
                            <p className="text-xs text-text-muted">{pol.content}</p>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {/* Bitácora Inmutable */}
                  <div className="bg-bg-card border border-border-card rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-4 border-b border-border-card text-xs font-mono text-lavender font-bold">
                      BITÁCORA DE AUDITORÍA (Exclusivo ROLE_AUDITOR / ROLE_ADMIN)
                    </div>
                    {govError ? (
                      <div className="p-5 text-xs font-mono text-alert">{govError}</div>
                    ) : (
                      <div className="divide-y divide-border-card text-xs font-mono">
                        {auditLogs.map((log) => (
                          <div key={log.id} className="p-3.5 flex items-center justify-between gap-3">
                            <div className="truncate">
                              <span className="text-lavender font-bold">{log.action}</span>
                              <span className="text-text-muted ml-2">({log.resourceType})</span>
                              {log.user && <p className="text-[10px] text-text-muted">Usuario: {log.user.email}</p>}
                            </div>
                            <span className="text-[10px] text-text-muted shrink-0">
                              {new Date(log.createdAt).toLocaleString('es-CR')}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ---------------- 22 GESTIÓN DE BAJAS LEY 8968 (MySQL + RBAC) ---------------- */}
              {activeScreen === '22 Gestión de bajas' && (
                user?.role === 'ROLE_ADMIN' ? (
                  <AdminDeletionRequestsCrud />
                ) : (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">Gestión de bajas y Derecho al Olvido (Ley 8968)</h1>
                      <p className="text-xs text-text-muted">Solicitudes de eliminación de datos registradas en auditoría</p>
                    </div>
                    <div className="bg-bg-card border border-border-card rounded-2xl overflow-hidden shadow-sm">
                      {deletionError ? (
                        <div className="p-5 text-xs font-mono text-alert">{deletionError}</div>
                      ) : deletionRequests.length === 0 ? (
                        <div className="p-6 text-center text-xs font-mono text-text-muted">
                          No hay solicitudes de eliminación de datos pendientes en este momento.
                        </div>
                      ) : (
                        <div className="divide-y divide-border-card text-xs font-mono">
                          {deletionRequests.map((reqItem) => (
                            <div key={reqItem.id} className="p-4 flex items-center justify-between gap-3">
                              <div>
                                <p className="text-text-main font-bold">{reqItem.user?.fullName || 'Usuario anonimizado'}</p>
                                <p className="text-[11px] text-text-muted">{reqItem.user?.email || reqItem.details?.email}</p>
                              </div>
                              <span className="px-2.5 py-0.5 rounded bg-safe/20 text-safe text-[10px] font-bold">
                                PROCESADO LEY 8968
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}

              {/* ---------------- 10 DETALLE DE ANÁLISIS / 31 REPUTACIÓN EXTERNA ---------------- */}
              {['10 Detalle de análisis', '31 Reputación externa'].includes(activeScreen) && (
                <div className="space-y-6 max-w-2xl mx-auto">
                  <div>
                    <h1 className="text-2xl font-bold text-text-main">{activeScreen.slice(3)}</h1>
                    <p className="text-xs text-text-muted">Informe preventivo y señales que requieren revisión</p>
                  </div>

                  <div className="bg-bg-card border border-alert/40 rounded-2xl p-6 space-y-5 bg-alert/5 shadow-md">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-xs font-mono text-alert uppercase font-bold">Veredicto Preventivo</span>
                        <h2 className="text-lg font-bold text-text-main">
                          {selectedRecord ? selectedRecord.verdict : 'Riesgo alto detectado'}
                        </h2>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-mono font-bold text-lavender">
                          {selectedRecord ? selectedRecord.riskScore : 88} / 100
                        </span>
                        <p className="text-[10px] font-mono text-text-muted">índice ilustrativo</p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-input border border-border-card font-mono text-xs text-lavender break-all">
                      {selectedRecord ? selectedRecord.redactedInput : 'dominio-ejemplo.invalid'}
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-mono font-bold text-text-main uppercase">Indicadores de riesgo</h3>
                      <p className="text-xs text-text-muted">Señales que requieren revisión</p>
                      <ul className="space-y-1.5 text-xs font-mono text-text-main">
                        {(selectedRecord?.indicators || ['Suplantación de identidad', 'Lenguaje de urgencia', 'Reputación no concluyente']).map((ind, i) => (
                          <li key={i} className="flex items-center gap-2 p-2 rounded-lg bg-bg-input border border-border-card">
                            <span className="text-alert font-bold">•</span> {ind}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-bg-input border border-border-card space-y-1">
                      <h4 className="text-xs font-bold text-lavender uppercase">Recomendaciones</h4>
                      <p className="text-xs text-text-main">
                        {selectedRecord ? selectedRecord.summary : 'Verificar mediante canales oficiales'}
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => handleExportReport(selectedRecord)}
                        className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition flex items-center justify-center gap-2"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar informe (.txt)</span>
                      </button>
                    </div>
                  </div>

                  {/* SECCIÓN EXCLUSIVA DE CONSUMO DE APIS EXTERNAS REALES DE COSTA RICA */}
                  {activeScreen === '31 Reputación externa' && (
                    <div className="space-y-4 pt-4 border-t border-border-card">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-lavender" />
                        <div>
                          <h3 className="text-sm font-bold text-text-main">APIs Externas Oficiales de Costa Rica</h3>
                          <p className="text-[11px] text-text-muted">Verificación en vivo con Ministerio de Hacienda y Banco Central (BCCR)</p>
                        </div>
                      </div>

                      {/* Tarjeta 1: Consulta Tributaria Ministerio de Hacienda */}
                      <div className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-safe animate-pulse"></span>
                            <span className="text-xs font-bold font-mono text-lavender">MINISTERIO DE HACIENDA (ATV)</span>
                          </div>
                          <span className="text-[10px] font-mono text-text-muted">api.hacienda.go.cr</span>
                        </div>

                        <form onSubmit={handleQueryHacienda} className="flex gap-2">
                          <input
                            type="text"
                            value={haciendaCedula}
                            onChange={(e) => setHaciendaCedula(e.target.value)}
                            placeholder="Cédula física o jurídica (ej: 3101012019)"
                            className="flex-1 bg-bg-input border border-border-card rounded-xl px-3 py-2 text-xs font-mono text-text-main focus:outline-none focus:border-primary"
                          />
                          <button
                            type="submit"
                            disabled={haciendaLoading}
                            className="px-4 py-2 bg-bg-elevated hover:bg-primary/20 border border-border-card text-lavender text-xs font-bold rounded-xl transition font-mono"
                          >
                            {haciendaLoading ? 'Consultando...' : 'Verificar Cédula'}
                          </button>
                        </form>

                        {haciendaResult && (
                          <div className="p-3.5 rounded-xl bg-bg-input border border-border-card font-mono text-xs space-y-2">
                            {haciendaResult.registered ? (
                              <>
                                <div className="flex items-center justify-between">
                                  <span className="text-text-muted">Razón Social:</span>
                                  <span className="text-safe font-bold">{haciendaResult.nombreLegal}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-text-muted">Tipo Identificación:</span>
                                  <span className="text-text-main">{haciendaResult.tipoIdentificacion}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-text-muted">Estado Tributario:</span>
                                  <span className="text-safe px-2 py-0.5 rounded bg-safe/10 border border-safe/30 font-bold">
                                    {haciendaResult.estadoTributario} (Moroso: {haciendaResult.moroso})
                                  </span>
                                </div>
                                <div className="text-[11px] text-text-muted pt-1 border-t border-border-card">
                                  Régimen: {haciendaResult.regimen} · Admin: {haciendaResult.administracion}
                                </div>
                              </>
                            ) : (
                              <div className="text-alert">
                                {haciendaResult.message || 'Cédula no inscrita en Ministerio de Hacienda.'}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Tarjeta 2: Tipo de Cambio Oficial BCCR */}
                      <div className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-primary" />
                            <span className="text-xs font-bold font-mono text-lavender">TIPO DE CAMBIO BCCR (BANCO CENTRAL)</span>
                          </div>
                          <span className="text-[10px] font-mono text-text-muted">OFICIAL CR</span>
                        </div>

                        {bccrData ? (
                          <div className="grid grid-cols-2 gap-3 font-mono text-center">
                            <div className="p-3 bg-bg-input border border-border-card rounded-xl">
                              <span className="text-[10px] text-text-muted block">COMPRA</span>
                              <span className="text-base font-bold text-safe">₡{bccrData.compra}</span>
                            </div>
                            <div className="p-3 bg-bg-input border border-border-card rounded-xl">
                              <span className="text-[10px] text-text-muted block">VENTA</span>
                              <span className="text-base font-bold text-lavender">₡{bccrData.venta}</span>
                            </div>
                            <div className="col-span-2 text-[10px] text-text-muted">
                              Referencia oficial del BCCR · Fecha: {bccrData.fecha}
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-text-muted font-mono text-center py-2">
                            Cargando tipo de cambio del Banco Central de Costa Rica...
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ---------------- 12 INFORMACIÓN (MySQL) ---------------- */}
              {activeScreen === '12 Academia digital' && (() => {
                const totalLessons = academyModules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0);
                const completedCount = completedLessonIds.length;
                const progressPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
                return (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">Academia de Seguridad · Información</h1>
                      <p className="text-xs text-text-muted">Aprende a detectar fraudes digitales en Costa Rica con módulos prácticos y evaluaciones breves.</p>
                    </div>
                    <div className="bg-bg-card border border-border-card rounded-2xl px-4 py-3 flex items-center gap-4 shadow-sm shrink-0">
                      <div className="space-y-1 min-w-[130px]">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-text-muted">Progreso general</span>
                          <span className="text-lavender font-bold">{progressPct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-bg-elevated overflow-hidden">
                          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                        </div>
                      </div>
                      <div className="text-right border-l border-border-card pl-3">
                        <p className="text-sm font-bold font-mono text-text-main">{completedCount} / {totalLessons}</p>
                        <span className="text-[10px] text-text-muted">Lecciones</span>
                      </div>
                    </div>
                  </div>

                  {/* Video Educativo Destacado */}
                  <div className="bg-bg-card border border-primary/40 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <span className="text-[10px] font-mono text-lavender font-bold uppercase">Cápsula audiovisual · SafeLink CR</span>
                        <h2 className="text-base font-bold text-text-main">Cómo operan las estafas digitales más peligrosas del momento</h2>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-bg-elevated border border-border-card text-safe">
                          ● VIDEO EDUCATIVO
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const vid = document.getElementById('info-video-player');
                            if (vid?.requestFullscreen) vid.requestFullscreen();
                            else if (vid?.webkitRequestFullscreen) vid.webkitRequestFullscreen();
                          }}
                          className="text-[11px] font-medium px-3 py-1 rounded-lg bg-primary text-white hover:opacity-90 transition"
                        >
                          Pantalla completa
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                      <div className="md:col-span-5 lg:col-span-4 flex justify-center">
                        <div className="w-full max-w-[300px] rounded-2xl overflow-hidden border border-border-card shadow-xl">
                          <video
                            id="info-video-player"
                            controls
                            preload="metadata"
                            className="w-full h-auto block"
                            src="/videos/estafas-digitales.mp4?v=3"
                          >
                            Tu navegador no soporta la reproducción de video HTML5.
                          </video>
                        </div>
                      </div>

                      <div className="md:col-span-7 lg:col-span-8 space-y-4">
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-mono uppercase tracking-wider text-lavender">
                            Resumen de la cápsula educativa
                          </span>
                          <h3 className="text-lg font-semibold text-text-main">
                            Cómo detectar las nuevas estafas digitales en Costa Rica
                          </h3>
                          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                            Este video está grabado en formato vertical (9:16). Aprende en menos de dos minutos a reconocer los engaños más comunes antes de compartir tus datos o tu dinero.
                          </p>
                        </div>

                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-text-main">
                          <li className="p-3 rounded-xl bg-bg-main border border-border-card flex items-start gap-2">
                            <span className="text-primary font-semibold">01.</span>
                            <span>Revisa siempre el dominio real antes de ingresar claves.</span>
                          </li>
                          <li className="p-3 rounded-xl bg-bg-main border border-border-card flex items-start gap-2">
                            <span className="text-primary font-semibold">02.</span>
                            <span>Nunca compartas códigos SMS, tokens ni firma digital.</span>
                          </li>
                          <li className="p-3 rounded-xl bg-bg-main border border-border-card flex items-start gap-2">
                            <span className="text-primary font-semibold">03.</span>
                            <span>Verifica el depósito SINPE directo en tu app bancaria.</span>
                          </li>
                          <li className="p-3 rounded-xl bg-bg-main border border-border-card flex items-start gap-2">
                            <span className="text-primary font-semibold">04.</span>
                            <span>Ante llamadas urgentes, cuelga y confirma por canal oficial.</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(academyModules.length > 0 ? academyModules : []).map((mod, idx) => (
                      <div key={mod.id} className="p-5 rounded-2xl bg-bg-card border border-border-card space-y-3 shadow-sm">
                        <span className="text-xs font-mono text-lavender font-bold">MÓDULO 0{idx + 1} · {mod.lessonsCount} lección(es)</span>
                        <h3 className="text-base font-bold text-text-main">{mod.title}</h3>
                        <p className="text-xs text-text-muted">{mod.description}</p>
                        {mod.lessons && mod.lessons.length > 0 && (
                          <div className="space-y-1.5 pt-2 border-t border-border-card">
                            {mod.lessons.map((les) => (
                              <div key={les.id} className="p-2.5 rounded-xl bg-bg-input border border-border-card text-[11px] space-y-1">
                                <p className="font-bold text-text-main">{les.title} ({les.durationMinutes} min)</p>
                                {les.crCaseStudy && <p className="text-text-muted">{les.crCaseStudy}</p>}
                                <button type="button" disabled={completedLessonIds.includes(les.id)} onClick={() => handleCompleteLesson(les.id)} className="mt-1 px-2 py-1 rounded border border-primary/40 text-primary disabled:text-safe disabled:border-safe/40">
                                  {completedLessonIds.includes(les.id) ? 'Lección completada' : 'Marcar como completada'}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        <button
                          onClick={() => {
                            const cat = mod.slug?.includes('sinpe') ? 'SINPE_MOVIL' : 'PHISHING_BANCARIO';
                            setCoachCategory(cat);
                            setActiveScreen('29 SafeCoach');
                          }}
                          className="text-xs font-mono text-primary hover:underline pt-1 block font-semibold"
                        >
                          Practicar en SafeCoach →
                        </button>
                      </div>
                    ))}
                    {academyModules.length === 0 && (
                      <div className="col-span-2 p-6 text-center text-xs font-mono text-text-muted bg-bg-card border border-border-card rounded-2xl">
                        Cargando módulos educativos desde MySQL...
                      </div>
                    )}
                    {academyActionMsg.text && <p role="status" className={`col-span-full text-xs font-mono ${academyActionMsg.isError ? 'text-alert' : 'text-safe'}`}>{academyActionMsg.text}</p>}
                  </div>

                  {/* Insignias obtenidas */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-text-main">Insignias obtenidas</h3>
                      <span className="text-[11px] font-mono text-text-muted">
                        {[completedCount >= 1, historyList.length >= 1, completedCount >= 2, false].filter(Boolean).length} de 4 desbloqueadas
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {[
                        { title: 'Primer Análisis', desc: historyList.length >= 1 ? 'Desbloqueada' : 'Realiza 1 análisis', unlocked: historyList.length >= 1, color: 'bg-[#4C1D75]' },
                        { title: 'Escudo SINPE', desc: completedCount >= 1 ? 'Desbloqueada' : 'Completa 1 lección', unlocked: completedCount >= 1, color: 'bg-[#DB2777]' },
                        { title: 'Detector Phishing', desc: completedCount >= 2 ? 'Desbloqueada' : 'Completa 2 lecciones', unlocked: completedCount >= 2, color: 'bg-primary' },
                        { title: 'Guardián Fiscal', desc: 'Curso Hacienda', unlocked: false, color: 'bg-bg-elevated' }
                      ].map((badge) => (
                        <div key={badge.title} className={`p-3.5 rounded-xl border flex items-center gap-3 ${badge.unlocked ? 'bg-bg-input border-primary/40' : 'bg-bg-input/60 border-border-card opacity-70'}`}>
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${badge.unlocked ? `${badge.color} text-white` : 'bg-bg-elevated text-text-muted'}`}>
                            {badge.unlocked ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-text-main">{badge.title}</p>
                            <p className="text-[10px] font-mono text-text-muted">{badge.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                );
              })()}

              {/* ---------------- 34-40 MÓDULOS DE GESTIÓN ADMINISTRATIVA (SOLO ADMIN) ---------------- */}
              {activeScreen === '35 Gestión de usuarios' && user?.role === 'ROLE_ADMIN' && (
                <AdminUsersCrud />
              )}
              {activeScreen === '37 Biblioteca Multimedia Drive' && user?.role === 'ROLE_ADMIN' && (
                <AdminMediaLibraryCrud />
              )}
              {activeScreen === '38 Consejos del Día' && user?.role === 'ROLE_ADMIN' && (
                <AdminDailyTipsCrud />
              )}
              {activeScreen === '39 Simulaciones SafeCoach' && user?.role === 'ROLE_ADMIN' && (
                <AdminCoachScenariosCrud />
              )}
              {activeScreen === '40 Dominios y Agentes' && user?.role === 'ROLE_ADMIN' && (
                <AdminDomainsAndAgentsCrud />
              )}
              {activeScreen === '34 Gestión Academia LMS' && user?.role === 'ROLE_ADMIN' && (
                <AdminAcademyManager initialTab={adminLmsInitialTab} />
              )}

              {/* ---------------- 33 ACADEMIA DE SEGURIDAD (EXCLUSIVO USUARIO) ---------------- */}
              {activeScreen === '33 Academia' && (
                <UserAcademyLMS />
              )}

              {false && activeScreen === '33 Academia' && (() => {
                const totalLessons = academyModules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0);
                const completedCount = completedLessonIds.length;
                const progressPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
                return (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">Academia de Seguridad</h1>
                      <p className="text-xs text-text-muted">Aprende a detectar fraudes digitales en Costa Rica con módulos prácticos y evaluaciones breves.</p>
                    </div>
                    <div className="bg-bg-card border border-border-card rounded-2xl px-4 py-3 flex items-center gap-4 shadow-sm shrink-0">
                      <div className="space-y-1 min-w-[130px]">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-text-muted">Progreso general</span>
                          <span className="text-lavender font-bold">{progressPct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-bg-elevated overflow-hidden">
                          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                        </div>
                      </div>
                      <div className="text-right border-l border-border-card pl-3">
                        <p className="text-sm font-bold font-mono text-text-main">{completedCount} / {totalLessons}</p>
                        <span className="text-[10px] text-text-muted">Lecciones</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-text-main">Cursos disponibles</h2>
                    <div className="flex items-center gap-1.5 text-xs font-mono">
                      {[
                        { id: 'TODOS', label: `Todos (${academyModules.length})` },
                        { id: 'EN_PROGRESO', label: 'En progreso' },
                        { id: 'COMPLETADOS', label: 'Completados' }
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setAcademyFilter(tab.id)}
                          className={`px-3 py-1 rounded-lg border transition ${academyFilter === tab.id ? 'bg-bg-elevated text-lavender border-primary/40 font-bold' : 'bg-bg-card text-text-muted border-border-card hover:text-text-main'}`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {academyModules
                      .filter((mod) => {
                        const modLessons = mod.lessons || [];
                        const modDone = modLessons.filter((l) => completedLessonIds.includes(l.id)).length;
                        const isDone = modLessons.length > 0 && modDone === modLessons.length;
                        if (academyFilter === 'COMPLETADOS') return isDone;
                        if (academyFilter === 'EN_PROGRESO') return !isDone;
                        return true;
                      })
                      .map((mod, idx) => {
                      const modLessons = mod.lessons || [];
                      const modDone = modLessons.filter((l) => completedLessonIds.includes(l.id)).length;
                      const modPct = modLessons.length > 0 ? Math.round((modDone / modLessons.length) * 100) : 0;
                      const isDone = modLessons.length > 0 && modDone === modLessons.length;
                      const CardIcon = idx === 0 ? Smartphone : idx === 1 ? ShieldCheck : Building2;
                      return (
                        <div key={mod.id} className="rounded-2xl bg-bg-card border border-border-card p-4 space-y-4 shadow-sm flex flex-col justify-between">
                          <div className="h-28 rounded-xl bg-bg-elevated/70 border border-border-card flex items-center justify-center relative">
                            <div className="w-12 h-12 rounded-2xl bg-[#4C1D75] text-white flex items-center justify-center shadow-md">
                              <CardIcon className="w-6 h-6" />
                            </div>
                            {isDone && (
                              <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#DB2777] text-white flex items-center justify-center text-xs font-bold">✓</span>
                            )}
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[10px] font-mono">
                              <span className="px-2 py-0.5 rounded-full bg-bg-elevated text-lavender font-bold">
                                {idx === 0 ? 'Nivel básico' : idx === 1 ? 'Nivel intermedio' : 'Nivel avanzado'}
                              </span>
                              <span className={isDone ? 'text-safe font-bold' : 'text-text-muted'}>
                                {isDone ? '✓ Completado' : 'En progreso'}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-text-main">{mod.title}</h3>
                            <p className="text-xs text-text-muted leading-relaxed">{mod.description}</p>
                          </div>
                          <div className="space-y-3 pt-2">
                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px] font-mono text-text-muted">
                                <span>{modDone} de {modLessons.length} lecciones</span>
                                <span className="text-lavender font-bold">{modPct}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-bg-elevated overflow-hidden">
                                <div className="h-full bg-primary rounded-full" style={{ width: `${modPct}%` }} />
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => navigateTo('12 Academia digital')}
                              className={`w-full py-2 rounded-xl text-xs font-bold transition ${isDone ? 'bg-bg-elevated text-lavender border border-border-card hover:border-primary' : 'bg-[#DB2777] hover:bg-[#BE185D] text-white'}`}
                            >
                              {isDone ? 'Repasar evaluación' : 'Continuar curso →'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Insignias obtenidas */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-text-main">Insignias obtenidas</h3>
                      <span className="text-[11px] font-mono text-text-muted">
                        {[completedCount >= 1, historyList.length >= 1, completedCount >= 2, false].filter(Boolean).length} de 4 desbloqueadas
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {[
                        { title: 'Escudo SINPE', desc: completedCount >= 1 ? 'Desbloqueada' : 'Completa 1 lección', unlocked: completedCount >= 1, color: 'bg-[#DB2777]' },
                        { title: 'Primer Análisis', desc: historyList.length >= 1 ? 'Desbloqueada' : 'Realiza 1 análisis', unlocked: historyList.length >= 1, color: 'bg-[#4C1D75]' },
                        { title: 'Detector Phishing', desc: completedCount >= 2 ? 'Desbloqueada' : 'Completa 2 lecciones', unlocked: completedCount >= 2, color: 'bg-primary' },
                        { title: 'Guardián Fiscal', desc: 'Curso Hacienda', unlocked: false, color: 'bg-bg-elevated' }
                      ].map((badge) => (
                        <div key={badge.title} className={`p-3.5 rounded-xl border flex items-center gap-3 ${badge.unlocked ? 'bg-bg-input border-primary/40' : 'bg-bg-input/60 border-border-card opacity-70'}`}>
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${badge.unlocked ? `${badge.color} text-white` : 'bg-bg-elevated text-text-muted'}`}>
                            {badge.unlocked ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-text-main">{badge.title}</p>
                            <p className="text-[10px] font-mono text-text-muted">{badge.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                );
              })()}

              {/* ---------------- 17 PERFIL (RF-19) ---------------- */}
              {activeScreen === '17 Perfil' && (
                <div className="max-w-md mx-auto space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-text-main">Perfil</h1>
                    <p className="text-xs text-text-muted">Gestión de usuario y preferencias de privacidad (Ley 8968)</p>
                  </div>

                  {profileMsg.text && (
                    <div role="status" className={`p-3 rounded-xl text-xs font-mono border ${profileMsg.isError ? 'bg-alert/10 border-alert/30 text-alert' : 'bg-safe/10 border-safe/30 text-safe'}`}>
                      {profileMsg.text}
                    </div>
                  )}

                  <form onSubmit={handleUpdateProfile} className="bg-bg-card border border-border-card rounded-2xl p-6 space-y-4 shadow-sm">
                    <div>
                      <span className="text-xs font-mono text-text-muted block mb-1">Nombre Completo</span>
                      <input
                        type="text"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2 text-xs text-text-main focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <span className="text-xs font-mono text-text-muted block mb-1">Correo (Inmutable)</span>
                      <p className="text-sm font-mono text-lavender p-2 bg-bg-input rounded-xl border border-border-card">
                        {user?.email || 'admin@safelink.cr'}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs font-mono text-text-muted block mb-1">Rol en SafeLink</span>
                      <p className="text-xs font-mono text-safe font-bold">
                        {user?.role || 'ROLE_ADMIN'}
                      </p>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition"
                    >
                      Guardar Cambios de Perfil
                    </button>

                    <div className="pt-4 border-t border-border-card space-y-2">
                      <button
                        type="button"
                        onClick={() => navigateTo('18 Política de privacidad')}
                        className="text-xs font-mono text-lavender hover:underline block"
                      >
                        Política de privacidad (Ley 8968) →
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo('19 Términos y condiciones')}
                        className="text-xs font-mono text-lavender hover:underline block"
                      >
                        Términos y condiciones →
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo('20 Solicitud de baja')}
                        className="text-xs font-mono text-alert hover:underline block"
                      >
                        Solicitar baja o eliminación de datos →
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ---------------- 18 PRIVACIDAD / 19 TERMINOS / 20 SOLICITUD BAJA / 21 ESTADO BAJA ---------------- */}
              {['18 Política de privacidad', '19 Términos y condiciones', '20 Solicitud de baja', '21 Estado de baja'].includes(activeScreen) && (
                <div className="max-w-2xl mx-auto space-y-6">
                  <div>
                    <h1 className="text-2xl font-bold text-text-main">{activeScreen.slice(3)}</h1>
                    <p className="text-xs font-mono text-lavender">Marco de Transparencia y Ley 8968 (Costa Rica)</p>
                  </div>

                  <div className="bg-bg-card border border-border-card rounded-2xl p-6 space-y-4 text-xs leading-relaxed text-text-main shadow-sm">
                    <div className="p-3 bg-bg-input border border-border-card rounded-xl space-y-1">
                      <h4 className="font-bold text-lavender font-mono">01 Finalidad del servicio</h4>
                      <p className="text-text-muted">Orientación preventiva y educativa sobre vectores de fraude digital sin fines de monitoreo masivo.</p>
                    </div>
                    <div className="p-3 bg-bg-input border border-border-card rounded-xl space-y-1">
                      <h4 className="font-bold text-lavender font-mono">02 Tratamiento de datos</h4>
                      <p className="text-text-muted">Sanitización y anonimización de PII antes de cualquier procesamiento con modelos de inteligencia artificial.</p>
                    </div>
                    <div className="p-3 bg-bg-input border border-border-card rounded-xl space-y-1">
                      <h4 className="font-bold text-lavender font-mono">03 Derechos y responsabilidades</h4>
                      <p className="text-text-muted">Acceso, rectificación y eliminación en cualquier momento según las directrices de la Agencia de Protección de Datos.</p>
                    </div>
                    <div className="p-3 bg-bg-input border border-border-card rounded-xl space-y-1">
                      <h4 className="font-bold text-lavender font-mono">04 Contacto y solicitudes</h4>
                      <p className="text-text-muted">contacto@safelink.cr • Soporte técnico institucional</p>
                    </div>

                    {activeScreen === '20 Solicitud de baja' && (
                      <div className="pt-2">
                        <button
                          onClick={async () => {
                            const token = localStorage.getItem('safelink_token');
                            try {
                              const res = await fetch('/api/auth/request-data-deletion', {
                                method: 'POST',
                                headers: { 'Authorization': `Bearer ${token}` }
                              });
                              const data = await res.json().catch(() => ({}));
                              if (res.ok && data.success) {
                                const result = { ok: true, message: data.message || 'Solicitud procesada.' };
                                setDeletionResult(result);
                                localStorage.setItem('safelink_deletion_result', JSON.stringify(result));
                                setActiveScreen('21 Estado de baja');
                              } else {
                                const result = { ok: false, message: data.message || 'No se pudo registrar la solicitud de baja.' };
                                setDeletionResult(result);
                                localStorage.setItem('safelink_deletion_result', JSON.stringify(result));
                              }
                            } catch {
                              const result = { ok: false, message: 'Error al conectar con el backend. Intente de nuevo.' };
                              setDeletionResult(result);
                              localStorage.setItem('safelink_deletion_result', JSON.stringify(result));
                            }
                          }}
                          className="w-full py-2.5 rounded-xl bg-alert/20 border border-alert/40 text-alert font-mono font-bold hover:bg-alert/30 transition"
                        >
                          Confirmar Solicitud de Baja
                        </button>
                        {deletionResult.ok === false && (
                          <p className="mt-3 text-xs font-mono text-alert">{deletionResult.message}</p>
                        )}
                      </div>
                    )}

                    {activeScreen === '21 Estado de baja' && (
                      deletionResult.ok === true ? (
                        <div className="p-4 rounded-xl bg-safe/10 border border-safe/30 text-safe font-mono font-bold">
                          ✓ {deletionResult.message || 'Solicitud de baja procesada según la Ley 8968.'}
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl bg-alert/10 border border-alert/30 text-alert font-mono font-bold">
                          No hay una solicitud de baja confirmada en esta sesión. {deletionResult.message}
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* BARRA INTERNA DE LOS 8 AGENTES IA (Solo en móvil; en escritorio están en el submenú del sidebar) */}
              {agentTabs.some((t) => t.id === activeScreen) && (
                <div className="md:hidden max-w-3xl mx-auto mb-5 flex items-center gap-1.5 flex-wrap pb-3 border-b border-border-card">
                  {agentTabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => navigateTo(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-mono border transition ${
                        activeScreen === tab.id
                          ? 'bg-primary text-white border-primary font-bold shadow-sm'
                          : 'bg-bg-card text-text-muted border-border-card hover:border-primary/50 hover:text-text-main'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}

              {/* ---------------- 23-27 & 36 AGENTES ESCÁNER (MailGuard, LinkGuard, ScamGuard, VisionGuard, OfferGuard, CallGuard) ---------------- */}
              {['23 MailGuard', '24 LinkGuard', '25 ScamGuard', '26 VisionGuard', '27 OfferGuard', '36 CallGuard'].includes(activeScreen) && (
                <div className="space-y-6 max-w-3xl mx-auto">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">{activeScreen.slice(3)}</h1>
                      <p className="text-xs text-text-muted">Inspección contextualizada en vivo con persistencia en MySQL</p>
                    </div>
                    <span className="text-xs font-mono px-3 py-1 rounded-full bg-bg-card border border-border-card text-safe">
                      ● ACTIVO
                    </span>
                  </div>

                  {/* Tarjeta de Entrada del Agente */}
                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
                    <h3 className="text-xs font-mono font-bold text-text-muted uppercase">
                      {activeScreen.includes('MailGuard') ? 'Correo sospechoso' :
                        (activeScreen.includes('LinkGuard') ? 'Enlace o dominio' :
                        (activeScreen.includes('ScamGuard') ? 'Mensaje sospechoso (WhatsApp / SMS)' :
                        (activeScreen.includes('VisionGuard') ? 'Comprobante SINPE Móvil (PNG / JPG)' : 'Oferta comercial o laboral')))}
                    </h3>

                    {activeScreen.includes('VisionGuard') ? (
                      <div className="space-y-3">
                        <div className="border border-dashed border-border-card rounded-xl p-6 text-center bg-bg-input space-y-2">
                          <p className="text-xs font-mono text-text-muted">Seleccionar captura PNG/JPG (Base64 → OpenRouter Vision + Tesseract OCR)</p>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                            className="text-xs font-mono text-text-muted file:bg-bg-elevated file:border-0 file:rounded-lg file:px-3 file:py-1.5 file:text-xs file:text-text-main file:cursor-pointer"
                          />
                          {receiptFile && (
                            <p className="text-xs font-mono text-safe pt-1">
                              Archivo listo: {receiptFile.name} ({Math.round(receiptFile.size / 1024)} KB)
                            </p>
                          )}
                        </div>
                        <input
                          type="url"
                          value={receiptImageUrl}
                          onChange={(e) => setReceiptImageUrl(e.target.value)}
                          placeholder="O pega la URL directa de una imagen de comprobante (https://...)"
                          className="w-full bg-bg-input border border-border-card rounded-xl px-4 py-2.5 text-xs font-mono text-text-main focus:outline-none focus:border-primary"
                        />
                        <textarea
                          rows={2}
                          value={agentInput}
                          onChange={(e) => setAgentInput(e.target.value)}
                          placeholder="(Opcional) Texto visible en el comprobante: ej. SINPE Móvil Banco Nacional ¢65,000..."
                          className="w-full bg-bg-input border border-border-card rounded-xl p-3 text-xs font-mono text-text-main focus:outline-none focus:border-primary resize-none"
                        />
                      </div>
                    ) : (
                      <textarea
                        rows={3}
                        value={agentInput}
                        onChange={(e) => setAgentInput(e.target.value)}
                        placeholder={
                          activeScreen.includes('MailGuard') ? 'Pega asunto y contenido del correo sospechoso...' :
                          (activeScreen.includes('LinkGuard') ? 'Pega el enlace sospechoso (ej: http://bac-seguridad-actualizar-cr.com)...' :
                          (activeScreen.includes('ScamGuard') ? 'Pega el mensaje recibido en WhatsApp o SMS...' :
                          'Describe la oferta laboral o comercial recibida...'))
                        }
                        className="w-full bg-bg-input border border-border-card rounded-xl p-4 text-xs font-mono text-text-main focus:outline-none focus:border-primary resize-none"
                      />
                    )}

                    <button
                      onClick={() => handleRunAgent(activeScreen.toLowerCase())}
                      disabled={agentLoading}
                      className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition flex items-center justify-center gap-2 shadow-md"
                    >
                      {agentLoading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Analizando en backend...</span>
                        </>
                      ) : (
                        <span>Analizar ahora</span>
                      )}
                    </button>
                  </div>

                  {/* Tarjeta de Resultado con Bloqueador Activo si es Estafa */}
                  {agentResult && (
                    <div className={`border rounded-2xl p-5 sm:p-6 space-y-4 transition-all shadow-md ${
                      agentResult?.isBlocked
                        ? 'bg-alert/10 border-alert/60 shadow-[0_0_25px_rgba(255,157,171,0.25)]'
                        : 'bg-bg-card border-border-card'
                    }`}>
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          {agentResult?.isBlocked ? (
                            <div className="flex items-center gap-2 text-alert">
                              <ShieldAlert className="w-5 h-5 animate-bounce" />
                              <h3 className="text-sm font-bold tracking-wide uppercase">
                                🛑 AMENAZA NEUTRALIZADA Y BLOQUEADA DIRECTAMENTE
                              </h3>
                            </div>
                          ) : (
                            <h3 className="text-sm font-bold text-text-main">
                              Resultado ({agentResult.verdict} · Riesgo {agentResult.riskScore}/100)
                            </h3>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {agentResult?.provider && (
                            <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-bg-input border border-border-card text-lavender">
                              {agentResult.provider}
                            </span>
                          )}
                          <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full ${
                            agentResult?.isBlocked
                              ? 'bg-alert text-white'
                              : 'bg-bg-elevated text-safe'
                          }`}>
                            {agentResult?.isBlocked ? 'ACCESO BLOQUEADO' : 'Orientación preventiva'}
                          </span>
                        </div>
                      </div>

                      {agentResult?.isBlocked && (
                        <div className="p-3.5 bg-bg-main border border-alert/40 rounded-xl space-y-1">
                          <span className="text-xs font-mono text-alert font-bold block">ESCUDO SAFELINK AI ACTIVO:</span>
                          <p className="text-xs text-text-main">
                            Se detectó un patrón de estafa inminente. El contenido ha sido neutralizado de inmediato y auditado en MySQL para proteger al usuario.
                          </p>
                        </div>
                      )}

                      <div className="space-y-3 pt-1">
                        <div className="p-3 bg-bg-input border border-border-card rounded-xl">
                          <span className="text-xs font-mono text-lavender block mb-1 font-bold">Indicadores identificados:</span>
                          <p className="text-xs text-text-main font-mono">
                            {agentResult?.indicators?.length > 0 ? agentResult.indicators.join(' • ') : 'Sin señales críticas de fraude detectadas.'}
                          </p>
                        </div>

                        <div className="p-3 bg-bg-input border border-border-card rounded-xl">
                          <span className="text-xs font-mono text-lavender block mb-1 font-bold">Explicación y recomendación:</span>
                          <p className="text-xs text-text-main">{agentResult?.summary}</p>
                        </div>

                        {agentResult?.forensicChecks && (
                          <div className="p-3 bg-bg-input border border-border-card rounded-xl text-[11px] font-mono text-text-muted space-y-1">
                            <span className="text-safe font-bold block">Metadatos Forenses VisionGuard:</span>
                            <p>Modelo Visión: {agentResult.forensicChecks.visionModel} · Origen: {agentResult.forensicChecks.inputSource} · OCR: {agentResult.forensicChecks.ocrEngine}</p>
                          </div>
                        )}

                        <div className="flex justify-end">
                          <button
                            onClick={() => handleExportReport(agentResult)}
                            className="px-4 py-2 rounded-xl bg-bg-elevated border border-border-card text-xs font-mono text-lavender hover:border-primary transition flex items-center gap-2"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Descargar informe</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ---------------- 28 SAFEASSISTANT CHAT INTERACTIVO (/api/agents/chat) ---------------- */}
              {activeScreen === '28 SafeAssistant' && (
                <div className="space-y-4 max-w-3xl mx-auto flex flex-col h-full">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">SafeAssistant Chat</h1>
                      <p className="text-xs text-text-muted">Orientación preventiva ciudadana 24/7 para Costa Rica</p>
                    </div>
                    <span className="text-xs font-mono px-3 py-1 rounded-full bg-bg-card border border-border-card text-safe">● ACTIVO</span>
                  </div>

                  <div className="bg-bg-card border border-border-card rounded-2xl p-4 sm:p-5 space-y-3 max-h-[420px] overflow-y-auto shadow-sm">
                    {chatMessages.map((msg, idx) => (
                      <div key={idx} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                        <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs space-y-2 ${
                          msg.sender === 'user'
                            ? 'bg-primary text-white'
                            : 'bg-bg-input border border-border-card text-text-main'
                        }`}>
                          <p className="leading-relaxed">{msg.text}</p>
                          {msg.tips && msg.tips.length > 0 && (
                            <ul className="pt-2 border-t border-border-card space-y-1 text-[11px] font-mono text-lavender">
                              {msg.tips.map((tip, tIdx) => (
                                <li key={tIdx}>• {tip}</li>
                              ))}
                            </ul>
                          )}
                          {msg.provider && (
                            <span className="block text-[10px] font-mono text-text-muted pt-1">{msg.provider}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleSendChat} className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Pregunta sobre SINPE Móvil, Hacienda, llamadas del OIJ o bancos..."
                      className="flex-1 bg-bg-card border border-border-card rounded-xl px-4 py-2.5 text-xs font-mono text-text-main focus:outline-none focus:border-primary"
                    />
                    <button
                      type="submit"
                      disabled={chatLoading}
                      className="px-5 py-2.5 rounded-xl bg-primary hover:opacity-90 text-xs font-bold text-white transition"
                    >
                      {chatLoading ? '...' : 'Enviar'}
                    </button>
                  </form>
                </div>
              )}

              {/* ---------------- 29 SAFECOACH SIMULADOR INTERACTIVO (/api/agents/coach/simulation) ---------------- */}
              {activeScreen === '29 SafeCoach' && (
                <div className="space-y-6 max-w-3xl mx-auto">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">SafeCoach Educativo</h1>
                      <p className="text-xs text-text-muted">Simulador interactivo de ingeniería social en Costa Rica</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => loadCoachScenario('SINPE_MOVIL')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition ${
                          coachCategory === 'SINPE_MOVIL' ? 'bg-primary text-white border-primary' : 'bg-bg-card text-text-muted border-border-card'
                        }`}
                      >
                        SINPE Móvil
                      </button>
                      <button
                        onClick={() => loadCoachScenario('PHISHING_BANCARIO')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition ${
                          coachCategory === 'PHISHING_BANCARIO' ? 'bg-primary text-white border-primary' : 'bg-bg-card text-text-muted border-border-card'
                        }`}
                      >
                        Phishing Bancario
                      </button>
                      <button
                        onClick={() => loadCoachScenario('ESTAFA_HACIENDA')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition ${
                          coachCategory === 'ESTAFA_HACIENDA' ? 'bg-primary text-white border-primary' : 'bg-bg-card text-text-muted border-border-card'
                        }`}
                      >
                        Hacienda CR
                      </button>
                    </div>
                  </div>

                  {coachScenario?.scenario ? (
                    <div className="bg-bg-card border border-border-card rounded-2xl p-6 space-y-5 shadow-sm">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-xs font-mono text-lavender font-bold uppercase">Escenario y micro-cápsula</span>
                        {coachScenario.provider && (
                          <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-bg-input border border-border-card text-lavender">
                            {coachScenario.provider}
                          </span>
                        )}
                      </div>
                      {coachScenario.scenario.microCapsule && (
                        <div className="p-3.5 rounded-xl bg-bg-elevated border border-primary/30 text-xs text-text-main">
                          <span className="font-mono text-[11px] font-bold text-lavender block mb-1">💡 CÁPSULA PREVENTIVA:</span>
                          {coachScenario.scenario.microCapsule}
                        </div>
                      )}
                      <div className="space-y-2">
                        <h2 className="text-lg font-bold text-text-main">{coachScenario.scenario.title}</h2>
                        <p className="text-xs text-text-muted leading-relaxed">{coachScenario.scenario.context}</p>
                      </div>

                      <div className="space-y-2.5">
                        {coachScenario.scenario.options.map((opt) => {
                          const isSelected = coachSelectedOption?.id === opt.id;
                          return (
                            <button
                              key={opt.id}
                              onClick={() => setCoachSelectedOption(opt)}
                              className={`w-full text-left p-4 rounded-xl border text-xs transition ${
                                isSelected
                                  ? (opt.isSecure ? 'bg-safe/10 border-safe text-text-main' : 'bg-alert/10 border-alert text-text-main')
                                  : 'bg-bg-input border-border-card text-text-main hover:border-primary'
                              }`}
                            >
                              <span className="font-mono font-bold text-lavender mr-2">[{opt.id}]</span>
                              {opt.text}
                            </button>
                          );
                        })}
                      </div>

                      {coachSelectedOption && (
                        <div className={`p-4 rounded-xl border text-xs space-y-2 ${
                          coachSelectedOption.isSecure
                            ? 'bg-safe/10 border-safe/40 text-safe'
                            : 'bg-alert/10 border-alert/40 text-alert'
                        }`}>
                          <p className="font-bold">{coachSelectedOption.feedback}</p>
                          <p className="text-text-main font-mono text-[11px] pt-1 border-t border-border-card">
                            Táctica analizada: {coachScenario.scenario.tacticAnalysis}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-6 bg-bg-card border border-border-card rounded-2xl text-center text-xs font-mono text-text-muted">
                      Cargando escenario interactivo de SafeCoach...
                    </div>
                  )}
                </div>
              )}

              {/* ---------------- 30 THREATINTEL CR (/api/agents/threat-intel/overview) ---------------- */}
              {activeScreen === '30 ThreatIntel' && (
                <div className="space-y-6 max-w-3xl mx-auto">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">ThreatIntel CR</h1>
                      <p className="text-xs text-text-muted">Panorama de amenazas activas e IoCs en tiempo real desde MySQL</p>
                    </div>
                    <span className="text-xs font-mono px-3 py-1 rounded-full bg-bg-card border border-border-card text-safe">● EN VIVO</span>
                  </div>

                  {threatOverview?.data ? (
                    <>
                      {threatOverview.data.aiSummary && (
                        <div className="bg-bg-card border border-primary/40 rounded-2xl p-5 space-y-2 shadow-sm">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <span className="text-xs font-mono font-bold text-lavender uppercase">Síntesis de Inteligencia IA (Costa Rica)</span>
                            {threatOverview.provider && (
                              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-bg-input border border-border-card text-lavender">
                                {threatOverview.provider}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-text-main leading-relaxed">{threatOverview.data.aiSummary}</p>
                          {threatOverview.data.recommendedCitizenAlert && (
                            <p className="text-xs font-mono text-safe pt-2 border-t border-border-card">
                              Alerta prioritaria: {threatOverview.data.recommendedCitizenAlert}
                            </p>
                          )}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-bg-card border border-border-card rounded-2xl p-4">
                          <span className="text-xs font-mono text-text-muted">Escaneos registrados</span>
                          <p className="text-2xl font-bold font-mono text-lavender">{threatOverview.data.totalScansToday}</p>
                        </div>
                        <div className="bg-bg-card border border-border-card rounded-2xl p-4">
                          <span className="text-xs font-mono text-text-muted">Alertas activas CR</span>
                          <p className="text-2xl font-bold font-mono text-alert">{threatOverview.data.crCommunityAlertsActive}</p>
                        </div>
                        <div className="bg-bg-card border border-border-card rounded-2xl p-4">
                          <span className="text-xs font-mono text-text-muted">IoCs monitoreados</span>
                          <p className="text-2xl font-bold font-mono text-safe">{threatOverview.data.latestIoCs?.length || 0}</p>
                        </div>
                      </div>

                      <div className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-3">
                        <h3 className="text-xs font-mono font-bold text-lavender uppercase">Vectores predominantes en Costa Rica</h3>
                        {(threatOverview.data.topThreatsCR || []).map((t, i) => (
                          <div key={i} className="space-y-1">
                            <div className="flex justify-between text-xs font-mono">
                              <span className="text-text-main">{t.category}</span>
                              <span className="text-lavender font-bold">{t.percentage}% ({t.trend})</span>
                            </div>
                            <div className="h-2 bg-bg-input rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-primary to-lavender" style={{ width: `${t.percentage}%` }}></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="p-6 bg-bg-card border border-border-card rounded-2xl text-center text-xs font-mono text-text-muted">
                      Cargando inteligencia de amenazas desde MySQL...
                    </div>
                  )}
                </div>
              )}

              {/* ---------------- 32 QUIÉNES SOMOS ---------------- */}
              {activeScreen === '32 Quienes somos' && (
                <div className="space-y-6 max-w-4xl mx-auto">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h1 className="text-2xl font-bold text-text-main">Quiénes somos</h1>
                      <p className="text-xs text-text-muted">Compromiso ciudadano con la seguridad digital en Costa Rica</p>
                    </div>
                    <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-bg-elevated border border-primary/30 text-lavender">
                      SAFELINK AI · COSTA RICA
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center bg-bg-card border border-border-card rounded-2xl p-6 shadow-sm">
                    <div className="space-y-3">
                      <h2 className="text-lg font-bold text-text-main">Nuestra Historia</h2>
                      <p className="text-xs text-text-muted leading-relaxed">
                        SafeLink AI nació en Costa Rica como una respuesta tecnológica y humana ante el aumento de estafas digitales mediante SINPE Móvil, phishing bancario, suplantación del Ministerio de Hacienda y llamadas carcelarias.
                      </p>
                      <p className="text-xs text-text-muted leading-relaxed">
                        Nuestro objetivo es empoderar a la ciudadanía con herramientas preventivas claras, inteligencia artificial responsable y cumplimiento estricto de la Ley N.° 8968.
                      </p>
                    </div>
                    <img
                      src="/quienes-somos-safelink.jpg"
                      alt="SafeLink AI - Prevención de Fraudes Digitales en Costa Rica"
                      className="w-full h-auto rounded-xl border border-border-card object-contain"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-2 shadow-sm">
                      <h3 className="text-sm font-bold text-lavender">Misión</h3>
                      <p className="text-xs text-text-muted leading-relaxed">Prevenir fraudes digitales en Costa Rica mediante verificación accesible, educación continua y análisis preventivo.</p>
                    </div>
                    <div className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-2 shadow-sm">
                      <h3 className="text-sm font-bold text-lavender">Visión</h3>
                      <p className="text-xs text-text-muted leading-relaxed">Ser la plataforma referente de ciberdefensa ciudadana y confianza digital en Centroamérica.</p>
                    </div>
                    <div className="bg-bg-card border border-border-card rounded-2xl p-5 space-y-2 shadow-sm">
                      <h3 className="text-sm font-bold text-lavender">Valores</h3>
                      <p className="text-xs text-text-muted leading-relaxed">Transparencia, privacidad (Ley 8968), empatía sin culpar a la víctima y rigor técnico.</p>
                    </div>
                  </div>

                  <div className="bg-bg-card border border-border-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                    <div>
                      <span className="text-text-muted block">Contacto institucional verificado:</span>
                      <span className="text-lavender font-bold">info@safelink.cr · soporte@safelink.cr</span>
                    </div>
                    <span className="text-text-muted">San José, Costa Rica</span>
                  </div>
                </div>
              )}

            </main>

            {/* BARRA DE NAVEGACIÓN INFERIOR MÓVIL (Solo cuando hay sesión iniciada) */}
            {user && !isAuthScreen && (
              <nav className={`${isMobilePreview ? 'grid' : 'grid md:hidden'} grid-cols-5 border-t border-border-card bg-bg-card px-1 py-2 shrink-0`}>
                {[
                  { id: userDashboard, label: 'Inicio', icon: Activity },
                  { id: '08 Centro de análisis', label: 'Analizar', icon: Search },
                  { id: '23 MailGuard', label: 'Agentes', icon: ShieldCheck },
                  { id: '11 Centro de amenazas', label: 'Alertas', icon: ShieldAlert },
                  { id: '17 Perfil', label: 'Cuenta', icon: UserCheck }
                ].map((tab) => {
                  const TabIcon = tab.icon;
                  const active = activeScreen === tab.id;
                  return (
                    <button
                      key={tab.label}
                      onClick={() => navigateTo(tab.id)}
                      className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[10px] font-mono transition ${
                        active ? 'text-lavender font-bold bg-bg-elevated' : 'text-text-muted hover:text-text-main'
                      }`}
                    >
                      <TabIcon className="w-4 h-4" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}

            {/* BARRA INFERIOR / FOOTER ESCRITORIO SAFELINK AI */}
            <footer className={`${isMobilePreview ? 'hidden' : 'hidden md:flex'} border-t border-border-card px-6 py-3 bg-bg-card items-center justify-between gap-2 text-[11px] font-mono text-text-muted shrink-0`}>
              <div className="flex items-center gap-4">
                {user ? (
                  <>
                    <button onClick={() => navigateTo(userDashboard)} className="hover:text-lavender">Inicio</button>
                    <button onClick={() => navigateTo('08 Centro de análisis')} className="hover:text-lavender">Analizar</button>
                    <button onClick={() => navigateTo('17 Perfil')} className="hover:text-lavender">Perfil</button>
                  </>
                ) : (
                  <>
                    <button onClick={() => navigateTo('18 Política de privacidad')} className="hover:text-lavender">Privacidad</button>
                    <button onClick={() => navigateTo('19 Términos y condiciones')} className="hover:text-lavender">Términos</button>
                  </>
                )}
              </div>
              <div className="text-right">
                SafeLink AI · Prevención de Fraudes Digitales · Costa Rica
              </div>
            </footer>
          </div>
        </div>
      </div>
      {/* ASISTENTE FLOTANTE SAFEASSISTANT (Esquina inferior derecha) */}
      {user && !isAuthScreen && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2">
          {floatingChatOpen && (
            <div className="w-80 sm:w-96 bg-bg-card border border-primary/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[460px]">
              <div className="p-3 bg-primary text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" />
                  <span className="text-xs font-bold">SafeAssistant 24/7</span>
                </div>
                <button type="button" onClick={() => setFloatingChatOpen(false)} className="hover:opacity-80" aria-label="Cerrar asistente">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 p-3 space-y-2 overflow-y-auto text-xs bg-bg-main">
                {chatMessages.slice(-4).map((m, idx) => (
                  <div key={idx} className={`p-2.5 rounded-xl ${m.sender === 'user' ? 'bg-primary text-white ml-6' : 'bg-bg-card border border-border-card text-text-main mr-6'}`}>
                    {m.text}
                  </div>
                ))}
                {chatLoading && <p className="text-[11px] font-mono text-lavender">Consultando a SafeAssistant...</p>}
              </div>
              <form onSubmit={handleSendChat} className="p-2 border-t border-border-card bg-bg-card flex gap-1.5">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Consulta rápida..."
                  className="flex-1 bg-bg-input border border-border-card rounded-lg px-2.5 py-1.5 text-xs text-text-main focus:outline-none focus:border-primary"
                />
                <button type="submit" disabled={chatLoading} className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold">
                  Enviar
                </button>
              </form>
            </div>
          )}
          <button
            type="button"
            onClick={() => setFloatingChatOpen((v) => !v)}
            className="w-12 h-12 rounded-full bg-primary hover:opacity-90 text-white shadow-xl flex items-center justify-center transition"
            title="Abrir SafeAssistant"
            aria-label="Abrir SafeAssistant"
          >
            <MessageCircle className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  );
}
