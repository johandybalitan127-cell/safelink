# SafeLink AI — Documentación de Integraciones Externas (24 APIs)

SafeLink AI implementa una arquitectura modular y configurable de 24 proveedores externos de ciberseguridad, inteligencia artificial, OCR, telefonía, audio, seguridad anti-bot y notificaciones, organizados por categorías y fases de despliegue.

> **Principios de honestidad y privacidad (Ley N.° 8968):**
> - Ninguna API se marca como **Conectada** únicamente por existir su variable de entorno; requiere verificación real.
> - Las API keys se almacenan exclusivamente en el backend (`.env`) y nunca se exponen en el frontend ni en GitHub.
> - El Motor Central selecciona únicamente los proveedores relevantes según el tipo de contenido (nunca ejecuta las 24 APIs en una sola consulta).
> - Ninguna API externa puede confirmar por sí sola la autenticidad de una transferencia SINPE Móvil; se recomienda siempre comprobar los movimientos en la app bancaria oficial.

---

## Tabla de APIs Implementadas por Fase

| # | API | Categoría | Fase | Endpoint Principal | Variable(s) de Entorno | Plan / Cuota Referencial | Estado de Implementación |
|---|---|---|---|---|---|---|---|
| 1 | **VirusTotal** | URL Analysis | FASE 1 | `https://www.virustotal.com/api/v3/` | `VIRUSTOTAL_API_KEY` | Free: 4 req/min, 500/día (no comercial) | Implementada (`urlAnalysisProviders.js` + `virusTotalService.js`) |
| 2 | **Google Safe Browsing** | URL Analysis | FASE 1 | `https://safebrowsing.googleapis.com/v4/threatMatches:find` | `GOOGLE_SAFE_BROWSING_API_KEY` | Gratuito (uso no comercial); Web Risk para comercial | Implementada (`urlAnalysisProviders.js`) |
| 3 | **URLhaus** | URL Analysis | FASE 1 | `https://urlhaus-api.abuse.ch/v1/url/` | `URLHAUS_AUTH_KEY` | Gratuito con Auth-Key gratuita de abuse.ch | Implementada (`urlAnalysisProviders.js` + `urlhausService.js`) |
| 4 | **RDAP (IANA)** | URL Analysis | FASE 1 | `https://data.iana.org/rdap/dns.json` | Ninguna (público) | Gratuito (bootstrap oficial IANA) | Implementada (`urlAnalysisProviders.js`) |
| 5 | **Gemini API** | Image Analysis | FASE 1 | `https://generativelanguage.googleapis.com/v1beta/` | `GEMINI_API_KEY` | Nivel gratuito en Google AI Studio / pago por tokens | Implementada (`ocrAndVisionProviders.js`) |
| 6 | **Google Cloud Vision** | OCR | FASE 1 | `https://vision.googleapis.com/v1/images:annotate` | `GOOGLE_APPLICATION_CREDENTIALS` | 1,000 unidades/mes Free; luego pago por uso | Implementada (`ocrAndVisionProviders.js`) |
| 7 | **Cloudflare Turnstile** | Security | FASE 1 | `https://challenges.cloudflare.com/turnstile/v0/siteverify` | `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Gratuito (plan Free) | Implementada (`audioAndSecurityProviders.js`) |
| 8 | **PhishTank** | URL Analysis | FASE 2 | `https://checkurl.phishtank.com/checkurl/` | `PHISHTANK_API_KEY` | Gratuito (registro frecuentemente restringido) | Implementada, deshabilitada por defecto |
| 9 | **urlscan.io** | URL Analysis | FASE 2 | `https://urlscan.io/api/v1/search/` | `URLSCAN_API_KEY` | Free (prioriza búsquedas existentes, bloquea URLs con tokens) | Implementada (`urlAnalysisProviders.js`) |
| 10 | **AbuseIPDB** | Threat Intelligence | FASE 2 | `https://api.abuseipdb.com/api/v2/check` | `ABUSEIPDB_API_KEY` | Free: 1,000 consultas/día | Implementada (`threatIntelProviders.js`) |
| 11 | **OCR.space** | OCR | FASE 2 | `https://api.ocr.space/parse/image` | `OCR_SPACE_API_KEY` | Free: 25,000 req/mes (máx. 1 MB) | Implementada (`ocrAndVisionProviders.js`) |
| 12 | **Twilio Lookup** | Phone Analysis | FASE 2 | `https://lookups.twilio.com/v2/PhoneNumbers/` | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | Formato básico gratis; Line Type de pago | Implementada, deshabilitada por defecto |
| 13 | **AlienVault OTX** | Threat Intelligence | FASE 2 | `https://otx.alienvault.com/api/v1/` | `OTX_API_KEY` | Gratuito con cuenta OTX | Implementada (`threatIntelProviders.js`) |
| 14 | **Deepgram** | Audio Analysis | FASE 2 | `https://api.deepgram.com/v1/listen` | `DEEPGRAM_API_KEY` | Crédito gratuito inicial; pago por minuto | Implementada, deshabilitada por defecto |
| 15 | **OpenAI** | Message Analysis | FASE 3 | `https://api.openai.com/v1/chat/completions` | `OPENAI_API_KEY` | Pago por tokens | Implementada, deshabilitada por defecto |
| 16 | **Claude API** | Message Analysis | FASE 3 | `https://api.anthropic.com/v1/messages` | `ANTHROPIC_API_KEY` | Pago por tokens | Implementada (`messageAndPhoneProviders.js`) |
| 17 | **Azure AI Document Intelligence** | OCR | FASE 3 | `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT` | `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT`, `AZURE_DOCUMENT_INTELLIGENCE_KEY` | F0: 500 pág/mes; S0 de pago (opcional) | Implementada, deshabilitada por defecto |
| 18 | **AssemblyAI** | Audio Analysis | FASE 3 | `https://api.assemblyai.com/v2/` | `ASSEMBLYAI_API_KEY` | Crédito inicial; pago por hora (opcional) | Implementada, deshabilitada por defecto |
| 19 | **Numverify** | Phone Analysis | FASE 3 | `https://apilayer.net/api/validate` | `NUMVERIFY_API_KEY` | Free: 100 req/mes (HTTPS según plan) | Implementada, deshabilitada por defecto |
| 20 | **Have I Been Pwned** | Threat Intelligence | FASE 3 | `https://haveibeenpwned.com/api/v3/` | `HIBP_API_KEY` | Suscripción de pago requerida para API v3 | Implementada, deshabilitada por defecto |
| 21 | **IPinfo** | Threat Intelligence | FASE 3 | `https://ipinfo.io/` | `IPINFO_TOKEN` | Free: 50,000 req/mes | Implementada, deshabilitada por defecto |
| 22 | **Google reCAPTCHA** | Security | FASE 3 | `https://www.google.com/recaptcha/api/siteverify` | `RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY` | Alternativa opcional a Turnstile | Implementada, deshabilitada por defecto |
| 23 | **Resend** | Notifications | FASE 3 | `https://api.resend.com/emails` | `RESEND_API_KEY` | Free: 3,000 correos/mes (requiere dominio verificado) | Implementada, deshabilitada por defecto |
| 24 | **WhatsApp Cloud API** | Notifications | FASE 3 | `https://graph.facebook.com/v20.0/` | `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID` | Pago por conversación (Meta, solo plantillas aprobadas) | Implementada, deshabilitada por defecto |

