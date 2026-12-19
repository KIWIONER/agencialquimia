# Protocolo de Auditoría Profunda de Seguridad (`SECURITY_AUDIT.md`)

**Última verificación:** 2026-12-19 (rama `feat/llm-security-hardening`, commit `5ba0d0e`)  
**Verificación automatizada:** `npm run audit:code` (0 hallazgos) · `npm run audit:deps` (0 vulnerabilidades) · `npx tsc --noEmit` (0 errores) · `npm run lint` (0 errores/warnings) · `npm test` (**7/7 archivos, 37/37 tests**).

> Cada punto marcado `[x]` cuenta con evidencia verificada en el código fuente. Los puntos `[ ]` corresponden a controles externos/operativos pendientes o no aplicables al alcance actual.

---

## Bloque 1: Autenticación, Sesión y Control de Acceso (Zero Trust)

- [x] **1.1. Denegación por defecto:** Todas las rutas `/api/admin/*`, `/api/appointments` y `GET/PATCH/DELETE /api/leads` exigen `isAdminAuthorized(req)` (`lib/auth/admin.ts:34-64`). Las rutas públicas (`/api/chat`, `/api/availability`, `POST /api/leads`, `/api/webhooks/whatsapp`) están declaradas explícitamente.
- [x] **1.2. Prevención de IDOR Horizontal:** En `POST /api/chat`, `effectiveSessionId` y `serverHistory` salen exclusivamente de la cookie `HttpOnly` firmada (`app/api/chat/route.ts:116-134`); se ignoran `req.body.sessionId` y `req.body.history`.
- [x] **1.3. Prevención de Escalación Vertical:** Roles y `scopes` (`admin:all`, `clients:write`, `rag:admin`, `settings:write`, `appointments:write`, `chat:write`) verificados en servidor mediante `verifyScopedToken()` (`lib/security/tokens.ts`).
- [x] **1.4. Seguridad de Cookies y Tokens:**
  - Cookies `HttpOnly`, `Secure` en producción y `SameSite=Strict` en admin (`app/api/admin/auth/route.ts`) / `SameSite=Lax` justificado en chat público (`app/api/chat/route.ts`).
  - JWT HMAC-SHA256 con separación criptográfica de claves por dominio (`agencialquimia:chat:v1` vs `agencialquimia:admin:v1`), expiración corta (`8h` admin, `24h` chat) y comparación `crypto.timingSafeEqual`.
- [x] **1.5. Revocación / Expiración efectiva:** Sin bypass por cabecera `Host`; tokens verifican `exp`, `iat` e `iss: 'agencialquimia'`. *(Para invalidación instantánea en cambios de clave, rotar `ADMIN_JWT_SECRET` / `ADMIN_ACCESS_TOKEN` en Vercel.)*

---

## Bloque 2: Validación de Fronteras y Lógica de Negocio

- [x] **2.1. Esquemas estrictos en todas las entradas:** Validación Zod `.strict()` en `lib/security/schemas.ts` y `app/api/admin/rag/route.ts:96-105`, con parseo JSON aislado (`400 Bad Request`).
- [x] **2.2. Protección contra Mass Assignment:** `.strict()` rechaza propiedades desconocidas en todas las APIs públicas y administrativas.
- [x] **2.3. Integridad en Lógica de Negocio:** Tarifas oficiales (`97 / 197 / 397 €/mes` y `800 / 1.800 / 3.500 €` setup) verificadas determinísticamente en servidor (`verifyKnowledgeOutput`, `lib/security/promptGuard.ts`).
- [x] **2.4. Prevención de Race Conditions:** Reservas de consultoría protegidas contra *double-booking* (verificado en `__tests__/orchestrator-and-security.test.ts`).
- [x] **2.5. Seguridad en Webhooks Entrantes:** `app/api/webhooks/whatsapp/route.ts` valida firma HMAC `X-Hub-Signature-256` en `POST` (`fail-closed` en producción), usa `safeTimingEqual` en `GET` (`route.ts:27`) y devuelve `400` ante JSON inválido (`route.ts:94-99`).

---

## Bloque 3: Base de Datos, Consultas y Almacenamiento

- [x] **3.1. Cero concatenación en consultas:** Todas las consultas MongoDB son parametrizadas por objeto (`{ session_key }`, `{ id }`) y los payloads pasan por Zod `.strict()`.
- [ ] **3.2. Principio de mínimo privilegio en BD (Operativo):** Verificar en MongoDB Atlas que el usuario de producción solo posee `readWrite` sobre la base `agencialquimia` (sin `atlasAdmin` ni permisos DDL).
- [x] **3.3. Aislamiento de datos internos:** `?includeBlocked=true` restringido a administradores en `/api/availability`; `knowledge_docs` editable solo por admin autenticado.
- [x] **3.4. Validación de subida de archivos:** No existen endpoints públicos de subida de archivos en la aplicación.

---

## Bloque 4: Prevención de Fugas, SSRF e Infraestructura

