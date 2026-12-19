# Auditoría Exhaustiva OWASP Top 10 & OWASP LLM Top 10 — AgenciAlquimia

**Fecha:** 2026-12-19  
**Rama / Commit:** `feat/llm-security-hardening` (`5ba0d0e` sobre `1cd2359`)  
**Verificación automatizada:** `npm run audit:code` (0 hallazgos) · `npm run audit:deps` (0 vulnerabilidades) · `npx tsc --noEmit` (0 errores) · `npm run lint` (0 errores/warnings) · `npm test` (**7 archivos / 37 tests pasando**).

---

## Parte 1: OWASP Top 10 (`A01..A10`) — Evaluación Punto por Punto

| Código | Categoría | Estado | Evidencia Real (Archivo / Línea) | Notas / Riesgo Residual |
| :--- | :--- | :---: | :--- | :--- |
| **A01** | **Broken Access Control** | **Cubierto** | `lib/auth/admin.ts:34-64` (*fail-closed*, JWT con scopes, sin bypass por `Host`). `app/api/chat/route.ts:116-134` (`effectiveSessionId` y `serverHistory` derivados exclusivamente de cookie `HttpOnly` firmada). | Ningún bypass detectado. |
| **A02** | **Cryptographic Failures** | **Cubierto** | `lib/security/tokens.ts:46-95` (HMAC-SHA256 con separación de dominios `chat:v1` vs `admin:v1`, entropía ≥ 32 chars, `safeTimingEqual`). `app/api/webhooks/whatsapp/route.ts:27` migrado a `safeTimingEqual`. | Configurar `CHAT_SESSION_SECRET` independiente en Vercel (si falta, deriva clave de dominio desde el secreto admin). |
| **A03** | **Injection** | **Cubierto** | `lib/security/schemas.ts:13-105` (`Zod .strict()`). `app/api/admin/rag/route.ts:96-105` (`RagPostSchema .strict()`). Escape `.replace(/</g, '\\u003c')` verificado en todos los JSON-LD (`__tests__/seo-architecture.test.ts`). | Sin SQL/NoSQL injection ni XSS detectados. |
| **A04** | **Insecure Design** | **Cubierto** | Pre-Guard + `history` server-side + Post-Verifier en chat; locks anti *double-booking* (`__tests__/orchestrator-and-security.test.ts`); `dynamicParams = false` en `/servicios/[slug]`, `/casos-de-exito/[slug]` y `/blog/[slug]`. | Diseño sólido y verificado. |
| **A05** | **Security Misconfiguration** | **Cubierto (pendiente ops WAF)** | `next.config.mjs:21-60`: `poweredByHeader: false`, `productionBrowserSourceMaps: false`, `removeConsole`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS y CSP con `connect-src 'self'` (sin `'unsafe-eval'` en producción). | Activar en Cloudflare las 3 reglas WAF independientes (`not any(...)`, ruta + método `POST` y `"/v1/embeddings"`). |
| **A06** | **Vulnerable & Outdated Components** | **Cubierto** | `npm audit --omit=dev` → **`found 0 vulnerabilities`**. | Mantener revisiones periódicas con `npm run audit:deps`. |
| **A07** | **Identification & Authentication Failures** | **Cubierto** | `app/api/admin/auth/route.ts:43-99`: rate limit distribuido (`checkDistributedRateLimit`, `8 req/min`), Zod `.strict()`, `safeTimingEqual`, `503` opaco y JWT firmado de 8h. | Configurar Upstash Redis en Vercel para efectividad multi-instancia. |
| **A08** | **Software & Data Integrity Failures** | **Cubierto** | `app/api/webhooks/whatsapp/route.ts:81-99`: verificación HMAC `X-Hub-Signature-256` (*fail-closed* en producción) y `JSON.parse` aislado devolviendo `400 Bad Request`. | Sin fallos de integridad detectados. |
| **A09** | **Security Logging & Monitoring Failures** | **Cubierto** | `recordTelemetry` en bloqueos de prompt, fallos de login y rate limits (`app/api/chat/route.ts`, `app/api/admin/auth/route.ts`), con `redactPii()` en eventos de chat. | Logs limpios sin credenciales ni PII sensible. |
| **A10** | **Server-Side Request Forgery (SSRF)** | **Cubierto** | `components/VerticalLanding.tsx:32-46`: `isExternalUrl()` con `new URL()` y comparación estricta de `origin` (alertas CodeQL `#1` y `#2` resueltas en `1cd2359`). Salidas HTTP usan solo URLs de entorno; `verifyKnowledgeOutput` valida hosts con allowlist exacta. | Sin superficie SSRF expuesta al usuario. |

---

## Parte 2: OWASP LLM Top 10 (`LLM01..LLM10`) — Evaluación Punto por Punto

