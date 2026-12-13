# AGENTS.md — Reglas Oficiales del Proyecto AgenciAlquimia

> Este archivo centraliza las reglas obligatorias para cualquier agente de IA o desarrollador que trabaje en `c:\Proyectos\agencialquimia`. Antigravity lo descubre y carga automáticamente desde la raíz del repositorio.

---

## 1. Identidad y Stack Real del Proyecto

- **Negocio:** **AgenciAlquimia** (`https://agencialquimia.com`) — Agencia de automatización e Inteligencia Artificial para pymes en Santiago de Compostela, Galicia y toda España.
- **Fundador:** Matías Idiart Viera (`AI Engineer & Full-Stack Developer`).
- **Stack:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4, MongoDB, Qdrant Cloud (RAG), Orquestador nativo (`lib/agent/orchestrator.ts`), WhatsApp API (`lib/whatsapp.ts`), Vitest (`__tests__/`).

### Fuentes de Verdad (No duplicar ni desincronizar)
- **Catálogo de servicios, planes y transparencia:** `lib/content/servicios.ts` y `servicios/*.md`
- **Base de conocimiento IA / RAG:** `lib/knowledge/agencialquimia.ts`
- **Estrategias SEO / GEO:** `ranking-strategies/*.md`
- **Planes de seguridad y auditorías:** `docs/plans/` y `docs/audits/`

---

## 2. Reglas de Código, UI y SEO

1. **TypeScript estricto:** Prohibido usar `any` sin tipado. Mantener interfaces explícitas en `types/`.
2. **Server Components primero:** Las páginas nuevas en `app/` deben ser Server Components para exportar `metadata` con `constructMetadata()` (`lib/metadata.ts`). Aislar la interactividad en islas `'use client'` (ej. `components/ClientPageShell.tsx`).
3. **Sistema Visual y Accesibilidad:**
   - Tema oscuro `#0b0d10` / `#161a22`, acentos esmeralda (`#10b981`), fuentes `Space Grotesk` e `Inter`.
   - Cumplir **WCAG 2.1 AA** (contraste > 4.5:1, navegación por teclado, `aria-label`, `aria-live="polite"` en chat).
4. **Idioma y Copy:** Todo texto visible al usuario, CTAs y metadatos van en español claro, directo y sin tecnicismos innecesarios.
5. **Documentación en código:** Incluir cabecera JSDoc explicativa en archivos nuevos o editados, preservando comentarios existentes no relacionados con el cambio.

---

## 3. Reglas Inviolables de Seguridad (OWASP Top 10 & OWASP LLM Top 10)

1. **Zero Trust en Inputs e Identidades:**
   - Las identidades de sesión (`sessionKey`, `customer_id`, `role`, `scopes`) deben venir de **tokens firmados en servidor**, nunca de campos planos en `req.body`.
   - Validar toda entrada HTTP en `/api/*` con esquemas estrictos que rechacen campos inesperados.
2. **Fail-Closed en Producción:**
   - Si falta un secreto o variable crítica (`ADMIN_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, etc.) en `NODE_ENV === 'production'`, denegar la petición (`401`/`503`). Prohibido hacer `return` silencioso.
   - Comparar tokens/secretos siempre con `crypto.timingSafeEqual`.
3. **Doble Defensa en IA (Pre-Guard + Post-Verifier):**
   - Prohibido depender únicamente de una frase en el `systemPrompt` para frenar *prompt injection*.
   - Aplicar filtro/guardrail determinista **antes** del LLM y verificador **después** de la respuesta (validando tarifas oficiales `97€ / 197€ / 397€`, horarios y disponibilidad real).
4. **Secretos:** Nunca exponer claves, tokens o credenciales en componentes cliente ni en el repositorio.
5. **Auditorías OWASP Exhaustivas:**
   - Cuando el usuario solicite una auditoría **OWASP Top 10** u **OWASP LLM Top 10**, es obligatorio evaluar **explícitamente los 10 puntos de cada estándar (`A01..A10` y `LLM01..LLM10`)** uno por uno con evidencia de archivo y línea (`Cubierto / Brecha / No aplica`), sin omitir categorías ni priorizar parches "fáciles" que dejen brechas abiertas.

---

## 4. Ciclo de Trabajo y Validación (`code-refinement-suite`)

- Seguir obligatoriamente el flujo de `SKILLS/code-refinement-suite/SKILL.md` según el nivel de complejidad (Niveles 1–5: `PACK 1 Architect` → `PACK 2 Planner` → `PACK 3 Coder` → `PACK 4 Auditor`).
- Todo `implementation-plan.md` debe incluir `## 🗺️ Mapa de Trabajo por Fases (Roadmap)` con checkboxes `- [ ]` y `## ⚙️ Métodos Aplicados (Code Refinement Suite)`.
- **Validación obligatoria antes de dar por cerrada cualquier tarea de código:**
  - `npx tsc --noEmit`
  - `npm run lint`
  - `npm test` (`vitest run`)
- **Regla Inviolable de Git:** **NUNCA** ejecutar `git push` de forma automática sin consentimiento explícito del usuario.
