# SafeLink AI — Single-Node Full-Stack Dockerfile para Railway (Frontend Vite + Backend Express)

# Etapa 1: Compilar Frontend React + Vite
FROM node:20-slim AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install --legacy-peer-deps
COPY frontend/ ./
RUN npm run build

# Etapa 2: Runtime Producción (Backend Express sirviendo API + Frontend dist)
FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

# Instalar dependencias de producción del backend
COPY backend/package*.json ./backend/
RUN npm --prefix backend install --omit=dev

# Copiar código del backend y build del frontend + assets para diplomas PDF
COPY backend/ ./backend/
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist
COPY --from=frontend-builder /app/frontend/public ./frontend/public

# Crear carpeta de uploads de videos
RUN mkdir -p /app/backend/uploads/videos

EXPOSE 5000
CMD ["node", "backend/src/server.js"]
