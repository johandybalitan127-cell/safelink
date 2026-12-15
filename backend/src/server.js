const fs = require('fs');
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
require('dotenv').config();

const swaggerSpec = require('./config/swagger');

const { generalLimiter } = require('./middlewares/rateLimiter');
const errorHandler = require('./middlewares/errorHandler');
const logger = require('./utils/logger');
const { checkDbConnection } = require('./config/db');
const { testSequelizeConnection } = require('./config/sequelize');
const { isDemoModeEnabled } = require('./services/demoStore');

// Rutas
const authRoutes = require('./routes/auth.routes');
const analysisRoutes = require('./routes/analysis.routes');
const agentsRoutes = require('./routes/agents.routes');
const reportsRoutes = require('./routes/reports.routes');
const academyRoutes = require('./routes/academy.routes');
const governanceRoutes = require('./routes/governance.routes');
const webhooksRoutes = require('./routes/webhooks.routes');
const externalRoutes = require('./routes/external.routes');
const workflowRoutes = require('./routes/workflowRoutes');
const integrationsRoutes = require('./routes/integrations.routes');
const adminAcademyRoutes = require('./routes/adminAcademy.routes');
const adminConfigRoutes = require('./routes/adminConfig.routes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares globales de seguridad
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
if (process.env.RAILWAY_PUBLIC_DOMAIN) {
  allowedOrigins.push(`https://${process.env.RAILWAY_PUBLIC_DOMAIN}`);
}

app.use(helmet({ contentSecurityPolicy: false }));

// Servir archivos estáticos del Frontend antes de CORS/rate-limit para evitar 500 en <script crossorigin>
const frontendDistDir = path.join(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDistDir)) {
  app.use(express.static(frontendDistDir));
}

app.use(cors({
  origin(origin, callback) {
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      origin.startsWith('chrome-extension://') ||
      /^https:\/\/[a-z0-9-]+\.up\.railway\.app$/i.test(origin)
    ) {
      return callback(null, true);
    }
    return callback(new Error('Origen no permitido por política CORS.'));
  },
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(generalLimiter);

// Endpoint de verificación de salud
app.get('/health', async (req, res) => {
  const dbConnected = await checkDbConnection();
  const ormConnected = await testSequelizeConnection();
  const mysqlReady = dbConnected && ormConnected;
  const demoModeEnabled = isDemoModeEnabled();
  const status = mysqlReady ? 'ONLINE' : (demoModeEnabled ? 'DEMO' : 'DEGRADED');
  res.status(mysqlReady || demoModeEnabled ? 200 : 503).json({
    status,
    app: 'SafeLink AI Backend',
    motto: 'Antes de confiar, verifica',
    country: 'Costa Rica',
    timestamp: new Date().toISOString(),
    databaseStatus: mysqlReady ? 'CONECTADO_MYSQL' : 'DESCONECTADO',
    ormStatus: ormConnected ? 'SEQUELIZE_ACTIVO' : 'SEQUELIZE_OFFLINE',
    persistenceMode: mysqlReady ? 'MYSQL' : (demoModeEnabled ? 'MODO_DEMO_EN_MEMORIA' : 'MYSQL_REQUERIDO'),
    demoModeEnabled,
    message: mysqlReady
      ? 'Persistencia MySQL disponible.'
      : (demoModeEnabled
          ? 'Modo demo explícito; los cambios en memoria no son persistentes.'
          : 'MySQL no disponible; las operaciones de datos están deshabilitadas.')
  });
});

// Documentación interactiva OpenAPI / Swagger
app.get('/api-docs.json', (req, res) => {
  res.json(swaggerSpec);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'SafeLink AI · Documentación API (Swagger)',
  customCss: `
    .swagger-ui .topbar { background-color: #111111; border-bottom: 2px solid #A855F7; }
    .swagger-ui .topbar .download-url-wrapper { display: none; }
    .swagger-ui .info .title { color: #9333EA; }
  `
}));

// Registro de endpoints de API
app.use('/api/auth', authRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/agents', agentsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/academy', academyRoutes);
app.use('/api/governance', governanceRoutes);
app.use('/api/webhooks', webhooksRoutes);
app.use('/api/external', externalRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/integrations', integrationsRoutes);
app.use('/api/admin/academy', adminAcademyRoutes);
app.use('/api/admin-config', adminConfigRoutes);
app.use('/uploads/videos', express.static(path.join(__dirname, '../uploads/videos')));

// SPA fallback del Frontend React (Vite) en Railway / producción
if (fs.existsSync(frontendDistDir)) {
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/api') ||
      req.path.startsWith('/uploads') ||
      req.path.startsWith('/health')
    ) {
      return next();
    }
    return res.sendFile(path.join(frontendDistDir, 'index.html'));
  });
}

// Manejador centralizado de errores
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, '0.0.0.0', () => {
    logger.info(`SafeLink AI Backend ejecutándose en el puerto ${PORT}`);
    logger.info(`Identidad: Prevención de fraudes digitales para Costa Rica`);
  });
}

module.exports = app;
