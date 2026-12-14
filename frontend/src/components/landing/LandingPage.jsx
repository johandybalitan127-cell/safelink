import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  ShieldAlert,
  Link as LinkIcon,
  MessageSquare,
  Receipt,
  Globe,
  UserX,
  ArrowRight,
  Sun,
  Moon,
  Menu,
  X,
  Compass,
  PhoneIncoming,
  FileText,
  GraduationCap,
  Headphones,
  BellRing,
  AudioLines,
  Image as ImageIcon,
  Lock,
  Play,
  ChevronDown,
  Users,
  HeartHandshake,
  Store,
  Landmark,
  Briefcase,
  Home,
  CheckCircle2,
  AlertTriangle,
  ScanSearch,
  Send,
  Shield,
} from 'lucide-react';
import LandingBackground from './LandingBackground';
import InteractiveDemo from './InteractiveDemo';
import ErrorBoundary from '../ErrorBoundary';

const HeroShield3D = lazy(() => import('./HeroShield3D'));
const AINeuralCore3D = lazy(() => import('./AINeuralCore3D'));

function HeroShieldFallback() {
  return (
    <div className="relative w-full h-[360px] sm:h-[460px] flex items-center justify-center">
      <div className="absolute w-64 h-64 rounded-full bg-gradient-to-tr from-[#9333EA]/30 to-[#DB2777]/30 blur-3xl animate-pulse" />
      <div className="relative z-10 w-44 h-44 rounded-3xl bg-gradient-to-br from-[#4C1D75] via-[#6D28D9] to-[#DB2777] p-0.5 shadow-2xl shadow-purple-500/30">
        <div className="w-full h-full rounded-[22px] bg-[#140724]/90 backdrop-blur-xl flex flex-col items-center justify-center gap-2 text-white">
          <ShieldCheck className="w-16 h-16 text-[#E9D5FF]" />
          <span className="text-xs font-semibold tracking-wide text-purple-200">SafeLink Shield</span>
        </div>
      </div>
    </div>
  );
}

function AINeuralCoreFallback() {
  return (
    <div className="w-full h-[360px] sm:h-[440px] rounded-3xl bg-gradient-to-br from-[#2E0E4F] via-[#4C1D75] to-[#180828] border border-purple-500/30 flex flex-col items-center justify-center p-6 text-center gap-4">
      <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#9333EA] to-[#DB2777] flex items-center justify-center shadow-lg shadow-purple-500/30">
        <ShieldCheck className="w-10 h-10 text-white" />
      </div>
      <span className="text-xs font-mono text-purple-200">Cargando núcleo 3D de agentes IA...</span>
    </div>
  );
}

const NAV_LINKS = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'funcionalidades', label: 'Funcionalidades' },
  { id: 'como-funciona', label: 'Cómo funciona' },
  { id: 'academia', label: 'Academia' },
  { id: 'sobre-nosotros', label: 'Sobre nosotros' },
];

const REAL_AGENTS = [
  { name: 'MailGuard', role: 'Correos y encabezados', desc: 'Analiza remitentes sospechosos, suplantación de entidades y señales de phishing en correos.' },
  { name: 'LinkGuard', role: 'Enlaces y URLs', desc: 'Evalúa dominios engañosos, enlaces acortados y rutas maliciosas sin exponerte.' },
  { name: 'ScamGuard', role: 'WhatsApp y SMS', desc: 'Detecta urgencia artificial, robo de códigos de verificación y estafas por mensajería.' },
  { name: 'VisionGuard', role: 'Imágenes y SINPE', desc: 'Inspecciona capturas de pantalla y comprobantes de SINPE Móvil en busca de inconsistencias.' },
  { name: 'OfferGuard', role: 'Ofertas y empleos', desc: 'Identifica falsas ofertas laborales, premios inexistentes y cobros anticipados.' },
  { name: 'CallGuard', role: 'Llamadas sospechosas', desc: 'Orienta ante llamadas desconocidas, falsa ingeniería social y suplantación telefónica.' },
  { name: 'SafeAssistant', role: 'Asistente ciudadano', desc: 'Responde dudas de ciberseguridad en lenguaje claro y acompaña paso a paso.' },
  { name: 'SafeCoach', role: 'Guía educativa', desc: 'Refuerza hábitos preventivos y apoya el aprendizaje práctico en la academia.' },
  { name: 'ThreatIntel', role: 'Alertas locales', desc: 'Centraliza modalidades de estafa reportadas y contexto preventivo para Costa Rica.' },
];

const ACADEMY_TOPICS = [
  {
    title: 'Cómo identificar enlaces peligrosos',
    desc: 'Aprende a revisar dominios, extensiones engañosas y acortadores antes de hacer clic.',
    icon: LinkIcon,
  },
  {
    title: 'Cómo reconocer comprobantes falsos de SINPE Móvil',
    desc: 'Conoce qué revisar en tus movimientos bancarios reales y por qué una captura no basta.',
    icon: Receipt,
  },
  {
    title: 'Cómo detectar mensajes sospechosos',
    desc: 'Reconoce tácticas de urgencia, falsa paquetería y robo de códigos por WhatsApp o SMS.',
    icon: MessageSquare,
  },
  {
    title: 'Cómo proteger tus cuentas',
    desc: 'Activa verificación en dos pasos, contraseñas seguras y protege tu firma digital.',
    icon: Lock,
  },
  {
    title: 'Qué hacer si eres víctima de una estafa',
    desc: 'Pasos inmediatos para resguardar tus cuentas, contactar a tu banco y denunciar en el OIJ.',
    icon: ShieldAlert,
  },
];

