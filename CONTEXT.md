# CONTEXT.md — Contexto Global de AgenciAlquimia

Documento de referencia técnica y operativa del repositorio **AgenciAlquimia** (`https://agencialquimia.com`). Centraliza el propósito, stack real, arquitectura, comandos canónicos, invariantes de seguridad y estado actual del proyecto.

---

## 1. Identidad y Propósito del Proyecto

**AgenciAlquimia** es la plataforma web corporativa, centralita de atención con Inteligencia Artificial (RAG + orquestador determinista) y panel administrativo de **Matías Idiart Viera** (*AI Engineer & Full-Stack Developer*) orientada a pymes de **Santiago de Compostela y Galicia (presencial)** y **toda España (remoto)**.

- **Dominio canónico:** `https://agencialquimia.com` (`www.agencialquimia.com` → `308 Permanent Redirect`).
- **Tarifas oficiales:** Diagnóstico inicial gratuito (`0 €`), **Plan Esencial** (`97 €/mes + 800 € setup`), **Plan Operacional** (`197 €/mes + 1.800 € setup`), **Plan Ecosistema** (`397 €/mes + 3.500 € setup`).
- **Contacto:** `+34 604 051 111` · `hola@agencialquimia.com`.

---

## 2. Stack Tecnológico Actual

| Capa | Tecnología | Detalles |
| :--- | :--- | :--- |
| **Framework** | Next.js `15.5.x` (App Router) | React `19`, SSG (`dynamicParams = false`), compresión activa, `next/og` |
| **Lenguaje** | TypeScript `5.7.3` | `strict: true`, alias `@/*` |
| **Estilos & UI** | Tailwind CSS `4.0.0`, Lucide React | Tema oscuro `#0b0d10` / `#161a22`, acento esmeralda `#10b981`, WCAG 2.1 AA |
| **Base de datos** | MongoDB (`mongodb ^7.10.0`) | Citas, leads, `knowledge_docs`, sesiones y telemetría (fallback en memoria en local) |
| **Base vectorial RAG** | Qdrant Cloud (`@qdrant/js-client-rest`) | Búsqueda semántica + respaldo léxico offline |
| **LLM & Resiliencia** | Ollama local (vía Cloudflare WAF) + Fallback Cloud (`gemini`/`openai`) | `LLM_TIMEOUT_MS=5000`, circuit breaker breve, `RAG_CONTEXT_TAG`, Pre-Guard + Post-Verifier |
| **Rate Limit** | Upstash Redis REST (pipeline atómico) | `POST /pipeline` (`INCR` + `EXPIRE ... NX`), con fallback en memoria |
| **Mensajería** | WhatsApp Meta Cloud API | Webhook bidireccional con HMAC `X-Hub-Signature-256` y `safeTimingEqual` |
| **Validación & Auth** | Zod `^4.6.7` `.strict()` + HMAC-SHA256 JWT | Cookies `HttpOnly`, separación de dominios `chat:v1` vs `admin:v1` |
| **Testing & Auditoría** | Vitest `5.1.2` + `scripts/security-audit.mjs` | 7 suites / **37 tests** automatizados, `npm audit --omit=dev` (0 vulns) |

---

## 3. Mapa de Arquitectura