| Código | Categoría | Estado | Evidencia Real (Archivo / Línea) | Notas / Riesgo Residual |
| :--- | :--- | :---: | :--- | :--- |
| **LLM01** | **Prompt Injection** | **Cubierto** | `lib/security/promptGuard.ts:27-96`: `normalizeForSecurityScan` (NFKC, *zero-width*, colapso acotado ≥ 3 letras) + escaneo de **todos** los roles en `history`. `app/api/chat/route.ts:131-134`: `history` cargado en servidor (`getSessionHistory`). | Defensa multicapa verificada en `__tests__/llm-security-hardening.test.ts`. |
| **LLM02** | **Sensitive Information Disclosure** | **Cubierto (alerta histórica)** | `PROMPT_LEAK_MARKERS` incluye `RAG_CONTEXT_TAG`, `X-Alquimia-Gateway-Key`, `LLM_GATEWAY_SECRET` y `CF_ACCESS_CLIENT_SECRET`. `redactPii()` redacta emails, DNI/NIE y tarjetas. | Cerrar alerta histórica GitHub Secret Scanning `#1` como **Revoked** (clave ya eliminada de Google Cloud Console). |
| **LLM03** | **Supply Chain** | **Cubierto** | `npm audit --omit=dev` → `0 vulnerabilities`. Soporte opcional para Cloudflare Access Service Tokens (`lib/llm/headers.ts:26-31`). | Usar secretos distintos por proyecto (`agencialquimia`, `fruterianexus`, `kinekids`). |
| **LLM04** | **Data & Model Poisoning** | **Cubierto** | `app/api/admin/rag/route.ts:142-157`: ingesta RAG solo por admin autenticado, limpieza *zero-width* y escaneo con `evaluatePromptSecurity` antes de persistir/vectorizar. | Superficie cerrada al público. |
| **LLM05** | **Improper Output Handling** | **Cubierto** | `lib/security/promptGuard.ts:144-210`: `verifyKnowledgeOutput` valida URLs sueltas y enlaces Markdown con `new URL()` (sin `includes()`), `https:`, allowlist exacta de host y `wa.me/34604051111` (`searchParams` solo `text` ≤ 200 chars, sin controles ni URLs embebidas). | React escapa todo el texto del chat. |
| **LLM06** | **Excessive Agency** | **Cubierto** | El LLM (`lib/knowledge/agencialquimia.ts`) solo redacta respuestas comerciales y no invoca tools de escritura ni borrado. Citas y leads pasan por lógica determinista (`lib/agent/orchestrator.ts`). | Agencia mínima y controlada. |
| **LLM07** | **System Prompt Leakage** | **Cubierto** | Bloqueo pre-LLM (`system_prompt_exfiltration`) + bloqueo post-LLM (`PROMPT_LEAK_MARKERS` incluyendo la constante unificada `RAG_CONTEXT_TAG = 'datos_externos_verificados'`). | Doble barrera verificada en tests. |
| **LLM08** | **Vector & Embedding Weaknesses** | **Cubierto** | Chunks Qdrant delimitados en `<datos_externos_verificados>` (`lib/knowledge/agencialquimia.ts:294-308`). Embeddings vía `POST /v1/embeddings` (`lib/rag/qdrant.ts:60`). | Incluir `"/v1/embeddings"` en la allowlist de Cloudflare WAF. |
| **LLM09** | **Misinformation** | **Cubierto** | `verifyKnowledgeOutput` valida tarifas mensuales (`97 / 197 / 397 €/mes`) y setups (`800 / 1.800 / 3.500 €`) post-LLM, con fallback léxico determinista (`resolveOfflineGuardAnswer`). | Cobertura exacta sobre precios oficiales. |
| **LLM10** | **Unbounded Consumption** | **Cubierto (pendiente ops)** | `max_tokens: 280`, límite 800 chars, `DEFAULT_OLLAMA_TIMEOUT_MS = 5000` + circuit breaker breve + fallback cloud secundario (`lib/knowledge/agencialquimia.ts`), y `checkDistributedRateLimit` con pipeline REST atómico Upstash (`INCR` + `EXPIRE ... NX`). | Configurar `UPSTASH_REDIS_REST_*` y rate limiting en borde Cloudflare para tráfico concurrente alto. |

---

## Veredicto

- **0 brechas críticas o altas en el código fuente** de `feat/llm-security-hardening`.
- **Acciones externas pendientes antes de cerrar operaciones:**
  1. Cerrar alerta GitHub Secret Scanning `#1` como **Revoked**.
  2. Activar en Cloudflare las 3 reglas WAF independientes (incluyendo `"/v1/embeddings"`) y rate limiting en borde.
  3. Configurar en Vercel (`Production`): `CHAT_SESSION_SECRET`, `LLM_GATEWAY_SECRET` nuevo, `LLM_FALLBACK_*` y opcionalmente `UPSTASH_REDIS_REST_*`.
  4. Fusionar `feat/llm-security-hardening` en `main` y desplegar en producción.
