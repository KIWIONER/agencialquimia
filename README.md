# AgenciAlquimia

Plataforma web corporativa, centralita de atención con **Inteligencia Artificial (RAG + Orquestador determinista)**, sistema de reservas 24/7 sin solapamientos y panel administrativo para **AgenciAlquimia** ([agencialquimia.com](https://agencialquimia.com)).

> Agencia de automatización e ingeniería de IA para pymes en **Santiago de Compostela y Galicia (presencial)** y **toda España (remoto)**.

---

## Arquitectura en un Vistazo

- **Frontend, SEO & GEO:** Next.js 15 (App Router, SSG con `dynamicParams = false`), React 19, TypeScript (`strict: true`), Tailwind CSS v4, Open Graph dinámico (`next/og`), Schema.org `@graph` (sin domicilio residencial) y `public/llms.txt` / `llms-full.txt`.
- **Cerebro IA & Resiliencia:** Orquestador determinista (`lib/agent/orchestrator.ts`) + Qdrant Cloud RAG delimitado (`<datos_externos_verificados>`) + **Ollama local** vía túnel Cloudflare WAF (`LLM_TIMEOUT_MS=5000` + circuit breaker) + **fallback cloud secundario** (`gemini`/`openai`) + fallback léxico determinista.
- **Seguridad OWASP & LLM:** Cookies `HttpOnly` firmadas (`chat:v1` vs `admin:v1`), `history` server-side anti-*context poisoning*, `Pre-Guard` anti-ofuscación + `Post-Verifier` (precios oficiales, fuga de secretos y validación estricta de URLs/`wa.me`), rate limiting distribuido atómico (Upstash Redis `INCR` + `EXPIRE ... NX`), Zod `.strict()`, HMAC `X-Hub-Signature-256` y `crypto.timingSafeEqual`.
- **Testing & Auditoría:** **7 suites / 37 tests** en Vitest + `scripts/security-audit.mjs` (0 hallazgos) + `npm audit --omit=dev` (0 vulnerabilidades).

---

## Documentación Técnica

| Documento | Contenido |
| :--- | :--- |
| [CONTEXT.md](CONTEXT.md) | Contexto global, stack real, mapa de carpetas e invariantes |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Diagrama Mermaid, capas *Cuerpo + Cerebro* y flujo de datos |
| [docs/SECURITY.md](docs/SECURITY.md) | Reglas WAF de Cloudflare (3 proyectos), criptografía y contrato IA |
| [docs/API_REFERENCE.md](docs/API_REFERENCE.md) | Inventario de endpoints, auth, rate limits y esquemas Zod |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Setup local, pipeline de validación, Vercel y checklist SEO |
| [SECURITY_AUDIT.md](SECURITY_AUDIT.md) | Protocolo de auditoría profunda con evidencias y estado |
| [docs/audits/owasp-top10-and-llm-audit-2026.md](docs/audits/owasp-top10-and-llm-audit-2026.md) | Evaluación exhaustiva **OWASP Top 10 (`A01..A10`)** y **OWASP LLM Top 10 (`LLM01..LLM10`)** |

---

## Inicio Rápido en Local

```powershell
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno (ver .env.example)
Copy-Item .env.example .env.local   # Linux/macOS: cp .env.example .env.local

# 3. Levantar servidor de desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). Sin credenciales externas, la aplicación arranca con persistencia en memoria y respuestas deterministas de guardia.

---

## Scripts Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo (`localhost:3000`) |
| `npm run build` | Compila el build de producción (**44 páginas estáticas**) |
| `npm run start` | Sirve el build de producción localmente |
| `npm run typecheck` | Verificación estricta de tipos (`tsc --noEmit`) |
| `npm run lint` | ESLint (`next lint`) |
| `npm test` | Suite Vitest (**7 archivos / 37 tests**) |
| `npm run audit:code` | Auditoría estática determinista (`scripts/security-audit.mjs`) |
| `npm run audit:deps` | Auditoría de dependencias de producción (`npm audit --omit=dev`) |
| `npm run audit:all` | Ejecuta `audit:deps` + `audit:code` |

---

## Despliegue en Vercel

```powershell
npx vercel login     # solo la primera vez
npx vercel link      # enlaza con el proyecto "agencialquimia"
npx vercel --prod    # despliega a producción
```

Consulta [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) para la matriz completa de variables de entorno (`Production` / `Preview`), la redirección canónica `308` (`www` → apex) y la checklist post-deploy de Google Search Console.