---

## Endpoints Administrativos y Motor de Riesgos

- `GET /api/integrations` (`ROLE_ADMIN`, `ROLE_SECURITY_ANALYST`, `ROLE_AUDITOR`): Lista el catálogo completo, categorías, estados reales, latencias, consultas y errores (sin API keys).
- `POST /api/integrations/:id/test` (`ROLE_ADMIN`): Ejecuta una prueba real de conexión contra el proveedor y actualiza su estado.
- `PATCH /api/integrations/:id/toggle` (`ROLE_ADMIN`): Activa o desactiva un proveedor en tiempo de ejecución.
- `POST /api/integrations/evaluate` (Autenticado): Ejecuta el Motor Central de Evaluación de Riesgos seleccionando solo las APIs necesarias para `URL`, `MESSAGE`, `RECEIPT`, `PHONE` o `EMAIL`.

---

## Cómo Obtener Credenciales (Guía Rápida)

1. **VirusTotal**: https://www.virustotal.com/gui/join-us → Perfil → API Key.
2. **Google Safe Browsing / Cloud Vision**: https://console.cloud.google.com/ → Habilitar API → Credenciales.
3. **URLhaus**: https://auth.abuse.ch/ → Crear cuenta gratuita → Generar `Auth-Key`.
4. **Gemini API**: https://aistudio.google.com/app/apikey.
5. **Cloudflare Turnstile**: https://dash.cloudflare.com/ → Turnstile → Add Site.
6. **AbuseIPDB / urlscan.io / AlienVault OTX / OCR.space**: Registro gratuito en el portal oficial de cada proveedor y copiar la clave en `backend/.env`.