const AUDIENCE_GROUPS = [
  { title: 'Jóvenes', desc: 'Protección frente a enlaces virales, redes sociales y falsas ofertas de empleo.', icon: Compass },
  { title: 'Adultos mayores', desc: 'Orientación clara y accesible ante llamadas engañosas y mensajes de suplantación.', icon: HeartHandshake },
  { title: 'Emprendedores', desc: 'Herramientas de apoyo para validar comprobantes SINPE Móvil y ventas en línea.', icon: Briefcase },
  { title: 'Familias', desc: 'Educación preventiva práctica para cuidar cuentas, dispositivos y privacidad en casa.', icon: Home },
  { title: 'Comercios', desc: 'Prevención ante pagos ficticios, correos apócrifos de Hacienda y suplantación.', icon: Store },
  { title: 'Usuarios bancarios', desc: 'Alerta temprana contra phishing bancario, robo de tokens y sitios clonados.', icon: Landmark },
];

const FAQ_ITEMS = [
  {
    q: '¿Qué es SafeLink?',
    a: 'SafeLink AI es una plataforma de prevención de fraudes digitales diseñada para Costa Rica. Combina agentes especializados de inteligencia artificial, herramientas de análisis y una academia educativa para ayudarte a verificar contenido sospechoso antes de interactuar con él.',
  },
  {
    q: '¿Cómo puedo analizar un enlace sospechoso?',
    a: 'Crea una cuenta o inicia sesión en SafeLink, ingresa al módulo de Nuevo análisis o al agente LinkGuard, pega la dirección web sin abrirla en tu navegador y recibirás una evaluación orientativa de riesgo junto con recomendaciones preventivas.',
  },
  {
    q: '¿SafeLink puede detectar comprobantes falsos de SINPE Móvil?',
    a: 'VisionGuard analiza imágenes de comprobantes en busca de inconsistencias visuales y señales comunes de manipulación. Sin embargo, ninguna imagen garantiza autenticidad por sí sola: siempre debes verificar la acreditación real directamente en la aplicación oficial de tu banco.',
  },
  {
    q: '¿Qué debo hacer si recibo un mensaje extraño?',
    a: 'No hagas clic en enlaces, no descargues archivos ni compartas códigos de verificación. Puedes copiar el texto del mensaje y analizarlo en ScamGuard para identificar señales de ingeniería social y recibir recomendaciones claras.',
  },
  {
    q: '¿Cómo protege SafeLink mi información?',
    a: 'SafeLink aplica enmascaramiento de datos sensibles (PII), controles de acceso por rol y mecanismos de supresión de datos alineados con los principios de la Ley N.° 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales en Costa Rica.',
  },
  {
    q: '¿Qué hago si fui víctima de una estafa?',
    a: 'Contacta de inmediato a tu entidad bancaria para bloquear tarjetas o accesos, cambia tus contraseñas desde un dispositivo seguro, guarda evidencias (capturas, números, correos) y presenta la denuncia ante el Organismo de Investigación Judicial (OIJ).',
  },
  {
    q: '¿Un resultado de riesgo bajo garantiza que el contenido sea seguro?',
    a: 'No. Los análisis automatizados son una herramienta preventiva y orientativa. Las técnicas de fraude evolucionan constantemente, por lo que siempre debes complementar el resultado con verificación directa en canales oficiales y sentido crítico.',
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

export default function LandingPage({
  theme,
  toggleTheme,
  onNavigateLogin,
  onNavigateRegister,
  onNavigatePrivacy,
  onNavigateTerms,
}) {
  const isLight = theme === 'light';
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('inicio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState(false);

  const stepsRef = useRef(null);
  const { scrollYProgress: stepsProgress } = useScroll({
    target: stepsRef,
    offset: ['start 75%', 'end 55%'],
  });
  const lineScale = useTransform(stepsProgress, [0, 1], [0, 1]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const sections = ['inicio', 'funcionalidades', 'como-funciona', 'academia', 'sobre-nosotros'];
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i]);
        if (el && el.getBoundingClientRect().top <= 160) {
          setActiveSection(sections[i]);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="relative min-h-screen bg-bg-main text-text-main font-sans selection:bg-primary/30 overflow-x-hidden">
      {/* 6. Fondo animado tecnológico */}
      <LandingBackground isLight={isLight} />

      {/* 4. NAVBAR PREMIUM FLOTANTE */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled ? 'py-2.5 px-3 sm:px-6' : 'py-4 px-3 sm:px-6'
        }`}
      >
        <nav
          aria-label="Navegación principal"
          className={`max-w-7xl mx-auto rounded-2xl border transition-all duration-300 px-5 sm:px-7 h-24 sm:h-[120px] flex items-center justify-between gap-4 ${
            scrolled
              ? 'bg-bg-card/85 backdrop-blur-xl border-border-card shadow-lg shadow-purple-950/10'
              : 'bg-bg-card/60 backdrop-blur-md border-border-card/60'
          }`}
        >
          {/* Logo original SafeLink transparente, sin fondo ni texto duplicado */}
          <button
            type="button"
            onClick={() => scrollToSection('inicio')}
            className="flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
            aria-label="SafeLink AI - Inicio"
          >
            <img
              src="/logo-transparent.png"
              alt="SafeLink AI"
              className="h-[72px] sm:h-[104px] w-auto object-contain select-none"
            />
          </button>

          {/* Enlaces escritorio */}
          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`relative px-3.5 py-2 rounded-xl text-[13px] font-medium transition ${
                    active ? 'text-primary' : 'text-text-muted hover:text-text-main'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="absolute inset-0 rounded-xl bg-primary/10 border border-primary/20 -z-10"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Acciones derecha */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
              className="p-2.5 rounded-xl bg-bg-main/80 border border-border-card text-text-muted hover:text-primary hover:border-primary/40 transition"
            >
              {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onNavigateLogin}
              className="hidden sm:inline-flex px-3.5 py-2 rounded-xl text-[13px] font-medium text-text-main hover:text-primary transition"
            >
              Iniciar sesión
            </button>

            <button
              type="button"
              onClick={onNavigateRegister}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-medium text-white bg-gradient-to-r from-[#5B21B6] to-[#9333EA] hover:opacity-95 shadow-sm transition"
            >
              Registrarse
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Abrir menú de navegación"
              className="lg:hidden p-2 rounded-xl bg-bg-main border border-border-card text-text-main"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </nav>

        {/* Menú móvil desplegable */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="lg:hidden max-w-7xl mx-auto mt-2 rounded-2xl bg-bg-card/95 backdrop-blur-xl border border-border-card p-4 shadow-2xl space-y-2"
            >
              {NAV_LINKS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    activeSection === item.id
                      ? 'bg-primary/15 text-primary font-semibold'
                      : 'text-text-main hover:bg-bg-main'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-2 border-t border-border-card grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigateLogin();
                  }}
                  className="py-2.5 rounded-xl border border-border-card bg-bg-main text-xs font-semibold text-text-main"
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigateRegister();
                  }}
                  className="py-2.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#DB2777] text-xs font-bold text-white"
                >
                  Registrarse
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="relative z-10">
        {/* 5. HERO PRINCIPAL MINIMALISTA CON MODELO 3D */}
        <section id="inicio" className="pt-40 sm:pt-48 pb-14 sm:pb-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Columna izquierda limpia y corporativa */}
            <motion.div
              initial="hidden"
              animate="visible"
              className="lg:col-span-6 space-y-7 text-center lg:text-left"
            >
              <motion.div variants={fadeUp} custom={0} className="inline-flex">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium bg-primary/10 border border-primary/20 text-primary backdrop-blur-sm">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  Inteligencia artificial al servicio de tu seguridad
                </span>
              </motion.div>

              <motion.h1
                variants={fadeUp}
                custom={1}
                className="text-5xl sm:text-6xl lg:text-[4.25rem] xl:text-[4.75rem] font-semibold tracking-[-0.035em] leading-[1.06] text-text-main"
              >
                Tu seguridad digital comienza{' '}
                <span className="bg-gradient-to-r from-[#7E22CE] via-[#9333EA] to-[#C026D3] bg-clip-text text-transparent">
                  antes de hacer clic.
                </span>
              </motion.h1>

              <motion.div
                variants={fadeUp}
                custom={2}
                className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2"
              >
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl text-sm sm:text-base font-medium text-white bg-gradient-to-r from-[#5B21B6] to-[#9333EA] hover:opacity-95 shadow-lg shadow-purple-700/20 transition"
                >
                  Analizar contenido
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('amenazas')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl text-sm sm:text-base font-medium text-text-main bg-bg-card/80 backdrop-blur-md border border-border-card hover:border-primary/40 transition"
                >
                  Descubrir SafeLink
                </button>
              </motion.div>
            </motion.div>

            {/* Columna derecha: Escena 3D real con Three.js + React Three Fiber */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6"
            >
              <ErrorBoundary fallback={<HeroShieldFallback />}>
                <Suspense fallback={<HeroShieldFallback />}>
                  <HeroShield3D />
                </Suspense>
              </ErrorBoundary>
            </motion.div>
          </div>
        </section>

        {/* 7. SECCIÓN DE AMENAZAS DIGITALES EN COSTA RICA */}
        <section id="amenazas" className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-12">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={fadeUp}
              className="max-w-3xl space-y-3"
            >
              <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold">
                Contexto digital en Costa Rica
              </span>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-main">
                Las amenazas digitales están más cerca de lo que imaginas.
              </h2>
              <p className="text-sm sm:text-base text-text-muted">
                Conoce las modalidades de fraude más frecuentes a las que nos enfrentamos cotidianamente y cómo
                identificar sus señales antes de comprometer tus datos o tu dinero.
              </p>
            </motion.div>

            {/* 3 tarjetas protagonistas */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Tarjeta 1: Enlaces peligrosos */}
              <motion.article
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={fadeUp}
                custom={0}
                whileHover={{ y: -6 }}
                className="group rounded-3xl bg-bg-card/85 backdrop-blur-md border border-border-card hover:border-primary/50 p-6 flex flex-col justify-between gap-6 shadow-lg hover:shadow-purple-500/15 transition"
              >
                <div className="space-y-5">
                  {/* Visual 3D-styled navegador con enlace sospechoso */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#2E0E4F] to-[#160726] p-4 border border-purple-500/30 shadow-inner space-y-3 transform group-hover:scale-[1.02] transition">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                      <div className="ml-2 flex-1 rounded-md bg-white/10 px-2.5 py-1 text-[10px] font-mono text-rose-200 truncate">
                        http://paquete-correos-cr.top/pago
                      </div>
                    </div>
                    <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 p-3 flex items-center gap-2.5 text-rose-200">
                      <ShieldAlert className="w-5 h-5 shrink-0 text-rose-400" />
                      <div className="text-[11px] leading-tight">
                        <strong className="block text-white">Alerta de enlace sospechoso</strong>
                        Dominio no verificado imitando entidad local
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-lg font-bold text-text-main">Enlaces peligrosos</h3>
                    <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                      Direcciones acortadas o dominios clonados diseñados para robar credenciales bancarias o datos de
                      tarjetas con un solo clic.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => scrollToSection('demostracion')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:gap-2.5 transition-all self-start"
                >
                  Conocer más <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </motion.article>

              {/* Tarjeta 2: SINPE Móvil falsos */}
              <motion.article
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={fadeUp}
                custom={1}
                whileHover={{ y: -6 }}
                className="group rounded-3xl bg-bg-card/85 backdrop-blur-md border border-border-card hover:border-[#DB2777]/50 p-6 flex flex-col justify-between gap-6 shadow-lg hover:shadow-pink-500/15 transition"
              >
                <div className="space-y-5">
                  {/* Visual teléfono con comprobante bancario ficticio */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#3B0A3E] to-[#180724] p-4 border border-pink-500/30 shadow-inner flex items-center justify-center">
                    <div className="w-full max-w-[230px] rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 space-y-2.5 transform group-hover:scale-[1.02] transition">
                      <div className="flex items-center justify-between text-[10px] text-purple-200 font-mono">
                        <span>COMPROBANTE SINPE</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                          Revisar
                        </span>
                      </div>
                      <div className="text-center py-1">
                        <p className="text-lg font-semibold text-white tracking-tight">¢ 45.000,00</p>
                        <p className="text-[10px] text-pink-200/80">Tipografía alterada · Sin acreditación</p>
                      </div>
                      <div className="h-1 w-full rounded-full bg-gradient-to-r from-[#DB2777] to-amber-400" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-lg font-bold text-text-main">SINPE Móvil falsos</h3>
                    <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                      Capturas de pantalla editadas o falsos avisos de devolución que buscan presionar a comercios y
                      personas antes de verificar su saldo real.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => scrollToSection('demostracion')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:gap-2.5 transition-all self-start"
                >
                  Conocer más <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </motion.article>

              {/* Tarjeta 3: Mensajes sospechosos */}
              <motion.article
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={fadeUp}
                custom={2}
                whileHover={{ y: -6 }}
                className="group rounded-3xl bg-bg-card/85 backdrop-blur-md border border-border-card hover:border-primary/50 p-6 flex flex-col justify-between gap-6 shadow-lg hover:shadow-purple-500/15 transition"
              >
                <div className="space-y-5">
                  {/* Visual conversación flotante */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#231042] to-[#120724] p-4 border border-purple-500/30 shadow-inner space-y-2.5 transform group-hover:scale-[1.02] transition">
                    <div className="flex items-center justify-between text-[10px] text-purple-200/80 font-mono">
                      <span>Número desconocido</span>
                      <span className="text-rose-300 font-semibold">● Urgencia</span>
                    </div>
                    <div className="rounded-xl rounded-tl-none bg-white/10 border border-white/10 p-2.5 text-[11px] text-purple-50">
                      “Hola, te envié por error un <span className="bg-rose-500/35 px-1 rounded text-white">código SMS</span>,
                      pásamelo urgente.”
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-amber-300">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Posible robo de cuenta WhatsApp
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-lg font-bold text-text-main">Mensajes sospechosos</h3>
                    <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                      Textos por WhatsApp o SMS que apelan al miedo, falsos premios o códigos de verificación para
                      secuestrar tus cuentas.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => scrollToSection('demostracion')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:gap-2.5 transition-all self-start"
                >
                  Conocer más <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </motion.article>
            </div>

            {/* 2 tarjetas complementarias */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Tarjeta 4: Páginas web fraudulentas */}
              <motion.article
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={fadeUp}
                custom={0}
                whileHover={{ y: -4 }}
                className="rounded-3xl bg-bg-card/80 backdrop-blur-md border border-border-card hover:border-primary/40 p-6 flex flex-col sm:flex-row items-start gap-5 transition"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#4C1D75] to-[#9333EA] text-white flex items-center justify-center shrink-0 shadow-md">
                  <Globe className="w-7 h-7" />
                </div>
                <div className="space-y-2 flex-1">
                  <h3 className="text-base sm:text-lg font-bold text-text-main">Páginas web fraudulentas</h3>
                  <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                    Sitios que imitan portales bancarios, tiendas o trámites públicos para capturar contraseñas, pines o
                    datos de firma digital.
                  </p>
                  <button
                    type="button"
                    onClick={() => scrollToSection('academia')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-primary pt-1"
                  >
                    Conocer más <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.article>

              {/* Tarjeta 5: Suplantación de identidad */}
              <motion.article
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={fadeUp}
                custom={1}
                whileHover={{ y: -4 }}
                className="rounded-3xl bg-bg-card/80 backdrop-blur-md border border-border-card hover:border-[#DB2777]/40 p-6 flex flex-col sm:flex-row items-start gap-5 transition"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#9333EA] to-[#DB2777] text-white flex items-center justify-center shrink-0 shadow-md">
                  <UserX className="w-7 h-7" />
                </div>
                <div className="space-y-2 flex-1">
                  <h3 className="text-base sm:text-lg font-bold text-text-main">Suplantación de identidad</h3>
                  <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                    Perfiles falsos de funcionarios, familiares o soporte técnico que solicitan transferencias o
                    información privada sin verificación.
                  </p>
                  <button
                    type="button"
                    onClick={() => scrollToSection('academia')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-primary pt-1"
                  >
                    Conocer más <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.article>
            </div>
          </div>
        </section>

        {/* 8. SECCIÓN DE FUNCIONALIDADES — BENTO GRID */}
        <section id="funcionalidades" className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-12">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={fadeUp}
              className="max-w-3xl space-y-3"
            >
              <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold">
                Ecosistema de defensa digital
              </span>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-main">
                Herramientas reales diseñadas para cada canal de riesgo.
              </h2>
              <p className="text-sm sm:text-base text-text-muted">
                Desde enlaces y mensajes hasta comprobantes SINPE Móvil, llamadas sospechosas, extensión de navegador y
                documentación preventiva.
              </p>
            </motion.div>

            {/* Bento Grid asimétrico */}
            <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-5">
              {/* Analizador de enlaces (grande) */}
              <div className="md:col-span-6 lg:col-span-7 rounded-3xl bg-bg-card/85 border border-border-card p-6 flex flex-col justify-between gap-5 hover:border-primary/40 transition shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-primary">
                      <LinkIcon className="w-3.5 h-3.5" /> LinkGuard
                    </span>
                    <h3 className="text-lg font-bold text-text-main">Analizador de enlaces</h3>
                    <p className="text-xs sm:text-sm text-text-muted">
                      Inspecciona URLs sospechosas, acortadores y dominios clonados antes de abrirlos.
                    </p>
                  </div>
                </div>
                <div className="relative rounded-2xl bg-bg-main border border-border-card p-4 overflow-hidden">
                  <motion.div
                    animate={{ x: ['-100%', '220%'] }}
                    transition={{ repeat: Infinity, duration: 3.2, ease: 'linear' }}
                    className="absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-primary/20 to-transparent pointer-events-none"
                  />
                  <div className="flex items-center justify-between gap-3 font-mono text-xs">
                    <span className="text-text-main truncate">https://actualizacion-bancaria-cr.net/login</span>
                    <span className="px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-500 border border-rose-500/30 text-[10px] font-bold shrink-0">
                      Escaneando
                    </span>
                  </div>
                </div>
              </div>

              {/* Analizador de mensajes */}
              <div className="md:col-span-6 lg:col-span-5 rounded-3xl bg-bg-card/85 border border-border-card p-6 flex flex-col justify-between gap-5 hover:border-primary/40 transition shadow-sm">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-primary">
                    <MessageSquare className="w-3.5 h-3.5" /> ScamGuard
                  </span>
                  <h3 className="text-lg font-bold text-text-main">Analizador de mensajes</h3>
                  <p className="text-xs sm:text-sm text-text-muted">
                    Resalta señales de urgencia, falsa paquetería y solicitud de códigos en WhatsApp y SMS.
                  </p>
                </div>
                <div className="rounded-2xl bg-bg-main border border-border-card p-3.5 text-xs text-text-muted leading-relaxed">
                  “Su <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 font-semibold">paquete</span>{' '}
                  fue retenido. <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-500 font-semibold">Ingresa a este link</span>{' '}
                  en 24 horas.”
                </div>
              </div>

              {/* Comprobantes SINPE & Imágenes (VisionGuard) */}
              <div className="md:col-span-3 lg:col-span-4 rounded-3xl bg-bg-card/85 border border-border-card p-6 flex flex-col justify-between gap-4 hover:border-primary/40 transition shadow-sm">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#DB2777]">
                    <ImageIcon className="w-3.5 h-3.5" /> VisionGuard
                  </span>
                  <h3 className="text-base font-bold text-text-main">Imágenes y comprobantes SINPE</h3>
                  <p className="text-xs text-text-muted">
                    Escaneo visual de capturas y comprobantes para detectar alteraciones o señales de fraude.
                  </p>
                </div>
                <div className="relative rounded-2xl bg-bg-main border border-border-card p-3.5 overflow-hidden">
                  <motion.div
                    animate={{ y: [0, 56, 0] }}
                    transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
                    className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#DB2777] to-transparent"
                  />
                  <div className="space-y-1.5 text-[11px] font-mono text-text-muted">
                    <div className="flex justify-between">
                      <span>Ref. SINPE</span>
                      <span className="text-text-main">#9048-CR</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Integridad visual</span>
                      <span className="text-amber-500">Verificar en banco</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* CallGuard */}
              <div className="md:col-span-3 lg:col-span-4 rounded-3xl bg-bg-card/85 border border-border-card p-6 flex flex-col justify-between gap-4 hover:border-primary/40 transition shadow-sm">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-primary">
                    <PhoneIncoming className="w-3.5 h-3.5" /> CallGuard
                  </span>
                  <h3 className="text-base font-bold text-text-main">CallGuard</h3>
                  <p className="text-xs text-text-muted">
                    Identificación y guía preventiva ante llamadas sospechosas de suplantación o ingeniería social.
                  </p>
                </div>
                <div className="rounded-2xl bg-bg-main border border-border-card p-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center animate-pulse">
                      <PhoneIncoming className="w-4 h-4" />
                    </span>
                    <div className="text-[11px]">
                      <p className="font-bold text-text-main">Llamada entrante</p>
                      <p className="text-rose-500 font-mono text-[10px]">Advertencia de riesgo</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* SafeLink Shield (Extensión Chrome) */}
              <div className="md:col-span-6 lg:col-span-4 rounded-3xl bg-bg-card/85 border border-border-card p-6 flex flex-col justify-between gap-4 hover:border-primary/40 transition shadow-sm">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-500">
                    <ShieldCheck className="w-3.5 h-3.5" /> Extensión de navegador
                  </span>
                  <h3 className="text-base font-bold text-text-main">SafeLink Shield</h3>
                  <p className="text-xs text-text-muted">
                    Acompaña tu navegación web verificando sitios sospechosos con el escudo activo de SafeLink.
                  </p>
                </div>
                <div className="rounded-2xl bg-bg-main border border-border-card p-3.5 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-text-muted">Navegador protegido</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                    <Shield className="w-3 h-3" /> Escudo activo
                  </span>
                </div>
              </div>

              {/* SafeDoc AI */}
              <div className="md:col-span-3 lg:col-span-4 rounded-3xl bg-bg-card/85 border border-border-card p-6 space-y-3 hover:border-primary/40 transition shadow-sm">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-primary">
                  <FileText className="w-3.5 h-3.5" /> SafeDoc AI
                </span>
                <h3 className="text-base font-bold text-text-main">SafeDoc AI</h3>
                <p className="text-xs text-text-muted">
                  Generación progresiva de reportes y documentación preventiva estructurada a partir de tus análisis.
                </p>
                <div className="space-y-1.5 pt-1">
                  <div className="h-2 rounded-full bg-primary/25 w-4/5 animate-pulse" />
                  <div className="h-2 rounded-full bg-primary/15 w-3/5 animate-pulse" />
                </div>
              </div>

              {/* Análisis de audio + Agentes IA */}
              <div className="md:col-span-3 lg:col-span-4 rounded-3xl bg-bg-card/85 border border-border-card p-6 space-y-3 hover:border-primary/40 transition shadow-sm">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#DB2777]">
                  <AudioLines className="w-3.5 h-3.5" /> Multimodal & Agentes IA
                </span>
                <h3 className="text-base font-bold text-text-main">Análisis de audio y agentes IA</h3>
                <p className="text-xs text-text-muted">
                  Evaluación multimodal de notas de voz, adjuntos y colaboración entre los agentes especializados de
                  SafeLink.
                </p>
              </div>

              {/* Academia & Alertas comunitarias */}
              <div className="md:col-span-6 lg:col-span-4 rounded-3xl bg-bg-card/85 border border-border-card p-6 space-y-3 hover:border-primary/40 transition shadow-sm">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-primary">
                  <BellRing className="w-3.5 h-3.5" /> Comunidad y formación
                </span>
                <h3 className="text-base font-bold text-text-main">Academia y alertas comunitarias</h3>
                <p className="text-xs text-text-muted">
                  Módulos interactivos de ciberseguridad y centro de alertas verificadas para mantenerte un paso adelante.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 9. DEMOSTRACIÓN INTERACTIVA DE SAFELINK */}
        <section id="demostracion" className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-10">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={fadeUp}
              className="max-w-3xl space-y-3"
            >
              <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold">
                Simulador educativo
              </span>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-main">
                Descubre cómo SafeLink analiza las amenazas digitales.
              </h2>
              <p className="text-sm sm:text-base text-text-muted">
                Explora ejemplos educativos de enlaces, mensajes y comprobantes para conocer paso a paso cómo se
                evalúan las señales de riesgo.
              </p>
            </motion.div>

            <InteractiveDemo onTryRealAnalysis={onNavigateLogin} />
          </div>
        </section>

        {/* 10. SECCIÓN CÓMO FUNCIONA (con línea animada por scroll) */}
        <section id="como-funciona" ref={stepsRef} className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-14">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={fadeUp}
              className="text-center max-w-2xl mx-auto space-y-3"
            >
              <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold">
                Flujo simple y claro
              </span>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-main">
                Tu protección digital en tres simples pasos.
              </h2>
            </motion.div>

            <div className="relative">
              {/* Línea conectora animada en escritorio */}
              <div className="hidden lg:block absolute top-14 left-[16%] right-[16%] h-1 bg-border-card rounded-full overflow-hidden">
                <motion.div
                  style={{ scaleX: lineScale, transformOrigin: '0% 50%' }}
                  className="h-full w-full bg-gradient-to-r from-[#4C1D75] via-[#9333EA] to-[#DB2777]"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
                {[
                  {
                    step: '01',
                    title: 'Comparte el contenido sospechoso',
                    desc: 'Ingresa un enlace, texto de WhatsApp/SMS, correo o imagen de un comprobante sin exponerte a abrir sitios peligrosos.',
                    icon: Send,
                  },
                  {
                    step: '02',
                    title: 'SafeLink analiza las señales de riesgo',
                    desc: 'Nuestros agentes de inteligencia artificial y reglas contextualizadas para Costa Rica inspeccionan patrones de fraude.',
                    icon: ScanSearch,
                  },
                  {
                    step: '03',
                    title: 'Recibe recomendaciones de seguridad',
                    desc: 'Obtén una clasificación clara del riesgo, los indicadores encontrados y pasos prácticos para proteger tus cuentas.',
                    icon: ShieldCheck,
                  },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.step}
                      initial="hidden"
                      whileInView="visible"
                      viewport={{ once: true, amount: 0.3 }}
                      variants={fadeUp}
                      custom={idx}
                      className="rounded-3xl bg-bg-card/90 backdrop-blur-md border border-border-card p-7 text-center space-y-4 shadow-lg"
                    >
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#4C1D75] via-[#9333EA] to-[#DB2777] text-white flex items-center justify-center mx-auto shadow-lg shadow-purple-500/25">
                        <Icon className="w-7 h-7" />
                      </div>
                      <span className="inline-block text-[11px] font-mono font-bold text-primary">
                        PASO {item.step}
                      </span>
                      <h3 className="text-lg font-bold text-text-main">{item.title}</h3>
                      <p className="text-xs sm:text-sm text-text-muted leading-relaxed">{item.desc}</p>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 11. SECCIÓN DE INTELIGENCIA ARTIFICIAL (con núcleo 3D y agentes reales) */}
        <section className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.3 }}
                variants={fadeUp}
                className="lg:col-span-5 space-y-5"
              >
                <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold">
                  Arquitectura multi-agente
                </span>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-main">
                  Inteligencia artificial que trabaja para protegerte.
                </h2>
                <p className="text-sm sm:text-base text-text-muted leading-relaxed">
                  En lugar de depender de una sola verificación genérica, SafeLink coordina agentes especializados según
                  el tipo de amenaza: enlaces, correos, mensajes, imágenes, llamadas y contexto local costarricense.
                </p>
                <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                  Cada agente evalúa indicadores específicos y traduce hallazgos técnicos en recomendaciones claras que
                  cualquier persona puede aplicar al instante.
                </p>
              </motion.div>

              <div className="lg:col-span-7">
                <ErrorBoundary fallback={<AINeuralCoreFallback />}>
                  <Suspense fallback={<AINeuralCoreFallback />}>
                    <AINeuralCore3D />
                  </Suspense>
                </ErrorBoundary>
              </div>
            </div>

            {/* Tarjetas de los 9 agentes reales del proyecto */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {REAL_AGENTS.map((agent, idx) => (
                <motion.div
                  key={agent.name}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.2 }}
                  variants={fadeUp}
                  custom={idx % 3}
                  className="p-5 rounded-2xl bg-bg-card/85 border border-border-card hover:border-primary/40 transition space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-bold text-sm text-text-main">
                      <Headphones className="w-4 h-4 text-primary" />
                      {agent.name}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                      {agent.role}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted leading-relaxed">{agent.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 12. SECCIÓN DE ACADEMIA DE CIBERSEGURIDAD */}
        <section id="academia" className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-12">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={fadeUp}
              className="flex flex-col md:flex-row md:items-end justify-between gap-6"
            >
              <div className="max-w-2xl space-y-3">
                <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold">
                  Educación preventiva
                </span>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-main">
                  Aprende hoy. Protégete siempre.
                </h2>
                <p className="text-sm sm:text-base text-text-muted">
                  La mejor defensa contra el fraude digital es el conocimiento. Explora guías prácticas y cápsulas
                  audiovisuales diseñadas para la realidad de Costa Rica.
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateLogin}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-bg-card border border-border-card hover:border-primary/50 text-xs sm:text-sm font-bold text-text-main transition self-start md:self-auto"
              >
                <GraduationCap className="w-4 h-4 text-primary" />
                Ir a la Academia SafeLink
              </button>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Video educativo destacado */}
              <div className="lg:col-span-6 rounded-3xl bg-bg-card border border-border-card overflow-hidden shadow-xl">
                <div className="relative aspect-video bg-[#140724]">
                  {videoPlaying ? (
                    <video
                      id="landing-video-player"
                      src="/videos/estafas-digitales.mp4?v=2"
                      controls
                      autoPlay
                      className="w-full h-full object-contain bg-transparent"
                    >
                      Tu navegador no soporta la reproducción de video HTML5.
                    </video>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setVideoPlaying(true)}
                      aria-label="Reproducir video: Las cinco estafas digitales que debes conocer en Costa Rica"
                      className="group relative w-full h-full flex items-center justify-center overflow-hidden"
                    >
                      <img
                        src="/banner-safelink-cr.jpg"
                        alt="Miniatura del video educativo sobre estafas digitales en Costa Rica"
                        className="w-full h-full object-cover opacity-55 group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#140724] via-[#140724]/30 to-transparent" />
                      <div className="relative z-10 w-16 h-16 rounded-full bg-gradient-to-r from-[#9333EA] to-[#DB2777] text-white flex items-center justify-center shadow-2xl shadow-purple-500/40 group-hover:scale-110 transition">
                        <Play className="w-7 h-7 ml-0.5 fill-current" />
                      </div>
                    </button>
                  )}
                </div>
                <div className="p-6 space-y-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-primary font-semibold">
                    Cápsula educativa destacada
                  </span>
                  <h3 className="text-lg font-bold text-text-main">
                    Las cinco estafas digitales que debes conocer en Costa Rica
                  </h3>
                  <p className="text-xs sm:text-sm text-text-muted">
                    Un recorrido claro por las tácticas más frecuentes de engaño y cómo reaccionar a tiempo.
                  </p>
                </div>
              </div>

              {/* 5 tarjetas temáticas de la academia */}
              <div className="lg:col-span-6 space-y-3.5">
                {ACADEMY_TOPICS.map((topic, idx) => {
                  const Icon = topic.icon;
                  return (
                    <motion.div
                      key={topic.title}
                      initial="hidden"
                      whileInView="visible"
                      viewport={{ once: true, amount: 0.2 }}
                      variants={fadeUp}
                      custom={idx * 0.6}
                      className="p-4 sm:p-5 rounded-2xl bg-bg-card/85 border border-border-card hover:border-primary/40 flex items-start gap-4 transition"
                    >
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-text-main">{topic.title}</h3>
                        <p className="text-xs text-text-muted leading-relaxed">{topic.desc}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 13. SECCIÓN DE IMPACTO Y CONFIANZA (Sobre nosotros + Mapa estilizado de Costa Rica) */}
        <section id="sobre-nosotros" className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.3 }}
                variants={fadeUp}
                className="lg:col-span-7 space-y-4"
              >
                <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold">
                  Propósito social
                </span>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-main">
                  Construyendo una Costa Rica digitalmente más segura.
                </h2>
                <p className="text-sm sm:text-base text-text-muted leading-relaxed">
                  SafeLink nace con la convicción de acercar la ciberseguridad a todas las personas sin tecnicismos
                  innecesarios, promoviendo el uso responsable de la inteligencia artificial y la protección de datos.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3">
                  {AUDIENCE_GROUPS.map((group) => {
                    const Icon = group.icon;
                    return (
                      <div
                        key={group.title}
                        className="p-4 rounded-2xl bg-bg-card/85 border border-border-card flex items-start gap-3"
                      >
                        <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-xs sm:text-sm font-bold text-text-main">{group.title}</h3>
                          <p className="text-[11px] sm:text-xs text-text-muted mt-0.5 leading-snug">{group.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>

              {/* Mapa real interactivo de Costa Rica marcando San José */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl bg-gradient-to-br from-[#2E0E4F] via-[#4C1D75] to-[#1A082E] border border-purple-500/30 p-5 sm:p-6 text-white shadow-2xl relative overflow-hidden space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-purple-200/85">
                      Cobertura preventiva nacional
                    </p>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-pink-500/20 border border-pink-400/35 text-pink-100">
                      <span className="w-2 h-2 rounded-full bg-pink-400 animate-pulse" />
                      San José, CR
                    </span>
                  </div>

                  <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-[#120624] h-[300px] sm:h-[340px]">
                    <iframe
                      title="Mapa real de Costa Rica marcando San José"
                      src="https://www.openstreetmap.org/export/embed.html?bbox=-85.95%2C8.03%2C-82.55%2C11.22&layer=mapnik&marker=9.9281%2C-84.0907"
                      className="w-full h-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </div>

                  <p className="text-xs text-purple-100/85 leading-relaxed">
                    Herramientas accesibles desde San José y todas las provincias para fortalecer la cultura de prevención digital.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 14. PREGUNTAS FRECUENTES */}
        <section id="faq" className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto space-y-10">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={fadeUp}
              className="text-center space-y-3"
            >
              <span className="text-xs font-mono uppercase tracking-widest text-primary font-semibold">
                Transparencia y claridad
              </span>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-main">
                Preguntas frecuentes
              </h2>
            </motion.div>

            <div className="space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl bg-bg-card/85 border border-border-card overflow-hidden transition"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left"
                    >
                      <span className="text-sm sm:text-base font-semibold text-text-main">{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-primary shrink-0 transition-transform duration-300 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 sm:px-6 pb-5 text-xs sm:text-sm text-text-muted leading-relaxed border-t border-border-card/60 pt-3">
                            {item.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 15. LLAMADA A LA ACCIÓN FINAL */}
        <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={fadeUp}
            className="max-w-6xl mx-auto relative rounded-[2rem] bg-gradient-to-br from-[#2E0E4F] via-[#4C1D75] to-[#9333EA] p-8 sm:p-14 text-white overflow-hidden shadow-2xl border border-purple-400/25"
          >
            <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#DB2777]/30 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-purple-400/25 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
              <div className="space-y-4 text-center lg:text-left max-w-2xl">
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight">
                  Antes de hacer clic, verifica.
                </h2>
                <p className="text-sm sm:text-base text-purple-100/90 leading-relaxed">
                  Protege tu información, identifica posibles amenazas y toma el control de tu seguridad digital con
                  SafeLink.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                  <button
                    type="button"
                    onClick={onNavigateRegister}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-[#4C1D75] font-bold text-sm hover:bg-purple-50 shadow-xl transition"
                  >
                    Comenzar ahora
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('academia')}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 border border-white/25 text-white font-semibold text-sm hover:bg-white/20 transition"
                  >
                    Explorar la academia
                  </button>
                </div>
              </div>

              {/* Escudo flotante tridimensional estilizado */}
              <motion.div
                animate={{ y: [-6, 6, -6] }}
                transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }}
                className="shrink-0"
              >
                <img
                  src="/logo-transparent.png"
                  alt="SafeLink AI"
                  className="h-28 sm:h-36 w-auto object-contain drop-shadow-[0_12px_32px_rgba(0,0,0,0.35)]"
                />
              </motion.div>
            </div>
          </motion.div>
        </section>
      </main>

      {/* 16. FOOTER PROFESIONAL */}
      <footer className="relative z-10 border-t border-border-card bg-bg-card/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <img
              src="/logo-transparent.png"
              alt="SafeLink AI"
              className="h-12 w-auto object-contain"
            />
            <p className="text-xs sm:text-sm font-normal text-text-muted max-w-sm leading-relaxed">
              Prevención de fraudes digitales y educación en ciberseguridad para Costa Rica.
            </p>
            <p className="text-xs font-medium text-primary pt-1">
              SafeLink — Detecta. Analiza. Protégete.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-main">Navegación</h3>
            <ul className="space-y-2 text-xs text-text-muted">
              {NAV_LINKS.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(link.id)}
                    className="hover:text-primary transition"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-main">Acceso</h3>
            <ul className="space-y-2 text-xs text-text-muted">
              <li>
                <button type="button" onClick={onNavigateLogin} className="hover:text-primary transition">
                  Iniciar sesión
                </button>
              </li>
              <li>
                <button type="button" onClick={onNavigateRegister} className="hover:text-primary transition">
                  Crear cuenta
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollToSection('demostracion')} className="hover:text-primary transition">
                  Demostración
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-main">Legal</h3>
            <ul className="space-y-2 text-xs text-text-muted">
              <li>
                <button type="button" onClick={onNavigatePrivacy} className="hover:text-primary transition">
                  Política de privacidad
                </button>
              </li>
              <li>
                <button type="button" onClick={onNavigateTerms} className="hover:text-primary transition">
                  Términos y condiciones
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border-card/70 py-4 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-text-muted">
            <span>© {new Date().getFullYear()} SafeLink AI · Prevención de Fraudes Digitales en Costa Rica.</span>
            <span>Ley N.° 8968 · Protección de Datos Personales</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
