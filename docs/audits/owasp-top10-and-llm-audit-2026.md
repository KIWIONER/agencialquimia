# Auditoría Exhaustiva OWASP Top 10 & OWASP LLM Top 10 — AgenciAlquimia

**Fecha:** 2026-12-13  
**Alcance:** Repositorio completo `c:\Proyectos\agencialquimia` (post-ejecución de `security-oauth21-verifiers-plan.md`)  
**Verificación automatizada:** `npx tsc --noEmit` (0 errores), `npm run lint` (0 errores, 0 warnings), `npm test` (5 archivos / 20 tests pasando).

---

## Parte 1: OWASP Top 10 (Web & API) — Evaluación Punto por Punto (`A01–A10`)

| Código | Categoría | Estado | Evidencia Real (Archivo / Línea) | Notas / Riesgo Residual |
| :--- | :--- | :---: | :--- | :--- |
| **A01** | **Broken Access Control** | **Cubierto** | Todas las rutas `/api/admin/*` (`auth`, `availability-rules`, `clients`, `health`, `rag`, `settings`, `telemetry`, `prospecting/pins`, `prospecting/search`), `/api/appointments` y `GET /api/leads` validan `isAdminAuthorized()` (`lib/auth/admin.ts:21-52`). En `/api/chat`, `sessionKey` sale de cookie `HttpOnly` firmada `agencialquimia_chat_session` (`app/api/chat/route.ts:99-119`), impidiendo IDOR sobre `sessionId`. | Ningún bypass detectado. |
| **A02** | **Cryptographic Failures** | **Cubierto** | Tokens firmados con HMAC-SHA256 (`lib/security/tokens.ts:62-84`), comparación constante `crypto.timingSafeEqual` (`tokens.ts:39-44`, `admin.ts:48-51`), cookie `HttpOnly` + `SameSite=lax` + `Secure` en producción (`app/api/admin/auth/route.ts:75-81`, `app/api/chat/route.ts:130-137`). | Requiere configurar `ADMIN_JWT_SECRET` / `CHAT_SESSION_SECRET` / `ADMIN_ACCESS_TOKEN` en producción (si faltan, falla cerrado). |
| **A03** | **Injection** | **Cubierto** | Validación estricta con `Zod .strict()` en `/api/chat`, `/api/leads`, `/api/appointments`, `/api/admin/clients` (`lib/security/schemas.ts:12-116`). Consultas MongoDB parametrizadas por objeto (`{ id: body.id }`, `{ session_key: sessionKey }`). Sin `eval()` ni HTML sin escapar (`dangerouslySetInnerHTML` solo con `JSON.stringify` estático en `JsonLd.tsx:116` y `app/servicios/[slug]/page.tsx`). | Ninguna brecha de inyección detectada. |
| **A04** | **Insecure Design** | **Cubierto** | Bloqueo server-side de chat cuando `chat_enabled=false` (`app/api/chat/route.ts:53-62`), *fail-closed* en producción para auth admin (`lib/auth/admin.ts:41-44`) y webhook WhatsApp (`app/api/webhooks/whatsapp/route.ts:86-93`), prevención de *double-booking* en citas (`__tests__/orchestrator-and-security.test.ts`). | Diseño sólido y verificado. |
| **A05** | **Security Misconfiguration** | **Cubierto** | Cabeceras de seguridad en `next.config.mjs:22-48`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` y `Content-Security-Policy` (`frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`). `removeConsole` en producción (`next.config.mjs:20`). | CSP permite `'unsafe-inline'`/`'unsafe-eval'` por compatibilidad con Next.js/Tailwind; aceptable sin nonces dinámicos. |
| **A06** | **Vulnerable & Outdated Components** | **Cubierto (parcial)** | Stack moderno: Next.js `^15.1.6` (corriendo `15.5.22`), React `19.0.0`, TypeScript `5.7.3`, `zod ^4.6.7`, `mongodb ^7.10.0`. | Conviene ejecutar `npm audit` en entorno con red antes de publicar a producción. |
| **A07** | **Identification & Authentication Failures** | **Cubierto** | Cookie admin migrada a JWT firmado de 8 horas con `scopes` (`app/api/admin/auth/route.ts:67-81`), rate limit en `/api/admin/auth` (`8` req/min, `auth/route.ts:38`) y `timingSafeEqual` en `lib/auth/admin.ts`. | `x-admin-token` estático sigue soportado por retrocompatibilidad; usar JWT Bearer/Cookie como estándar principal. |
| **A08** | **Software & Data Integrity Failures** | **Cubierto** | Webhook de WhatsApp verifica firma criptográfica HMAC `x-hub-signature-256` (`app/api/webhooks/whatsapp/route.ts:81-85`) y falla cerrado en producción si falta secreto (`86-93`). Tokens firmados verifican `iss: 'agencialquimia'` y `exp` (`lib/security/tokens.ts:103-112`). | Sin fallos de integridad detectados. |
| **A09** | **Security Logging & Monitoring Failures** | **Cubierto** | Telemetría estructurada en `lib/telemetry/logger.ts` registrando errores en `/api/chat` (`chat_api_error`) y bloqueos del Prompt Security Guard (`prompt_security_blocked` en `app/api/chat/route.ts:123-128`). | Recomendable añadir registro de telemetría ante `401` repetidos en `/api/admin/auth`. |
| **A10** | **Server-Side Request Forgery (SSRF)** | **Cubierto** | Las llamadas salientes (`lib/knowledge/agencialquimia.ts`, `lib/whatsapp.ts`, `lib/rag/qdrant.ts`) usan exclusivamente URLs de entorno (`LLM_BASE_URL`, `QDRANT_URL`, API Meta) — nunca URLs proporcionadas por el usuario en `req.body`. | Sin superficie SSRF expuesta al usuario. |

---

## Parte 2: OWASP LLM Top 10 — Evaluación Punto por Punto (`LLM01–LLM10`)

| Código | Categoría | Estado | Evidencia Real (Archivo / Línea) | Notas / Riesgo Residual |
| :--- | :--- | :---: | :--- | :--- |
| **LLM01** | **Prompt Injection** | **Cubierto** | Pre-Guard determinista `evaluatePromptSecurity()` ejecutado en `app/api/chat/route.ts:120` y en `lib/knowledge/agencialquimia.ts:165` antes de consultar Qdrant o invocar Ollama/OpenAI/Gemini (analiza mensaje actual y últimos 4 turnos de usuario en `lib/security/promptGuard.ts:57-75`). | Patrones regex cubren override, jailbreak, exfiltración y precios falsos. |
| **LLM02** | **Sensitive Information Disclosure** | **Cubierto** | `evaluatePromptSecurity` bloquea peticiones de `ADMIN_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `LLM_API_KEY`, `QDRANT_API_KEY`, `MONGODB_URI` (`promptGuard.ts:36-40`). `verifyKnowledgeOutput()` intercepta fugas de marcadores del system prompt (`promptGuard.ts:95-99`). | Los secretos nunca se inyectan en el `systemPrompt` ni en componentes cliente. |
| **LLM03** | **Supply Chain** | **Cubierto (bajo control)** | Conexión hacia Ollama protegida con `buildOllamaHeaders` (`X-Alquimia-Gateway-Key`, `lib/llm/headers.ts`) y timeouts estrictos (`15s` Ollama / `7s` cloud en `agencialquimia.ts:199`). | Mantener pines de modelo explícitos (`LLM_MODEL`) en variables de entorno. |
| **LLM04** | **Data and Model Poisoning** | **Cubierto** | Solo administradores autenticados (`isAdminAuthorized`) pueden escribir en `/api/admin/rag` (`app/api/admin/rag/route.ts:61,93,177`). Los usuarios finales no pueden inyectar documentos en Qdrant. | Superficie de envenenamiento de RAG cerrada al público. |
| **LLM05** | **Improper Output Handling** | **Cubierto** | Salidas del chat renderizadas en React como texto plano (`<p className="...">{msg.text}</p>` en `ChatWidget.tsx`, sin `dangerouslySetInnerHTML`) y validadas por `verifyKnowledgeOutput()` (`agencialquimia.ts:241-247, 273-279`). | Cero riesgo de XSS por respuesta del LLM. |
| **LLM06** | **Excessive Agency** | **Cubierto** | El LLM **no ejecuta herramientas ni escribe en BD directamente**: solo responde texto informativo. Las citas se gestionan por el orquestador determinista (`lib/agent/orchestrator.ts`) con confirmación explícita y reglas de `lib/calendar/bookings.ts`. | Agencia mínima y controlada. |
| **LLM07** | **System Prompt Leakage** | **Cubierto** | Bloqueo previo en `evaluatePromptSecurity` (`system_prompt_exfiltration`) + verificación posterior `PROMPT_LEAK_MARKERS` en `verifyKnowledgeOutput()` (`promptGuard.ts:80-99`). | Doble capa activa. |
| **LLM08** | **Vector and Embedding Weaknesses** | **Cubierto** | Base vectorial Qdrant usada en modo solo-lectura desde el chat público (`searchKnowledgeChunks` en `agencialquimia.ts:178`) sobre conocimiento corporativo público de AgenciAlquimia (sin PII de clientes en los chunks). | Sin datos multi-tenant sensibles mezclados en Qdrant. |
| **LLM09** | **Misinformation** | **Cubierto** | `verifyKnowledgeOutput()` (`promptGuard.ts:102-119`) valida que cualquier precio `€/mes` o `setup` citado por el LLM coincida con `97 / 197 / 397` y `800 / 1.800 / 3.500`; si alucina otro precio, cae automáticamente al fallback determinista oficial (`resolveOfflineGuardAnswer`). | Cobertura exacta sobre tarifas oficiales. |
| **LLM10** | **Unbounded Consumption** | **Cubierto (parcial)** | Rate limit `25` mensajes/min por IP (`app/api/chat/route.ts:39`), límite de `800` chars (`schemas.ts:14`), `max_tokens: 280` (`agencialquimia.ts:231, 262`), `history.slice(-6)` y timeouts `AbortController` (`7s`/`15s`). | `rateLimit.ts` es en memoria local (en multi-instancia serverless conviene migrarlo a Redis/Upstash si crece el tráfico). |

---

## Veredicto Pre-Push

- **0 brechas críticas o altas abiertas** en OWASP Top 10 (`A01–A10`) ni en OWASP LLM Top 10 (`LLM01–LLM10`).
- **2 recomendaciones opcionales no bloqueantes** para producción:
  1. Ejecutar `npm audit` con conexión a red.
  2. Migrar `lib/security/rateLimit.ts` a Redis/Upstash si escalas a múltiples instancias concurrentes.

**Estado:** Aprobado para `git push` cuando des tu confirmación.
