# Checklist de Seguridad AppSec y Despliegue en Producción — Vercel

Estándar de endurecimiento (_hardening_), auditoría estática y verificación operativa previo al despliegue en Vercel.

---

## 1. Identidad, Criptografía y Control de Acceso

- [ ] **Autenticación Fail-Closed (`lib/auth/admin.ts`):**
  - Bloqueo por defecto ante ausencia o debilidad de secretos en servidor.
  - Eliminar cualquier bypass implícito por cabecera `Host` (`localhost` / `127.0.0.1`); restringir exclusivamente a desarrollo explícito (`ALLOW_LOCAL_DEV_AUTH_BYPASS=true` con `NODE_ENV !== 'production'`).
  - Exigir entropía mínima de **32 caracteres** en `ADMIN_ACCESS_TOKEN`.
- [ ] **Criptografía y Gestión de Tokens RFC 8725 (`lib/security/tokens.ts`):**
  - Separación criptográfica de claves HMAC por dominio (`chat:v1` vs `admin:v1`) para evitar reuso transversal de tokens.
  - Verificación estricta de cabecera (`alg: 'HS256'`) y claims temporales (`iat`, `exp`, `sub`, `scopes`).
  - Comparación de secretos y firmas en tiempo constante (`crypto.timingSafeEqual`) para mitigar _Timing Attacks_.
- [ ] **Login Administrativo (`app/api/admin/auth/route.ts`):**
  - Rate limiting por IP contra fuerza bruta (`8 intentos/min`).
  - Validación de payload con esquema Zod `.strict()` y parseo JSON aislado (`400 Bad Request`).
  - Respuestas `503` opacas sin revelar nombres de variables de entorno internas.
  - Cookie de sesión `HttpOnly`, `Secure` en producción, `SameSite: 'strict'` y TTL sincronizado con el JWT (`8 horas`).
  - Telemetría de seguridad (`recordTelemetry`) en intentos fallidos (`401`) y bloqueos (`429`) sin registrar jamás credenciales enviadas.

---

## 2. Frontera Pública, Validación e Inyección de Datos

- [ ] **Chat Público y Guardrails LLM (`app/api/chat/route.ts`):**
  - Rate limiting por IP (`25 mensajes/min`) y _kill-switch_ operativo (`chat_enabled`).
  - Identidad de sesión derivada exclusivamente de cookie `HttpOnly` firmada (`scope: chat:write`), ignorando cualquier `sessionId` enviado en el cuerpo.
  - Sincronización exacta del TTL entre el token JWT firmado y el `maxAge` de la cookie (`24 horas`).
  - _Pre-Guard_ determinista (`evaluatePromptSecurity`) previo a la consulta vectorial (Qdrant) o llamada al modelo.
  - Parseo JSON aislado (`400 Bad Request` ante cuerpos malformados).
- [ ] **CRM y Captación de Prospectos (`app/api/leads/route.ts`):**
  - Rate limiting público en `POST` (`5 solicitudes/min` por IP).
  - Esquemas Zod `.strict()` en `POST` (`LeadPayloadSchema`) y `PATCH` (`LeadUpdateSchema`) para impedir _Mass Assignment_ y _NoSQL Injection_ mediante operadores MongoDB (`$ne`, `$gt`, etc.).
  - Autorización administrativa obligatoria en `GET`, `PATCH` y `DELETE`.
- [ ] **Calendario y Reservas (`app/api/appointments/route.ts` y `app/api/availability/route.ts`):**
  - Rate limiting en consultas públicas de disponibilidad (`60 consultas/min` por IP).
  - Aislamiento de datos internos: `?includeBlocked=true` restringido a administradores para evitar exponer motivos internos (`reason`) de días bloqueados.
  - Validación estricta de fechas (`YYYY-MM-DD`), franjas horarias (`HH:MM`) y payloads de actualización con Zod `.strict()`.
  - Scopes granulares (`appointments:write`) en operaciones de escritura y bloqueo.
- [ ] **Prospección y Consumo de APIs Externas (`app/api/admin/prospecting/search/route.ts`):**
  - Esquema Zod `.strict()` y rate limiting (`15 búsquedas/min`).
  - Anclaje geográfico determinista para mitigar _Prompt Injection_ en búsquedas.
  - Lista fija interna de servidores externos (prevención de SSRF) y manejo genérico de errores `502` sin filtrar trazas de proveedores.
- [ ] **Rutas Internas de Administración (`/api/admin/*`):**
  - Validación Zod `.strict()` y parseo aislado en `availability-rules`, `prospecting/pins`, `rag` y `settings`.
- [ ] **Prevención de XSS en Renderizado (`app/servicios/[slug]/page.tsx` y `components/JsonLd.tsx`):**
  - Escape explícito `.replace(/</g, '\\u003c')` en toda serialización `JSON.stringify` dentro de etiquetas `<script type="application/ld+json">`.

---

## 3. Cabeceras HTTP, Configuración de Build y Gobernanza CI/CD

- [ ] **Endurecimiento de Next.js (`next.config.mjs`):**
  - `productionBrowserSourceMaps: false` y `poweredByHeader: false`.
  - `compiler.removeConsole` configurado para limpiar `console.log` en producción preservando `console.error` y `console.warn` para observabilidad en Vercel Runtime Logs.
  - `Content-Security-Policy` (CSP) retirando `'unsafe-eval'` en producción (`NODE_ENV === 'production'`).
  - Cabeceras defensivas activas: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `base-uri 'self'` y `form-action 'self'`.
  - `Strict-Transport-Security` (HSTS) activo en producción (`max-age=63072000; includeSubDomains; preload`).
- [ ] **Tubería de Auditoría Automatizada:**
  - `npm audit --omit=dev` -> **0 vulnerabilidades**.
  - `npm run audit:code` (`scripts/security-audit.mjs`) -> **0 hallazgos**.
  - `npm run typecheck`, `npm run lint` y `npm test` -> **en verde**.

---

## 4. Checklist Pre-Despliegue en Vercel (Operaciones Serverless)

Antes de promover una nueva versión a producción en Vercel, verificar:

- [ ] **Secretos independientes y de alta entropía ($\ge 32$ caracteres) en Project Settings -> Environment Variables:**
  - `ADMIN_ACCESS_TOKEN` (generado con `openssl rand -hex 32`)
  - `ADMIN_JWT_SECRET` (clave independiente de `ADMIN_ACCESS_TOKEN`)
  - `CHAT_SESSION_SECRET` (clave independiente de los secretos administrativos)
  - Configurar secretos separados para los entornos **Production** y **Preview**.
- [ ] **Persistencia Serverless Obligatoria:**
  - Confirmar `MONGODB_URI` configurada en Vercel (las funciones _serverless_ son efímeras y el respaldo en memoria local no persiste entre invocaciones frías).
  - Si el tráfico crece, respaldar el rate limiting en memoria con un almacén distribuido (Upstash Redis / Vercel KV).
- [ ] **Timeouts de Ejecución en Funciones Largas (`maxDuration`):**
  - Verificar que las rutas con llamadas a LLM, Qdrant o APIs externas (`app/api/chat/route.ts` y `app/api/admin/prospecting/search/route.ts`) declaran `export const maxDuration = 30;` (o el máximo permitido por el plan de Vercel) para evitar cortes `504 Gateway Timeout`.
- [ ] **Variables de desarrollo ausentes e higiene de Git:**
  - Confirmar que `ALLOW_LOCAL_DEV_AUTH_BYPASS` **no** existe en ningún entorno de Vercel.
  - Verificar con `git status --ignored` que `.env.local` y cualquier `.env*` están ignorados por `.gitignore`.
