# Referencia de API — AgenciAlquimia

Inventario oficial de los endpoints serverless bajo `app/api/*`, sus mecanismos de autenticación, esquemas Zod `.strict()` y límites de tasa.

---

## 1. Endpoints Públicos y Webhooks

| Método | Ruta | Autenticación | Rate Limit | Validación / Notas |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/chat` | Cookie `HttpOnly` firmada `agencialquimia_chat_session` (`chat:write`) | `25/min` por IP (`checkDistributedRateLimit`) | `ChatPayloadSchema .strict()` (`message` ≤ 800 chars). Ignora `sessionId` y `history` del cliente; lee `getSessionHistory()` en servidor. Aplica `Pre-Guard` + `Post-Verifier` + `redactPii`. |
| `GET` | `/api/chat/status` | Pública | — | Estado operativo del chat (`chat_enabled` / mantenimiento). |
| `POST` | `/api/leads` | Pública | `5/min` por IP | `LeadPayloadSchema .strict()` (`name`, `whatsapp`, `email`, `sector`, `utm_source?`). |
| `GET` | `/api/availability` | Pública (`?includeBlocked=true` requiere admin) | `60/min` por IP | Fechas y franjas disponibles reales en `Europe/Madrid`. |
| `GET` | `/api/webhooks/whatsapp` | `hub.verify_token` vía `safeTimingEqual` | — | Verificación inicial de webhook de Meta Cloud API. |
| `POST` | `/api/webhooks/whatsapp` | HMAC `X-Hub-Signature-256` (`WHATSAPP_APP_SECRET`) o `x-webhook-secret` (*fail-closed* en prod) | — | Parseo JSON aislado (`400 Bad Request`). Procesa mensajes en el orquestador determinista. |

---

## 2. Endpoints de Autenticación y Administración (`/api/admin/*`)

> Todos los endpoints administrativos (salvo `POST /api/admin/auth` y `GET /api/admin/auth`) requieren `isAdminAuthorized(req)` mediante cookie `HttpOnly` JWT firmada (`agencialquimia_admin_token`, 8h), `Authorization: Bearer <jwt>` o cabecera *break-glass* `x-admin-token` (≥ 32 chars).

| Método | Ruta | Descripción | Rate Limit / Validación |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/auth` | Comprueba si existe sesión admin válida. | `isAdminAuthorized(req)` |
| `POST` | `/api/admin/auth` | Valida `ADMIN_ACCESS_TOKEN` (`safeTimingEqual`) y emite cookie `HttpOnly` `SameSite=Strict` (JWT 8h). | `8/min` por IP (`checkDistributedRateLimit`), `AdminLoginSchema .strict()` |
| `GET / POST / PATCH` | `/api/appointments` | Listar, crear y actualizar citas del calendario de consultorías. | `AppointmentCreateSchema .strict()`, `AppointmentUpdateSchema .strict()`, locks anti *double-booking* |
| `GET / PATCH / DELETE` | `/api/leads` | Gestión de pipeline comercial en `/admin`. | `LeadUpdateSchema .strict()` |
| `GET / POST / DELETE` | `/api/admin/rag` | CRUD de `knowledge_docs` y re-indexado hacia Qdrant Cloud. | `RagPostSchema .strict()`, limpieza *zero-width* + escaneo `evaluatePromptSecurity` |
| `GET / POST / PATCH / DELETE` | `/api/admin/clients` | Gestión de clientes activos y planes. | `ClientCreateSchema .strict()`, `ClientPatchSchema .strict()` |
| `GET / POST / DELETE` | `/api/admin/availability-rules` | Reglas horarias, buffers y días bloqueados. | Zod `.strict()` |
| `GET / PATCH` | `/api/admin/settings` | Configuración operativa (`chat_enabled`, mensaje de mantenimiento). | Zod `.strict()` |
| `GET` | `/api/admin/health` | Estado de MongoDB, Qdrant, Ollama/LLM y variables críticas. | Solo admin |
| `GET` | `/api/admin/telemetry` | Eventos de seguridad y errores recientes (con PII redactada). | Solo admin |
| `GET / POST / DELETE` | `/api/admin/prospecting/pins` | Pines de prospección comercial local. | Zod `.strict()` |
| `POST` | `/api/admin/prospecting/search` | Búsqueda controlada en Google Places API (New). | `15/min`, anclaje geográfico y host externo fijo (anti-SSRF) |

---

## 3. Códigos de Error Estándar

- `400 Bad Request`: JSON malformado, fallo de validación Zod `.strict()`, documento RAG rechazado por patrones de inyección.
- `401 Unauthorized`: Token ausente/expirado/inválido o firma HMAC de webhook inválida.
- `403 Forbidden`: Chat en mantenimiento (`CHAT_DISABLED`) o verificación de webhook inválida.
- `429 Too Many Requests`: Límite de tasa excedido (`RATE_LIMIT`).
- `503 Service Unavailable`: Secretos críticos no configurados en producción (*fail-closed*, respuesta opaca sin revelar nombres de variables).
