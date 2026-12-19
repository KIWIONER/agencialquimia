# Arquitectura del Sistema — AgenciAlquimia

AgenciAlquimia combina una **arquitectura web orientada a SEO/GEO y conversión** (*Cuerpo*) con un **orquestador conversacional determinista y motor RAG híbrido** (*Cerebro*), 100% serverless en Vercel con soporte para inferencia local en GPU vía túnel Cloudflare WAF.

---

## 1. Diagrama General de Arquitectura

```mermaid
flowchart TD
    User["Usuario Web / WhatsApp"] --> Edge["Vercel Edge & Next.js 15 App Router"]
    Edge --> PublicPages["SSG Pages: /, /servicios/*, /casos-de-exito/*, /blog/*"]
    Edge --> ChatAPI["POST /api/chat"]
    Edge --> WAWebhook["POST /api/webhooks/whatsapp (HMAC)"]
    Edge --> AdminAPI["/api/admin/* (JWT Scoped HttpOnly)"]

    ChatAPI --> RL["checkDistributedRateLimit (Upstash Pipeline / Memory)"]
    RL --> Auth["Cookie HttpOnly Firmada (chat:v1) + getSessionHistory()"]
    Auth --> PreGuard["Pre-Guard (normalizeForSecurityScan + evaluatePromptSecurity)"]
    PreGuard --> Orch["Orquestador Determinista (lib/agent/orchestrator.ts)"]

    Orch --> Booking["Agenda & Locks Anti Double-Booking (MongoDB / Google Calendar)"]
    Orch --> RAG["Qdrant Cloud RAG (<datos_externos_verificados>)"]
    Orch --> LLM1["1. Ollama Local (Cloudflare WAF + X-Alquimia-Gateway-Key, timeout 5000ms)"]
    LLM1 -->|Timeout / Circuit Breaker| LLM2["2. Fallback Cloud (Gemini / OpenAI)"]
    LLM2 -->|Fallo| Guard["3. Fallback Léxico Oficial (resolveOfflineGuardAnswer)"]

    LLM1 --> PostVerifier["Post-Verifier (Tarifas + URLs/wa.me + Fuga de secretos)"]
    LLM2 --> PostVerifier
    PostVerifier --> User

    AdminAPI --> Mongo["MongoDB Atlas (leads, appointments, knowledge_docs, telemetry)"]
    AdminAPI --> QdrantAdmin["Qdrant Cloud (ingesta saneada)"]
```

---

## 2. Capas Principales

### A. Presentación, SEO & GEO (`app/` y `components/`)
- **Rutas estáticas y SSG (`dynamicParams = false`):**
  - `/` — Landing comercial (Hero, Servicios, Demos editoriales sin tarjetas, Sobre el Fundador, Precios, Contacto).
  - `/servicios` y `/servicios/[slug]` — 5 servicios core + 3 verticales sectoriales anti-doorway (`clinicas`, `restaurantes`, `comercios`).
  - `/casos-de-exito` y `/casos-de-exito/[slug]` — 5 fichas técnicas de sistemas en producción (`TechArticle` JSON-LD).
  - `/blog` y `/blog/[slug]` — 3 artículos pilar de ingeniería aplicada (`BlogPosting` JSON-LD).
- **Open Graph Dinámico (`next/og`):** `app/opengraph-image.tsx` y `app/servicios/[slug]/opengraph-image.tsx` en runtime Node.js leyendo `public/assets/fonts/inter-v20-700.ttf` vía `fs/promises`.
- **Schema.org & GEO:** `components/JsonLd.tsx` (`@graph` con `#organization`, `#founder`, `#website`, `#faq`, sin domicilio ni coordenadas residenciales, con escape XSS `.replace(/</g, '\\u003c')`), `public/llms.txt` y `public/llms-full.txt`.

### B. Orquestador Conversacional y Motor RAG (`lib/`)
- **`lib/agent/orchestrator.ts`:** Máquina de estados determinista para atención comercial y agendamiento sin solapamientos; expone `getSessionHistory()` para leer el historial real persistido en servidor.
- **`lib/knowledge/agencialquimia.ts`:** Recupera contexto de Qdrant encapsulado en `<datos_externos_verificados>`, ejecuta el proveedor principal (`ollama`, timeout `5000ms` con circuit breaker breve), cae al proveedor cloud secundario (`LLM_FALLBACK_PROVIDER`) y finalmente al fallback léxico oficial (`resolveOfflineGuardAnswer`).
- **`lib/rag/qdrant.ts`:** Cliente REST para Qdrant Cloud; genera embeddings vía `POST /v1/embeddings` usando `buildOllamaHeaders()`.
- **`lib/llm/headers.ts`:** Construye cabeceras hacia Ollama (`X-Alquimia-Gateway-Key` y soporte opcional para `CF-Access-Client-Id` / `CF-Access-Client-Secret`).

### C. Seguridad Transversal (`lib/security/` y `lib/auth/`)
- **`tokens.ts`:** Emisión y verificación HMAC-SHA256 con claves separadas por dominio (`chat:v1` vs `admin:v1`), `crypto.timingSafeEqual` y validación estricta de `alg`, `iss`, `iat`, `exp` y `scopes`.
- **`promptGuard.ts`:** Constante compartida `RAG_CONTEXT_TAG`, `normalizeForSecurityScan`, `evaluatePromptSecurity`, `verifyKnowledgeOutput` (parseo estricto `new URL()`, sin `includes()`) y `redactPii`.
- **`rateLimit.ts`:** `checkDistributedRateLimit` mediante pipeline REST atómico en Upstash Redis (`INCR` + `EXPIRE ... NX`) con fallback automático en memoria.
- **`schemas.ts`:** Contratos Zod `.strict()` rechazando campos inesperados en todas las entradas HTTP.
- **`lib/auth/admin.ts`:** Autenticación administrativa *fail-closed* con JWT firmado o cabecera `x-admin-token` *break-glass* (≥ 32 chars).

### D. Fuentes de Verdad Tipadas (`types/` y `lib/content/`)
- `types/vertical.ts`, `types/caso-exito.ts`, `types/articulo.ts`, `types/admin.ts`, `types/appointment.ts`, `types/chat.ts`.
- `lib/content/servicios.ts`, `lib/content/sectores.ts`, `lib/content/casos-exito.ts`, `lib/content/articulos.ts`.