- `app/page.tsx` — Home principal (`/`), composición de secciones comerciales y `Demos.tsx` editorial sin tarjetas.
- `app/layout.tsx` — Root Layout, fuentes `Space Grotesk` e `Inter` (`display: 'swap'`), `<JsonLd />`.
- `app/opengraph-image.tsx` & `app/servicios/[slug]/opengraph-image.tsx` — Tarjetas OG dinámicas (1200×630, runtime Node.js).
- `app/servicios/page.tsx` & `app/servicios/[slug]/page.tsx` — Catálogo de 5 servicios + 3 verticales (`clinicas`, `restaurantes`, `comercios`) con `dynamicParams = false`.
- `app/casos-de-exito/page.tsx` & `app/casos-de-exito/[slug]/page.tsx` — 5 fichas de ingeniería en producción (`TechArticle` JSON-LD).
- `app/blog/page.tsx` & `app/blog/[slug]/page.tsx` — 3 artículos pilar técnicos (`BlogPosting` JSON-LD).
- `app/admin/page.tsx` — Panel administrativo protegido (`/admin`).
- `app/api/*` — Endpoints serverless (chat, webhooks WhatsApp, leads, disponibilidad, citas y `/api/admin/*`).
- `lib/agent/orchestrator.ts` — Máquina de estados determinista + `getSessionHistory()`.
- `lib/knowledge/agencialquimia.ts` — Motor RAG híbrido, delimitador XML `RAG_CONTEXT_TAG`, timeout `5000ms`, circuit breaker y fallback cloud.
- `lib/llm/headers.ts` — `buildOllamaHeaders()` (`X-Alquimia-Gateway-Key` + `CF-Access-*` opcional).
- `lib/security/` — `promptGuard.ts`, `rateLimit.ts`, `schemas.ts`, `tokens.ts`.
- `lib/content/` — Fuentes de verdad tipadas (`servicios.ts`, `sectores.ts`, `casos-exito.ts`, `articulos.ts`).
- `public/llms.txt` & `public/llms-full.txt` — Resúmenes estructurados para motores generativos (GEO).
- `docs/` — Documentación de ingeniería (`ARCHITECTURE.md`, `SECURITY.md`, `API_REFERENCE.md`, `DEPLOYMENT.md`) y auditorías (`docs/audits/`).

---

## 4. Comandos Canónicos

```bash
npm run dev          # Servidor local (http://localhost:3000)
npm run typecheck    # npx tsc --noEmit
npm run lint         # ESLint (next lint)
npm test             # Vitest (7 suites / 37 tests)
npm run build        # Build de producción (44 páginas estáticas)
npm run audit:code   # Auditoría estática determinista (scripts/security-audit.mjs)
npm run audit:deps   # npm audit --omit=dev
npm run audit:all    # audit:deps + audit:code
```

---

## 5. Invariantes y Guardrails

1. **Zero Trust & Fail-Closed:** Sesiones derivadas exclusivamente de cookies `HttpOnly` firmadas (`chat:v1` / `admin:v1`). `history` del cliente ignorado en `/api/chat`. Secretos verificados con `crypto.timingSafeEqual`.
2. **Doble Defensa IA:** `normalizeForSecurityScan` + `evaluatePromptSecurity` (todos los roles) antes de Qdrant/LLM; `verifyKnowledgeOutput` (tarifas oficiales, fuga de `RAG_CONTEXT_TAG`/secretos, URLs/Markdown estrictos con `new URL()` sin `includes()` y validación `wa.me/34604051111`) después.
3. **Privacidad en Schema.org:** Prohibido incluir `streetAddress`, `postalCode` o `GeoCoordinates` residenciales; escape `.replace(/</g, '\\u003c')` obligatorio en todo `<script type="application/ld+json">`.
4. **Cero secretos en cliente ni en Git:** Variables privadas solo en servidor (`.env.local` y Vercel Environment Variables).
5. **Control de Git:** Nunca ejecutar `git push` sin consentimiento explícito del usuario.

---

## 6. Estado Actual (2026-12-19)

- **Rama activa:** `feat/llm-security-hardening` (commit `5ba0d0e`, pendiente de merge a `main` y redeploy en Vercel).
- **SEO & GEO:** Fases 1–14 implementadas (verticales anti-doorway, OG dinámico, casos de éxito, blog técnico, `@graph` + `llms.txt`, `mercadolagaliciana.agencialquimia.com` dado de baja).
- **Seguridad:** 0 hallazgos en `audit:code`, 0 vulnerabilidades en `audit:deps`, alertas CodeQL `#1` y `#2` corregidas (`1cd2359`), Google API Key histórica revocada (cerrar alerta `#1` en GitHub como *Revoked*).
- **Documentación detallada:** ver [`README.md`](README.md), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/SECURITY.md`](docs/SECURITY.md), [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md), [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) y [`docs/audits/owasp-top10-and-llm-audit-2026.md`](docs/audits/owasp-top10-and-llm-audit-2026.md).
