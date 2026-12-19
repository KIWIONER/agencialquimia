# Auditoría Técnica y de Seguridad: AgenciAlquimia

**Fecha de actualización:** 19 de diciembre de 2026 *(sustituye la auditoría inicial del 10/12/2026)*  
**Repositorio:** `c:\Proyectos\agencialquimia` (`main` tras merge `9cf3683`)  
**Stack:** Next.js `15.5.x` (App Router) · React `19` · TypeScript `5.7.3` (`strict: true`) · Tailwind CSS `4.0.0` · MongoDB Atlas · Qdrant Cloud · Ollama + Fallback Cloud · Vitest (`7 suites / 37 tests`)

---

## 1. Estado de Hallazgos de la Auditoría Original (10/12/2026 → 19/12/2026)

| Hallazgo original | Estado actual | Evidencia verificada en código |
| :--- | :---: | :--- |
| **`Contact.tsx` simulado con `setTimeout`** | **Resuelto** | `components/Contact.tsx:60` envía `POST /api/leads` real con validación Zod `.strict()` en servidor (`lib/security/schemas.ts`). |
| **Panel `/admin` con datos mock y pestañas vacías** | **Resuelto** | `app/admin/page.tsx:93-147,378-394`: pestañas `leads`, `trainer` (`<AiTrainerView />`) y `settings` (`<SystemSettingsView />`) conectadas a APIs reales; 0 datos mock en el componente. |
| **Persistencia solo en memoria** | **Resuelto** | **MongoDB Atlas** (citas, leads, `knowledge_docs`, sesiones y telemetría) + **Qdrant Cloud** (RAG semántico), manteniendo fallback en memoria solo para desarrollo sin credenciales. |
| **ESLint sin configurar (`npm run lint`)** | **Resuelto** | `eslint.config.mjs` presente; `npm run lint` pasa con **0 errores y 0 advertencias**. |
| **Edge case en `isBookingIntent` (negaciones)** | **Resuelto** | `lib/agent/orchestrator.ts:154-169` evalúa explícitamente negaciones/dudas (`no quiero`, `todavía no`, `aún no`, `pero no`, `mejor no`, `no estoy seguro`, `solo quiero saber`, `primero dime`, `antes dime`). |
| **Imágenes pesadas (1.5–3.7 MB) y `robots.txt`/`sitemap.xml` duplicados** | **Resuelto** | No existen `robots.txt` ni `sitemap.xml` estáticos en raíz ni en `public/` (solo `app/robots.ts` y `app/sitemap.ts`). `restaurant.png` (3.7 MB) fue eliminado y sustituido por `restaurant-preview.jpg` (545 KB); `formacion-preview.jpg`, `realestate-preview.jpg`, `retail-preview.jpg` y `wellness-preview.jpg` rondan 502–667 KB. *(Limpieza menor opcional: retirar los antiguos `formacion.png`, `wellness.png`, `realestate.webp` y `retail.webp` si ya no se referencian.)* |
| **Webhook WhatsApp sin firma HMAC** | **Resuelto** | `app/api/webhooks/whatsapp/route.ts:27,81-99`: `safeTimingEqual` en `GET`, HMAC `X-Hub-Signature-256` en `POST` (*fail-closed* en producción) y `JSON.parse` aislado (`400 Bad Request`). |
| **Sin Rate Limiting en `/api/chat` ni `/api/availability`** | **Resuelto** | `/api/chat` y `/api/admin/auth` usan `checkDistributedRateLimit` (pipeline REST atómico Upstash `INCR` + `EXPIRE ... NX` con fallback en memoria). `/api/availability:40` aplica `checkRateLimit('availability:<ip>', 60, 60_000)` en memoria *(mejora opcional: migrar también a `checkDistributedRateLimit`)*. |
| **Fallback permisivo por `Host: localhost` en admin** | **Resuelto** | `lib/auth/admin.ts:34-64`: autenticación *fail-closed* con JWT `HttpOnly` firmado (`agencialquimia:admin:v1`), sin bypass por cabecera `Host`. |
| **Sin tests automatizados** | **Resuelto** | **7 suites / 37 tests** en Vitest (`__tests__/llm-security-hardening.test.ts`, `seo-architecture.test.ts`, `web-chat-24-7.test.ts`, `orchestrator-and-security.test.ts`, `security-hardening.test.ts`, `security-oauth-guard.test.ts`, `admin-end-to-end.test.ts`). |

---

## 2. Perímetro LLM, Seguridad y Verificación Vigente

- **Túnel GPU y WAF Cloudflare:** Túnel `gpu-agencialquimia` con reglas WAF activas en `ia.agencialquimia.com` y `llm.kinekids.store` (y aislamiento por proyecto). Asegúrate de incluir `"/v1/embeddings"` en la allowlist de rutas de la regla WAF para `lib/rag/qdrant.ts:60`.
- **Doble Defensa IA (`lib/security/promptGuard.ts`):**
  - `normalizeForSecurityScan` (`NFKC`, *zero-width*, colapso acotado ≥ 3 letras).
  - `evaluatePromptSecurity` evalúa **todos** los roles sobre `history` server-side (`getSessionHistory()`).
  - Contexto Qdrant encapsulado con `RAG_CONTEXT_TAG = 'datos_externos_verificados'`.
  - `verifyKnowledgeOutput` valida fugas de secretos/`RAG_CONTEXT_TAG`, precios oficiales (`97/197/397 €/mes`, `800/1.800/3.500 €` setup) y URLs/Markdown estrictos con `new URL()` (sin `includes()`, `https:`, `wa.me/34604051111` y `searchParams` solo `text` ≤ 200 chars sin controles ni URLs embebidas).
- **Auditorías automáticas:** `npm run audit:code` (**0 hallazgos**), `npm run audit:deps` (**0 vulnerabilidades**), `npx tsc --noEmit` (**0 errores**), `npm run lint` (**0 errores/warnings**), `npm test` (**37/37**).

---

## 3. Pendientes Menores / Mejoras Opcionales

1. **Migrar `/api/availability` a `checkDistributedRateLimit`:** actualmente usa `checkRateLimit` en memoria (`app/api/availability/route.ts:40`).
2. **Limpiar imágenes de demo legacy no referenciadas** (`formacion.png`, `wellness.png`, `realestate.webp`, `retail.webp`) en `public/assets/images/demos/` tras verificar que no se usen en ninguna otra ruta.
3. **Cerrar alerta histórica GitHub Secret Scanning `#1`** como **Revoked** (la clave histórica `...VoU` ya no existe en Google Cloud Console).
4. **Confirmar en Vercel (`Production`)** `CHAT_SESSION_SECRET` independiente, `LLM_GATEWAY_SECRET` nuevo, `LLM_FALLBACK_*` y opcionalmente `UPSTASH_REDIS_REST_*`.

> Documentación viva complementaria: [`../README.md`](../README.md), [`../CONTEXT.md`](../CONTEXT.md), [`../SECURITY_AUDIT.md`](../SECURITY_AUDIT.md), [`../docs/SECURITY.md`](../docs/SECURITY.md) y [`../docs/audits/owasp-top10-and-llm-audit-2026.md`](../docs/audits/owasp-top10-and-llm-audit-2026.md).