- [x] **4.1. Cero secretos en el cliente ni en el código actual:** Verificado por `scripts/security-audit.mjs` (`0 hallazgos`). *(Alerta histórica GitHub Secret Scanning `#1` en commit `97cd8ee` de abril: clave ya eliminada de Google Cloud Console; cerrar alerta como **Revoked** en GitHub.)*
- [x] **4.2. Manejo seguro de errores y logs:** Mensajes `503`/`500` opacos sin exponer variables de entorno ni stack traces; `redactPii()` redacta emails, DNI/NIE y tarjetas en telemetría de chat (`lib/security/promptGuard.ts`); `removeConsole` activo en producción (`next.config.mjs:24`).
- [x] **4.3. Protección contra SSRF y validación de URLs:** Endpoints salientes usan solo URLs de entorno (`LLM_BASE_URL`, `QDRANT_URL`, Meta API). En `components/VerticalLanding.tsx:32-46`, comparación estricta `parsed.origin !== baseOrigin` (CodeQL `#1` y `#2` resueltas). En `verifyKnowledgeOutput`, parseo con `new URL()` (sin `includes()`), solo `https:`, allowlist exacta de hosts y validación `wa.me/34604051111` + `searchParams` (`text` ≤ 200 chars sin controles ni URLs embebidas).
- [x] **4.4. Cabeceras de Seguridad HTTP:** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS y CSP con `connect-src 'self'` y sin `'unsafe-eval'` en producción (`next.config.mjs:26-59`).
- [ ] **4.5. Aislamiento de red del túnel Cloudflare (Operativo):** Confirmar en Cloudflare las **3 reglas WAF independientes** (`cerebro`, `llm-fruteria`, `llm-kinekids`) con `not any(...)`, allowlist `{"/v1/chat/completions" "/api/embeddings" "/v1/embeddings"}` y un `LLM_GATEWAY_SECRET` distinto por proyecto.

---

## Bloque 5: Seguridad en IA y Agentes

- [x] **5.1. Agencia mínima:** El LLM (`lib/knowledge/agencialquimia.ts`) no ejecuta herramientas destructivas ni escribe en BD; toda acción transaccional pasa por el orquestador determinista.
- [x] **5.2. Delimitación de contexto no confiable:** Chunks de Qdrant encapsulados con la constante unificada `RAG_CONTEXT_TAG = 'datos_externos_verificados'` (`lib/security/promptGuard.ts` y `lib/knowledge/agencialquimia.ts`). Ingesta RAG saneada contra *zero-width* y escaneada con `evaluatePromptSecurity` (`app/api/admin/rag/route.ts`).
- [x] **5.3. Defensa contra Context Poisoning y Ofuscación:** `app/api/chat/route.ts` ignora `req.body.history` y lee el historial real en servidor (`getSessionHistory`); `normalizeForSecurityScan` normaliza `NFKC`, *zero-width* y letras espaciadas (≥ 3 consecutivas) en **todos** los roles.
- [x] **5.4. Sanitización de salida y resiliencia:** React renderiza respuestas como texto plano; `verifyKnowledgeOutput` valida precios, URLs y fugas de `RAG_CONTEXT_TAG`/secretos de gateway. `LLM_TIMEOUT_MS=5000` por defecto + circuit breaker breve + fallback cloud secundario activo cuando está configurado.

---

## Bloque 6: Verificación mediante Tests Automatizados de Seguridad

- [x] **6.1. Aislamiento de sesión y auth admin:** `__tests__/security-oauth-guard.test.ts` y `__tests__/security-hardening.test.ts` (en verde).
- [x] **6.2. Mass Assignment / Zod `.strict()`:** `__tests__/admin-end-to-end.test.ts` y `__tests__/orchestrator-and-security.test.ts` (en verde).
- [x] **6.3. Red Teaming LLM, URLs, `wa.me`, `history` falsificado y Redis atómico:** `__tests__/llm-security-hardening.test.ts` (12/12 en verde).
- [x] **6.4. SEO, privacidad Schema.org (sin domicilio/geo), escape XSS y `dynamicParams = false`:** `__tests__/seo-architecture.test.ts` (5/5 en verde).
- [x] **6.5. Resiliencia 24/7 offline:** `__tests__/web-chat-24-7.test.ts` (4/4 en verde).

---

## Registro de Hallazgos y Estado

| ID | Archivo / Ruta | Severidad | Hallazgo | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | `dashboard/index.html` (commit histórico `97cd8ee`) | Alta | Google API Key `...VoU` en historial público | Eliminada en Google Cloud Console; cerrar alerta `#1` en GitHub como **Revoked** |
| **SEC-02** | `components/VerticalLanding.tsx:185-186` | Alta | `startsWith(baseUrl)` flaggeado por CodeQL (`#1`, `#2`) | **Corregido** en `1cd2359` (`isExternalUrl` con `new URL`) |
| **SEC-03** | `app/api/chat/route.ts` / `promptGuard.ts` | Alta | `history` del cliente y solo escaneo de `user`; sin validación de URLs/Markdown en salida | **Corregido** en `5ba0d0e` (`feat/llm-security-hardening`) |
| **SEC-04** | `app/api/webhooks/whatsapp/route.ts:27,94` | Baja | Igualdad `===` en `GET` verify y `JSON.parse` sin `400` dedicado | **Corregido** en `5ba0d0e` (`safeTimingEqual` + `400`) |
| **SEC-05** | `app/api/admin/auth/route.ts:43` | Baja | Login admin usaba rate limit en memoria en vez de distribuido | **Corregido** en `5ba0d0e` (`checkDistributedRateLimit`) |
| **SEC-06** | `next.config.mjs:44` | Baja | `connect-src` incluía `cerebro.agencialquimia.com` sin uso cliente | **Corregido** en `5ba0d0e` (`connect-src 'self'`) |
| **OPS-01** | Cloudflare WAF + Vercel Env Vars | Alta | Reglas WAF independientes por proyecto (`"/v1/embeddings"` incluido) + `CHAT_SESSION_SECRET` / `LLM_GATEWAY_SECRET` / `LLM_FALLBACK_*` / Upstash | **Pendiente operativo externo** |
