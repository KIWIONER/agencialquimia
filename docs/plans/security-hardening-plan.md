# Implementation Plan: Endurecimiento de Seguridad (OWASP Top 10 & OWASP LLM Top 10)

> **Nivel de Complejidad (Code Refinement Suite):** **Nivel 3–4 (Seguridad Transversal Web/API + Protección de Infraestructura LLM)**
> **Objetivo:** Remediar los hallazgos detectados en la auditoría OWASP Top 10 y OWASP LLM Top 10 sin romper la experiencia de usuario ni introducir dependencias externas de pago.

---

## 1. PACK 1: ARCHITECT — Comparativa ToT y Panel de 3 Expertos

### Árbol de Pensamiento (Tree of Thoughts — 3 Alternativas)

| Opción | Enfoque | Ventajas | Riesgos / Costes | Decisión |
| :--- | :--- | :--- | :--- | :--- |
| **A. Solo reglas en Cloudflare WAF** | Delegar cabeceras y bloqueo en el dashboard de Cloudflare. | Cero cambios en repo. | No versionado en Git, no protege `localhost`/Vercel directo, ni impide bypass de `POST /api/chat` cuando el chat está pausado. | ❌ Insuficiente |
| **B. Endurecimiento en Código + Header Gateway para WAF** | Cabeceras HTTP en `next.config.mjs`, `timingSafeEqual` en auth, bloqueo server-side de `/api/chat` si `chat_enabled=false`, y helper único `buildOllamaHeaders` con `LLM_GATEWAY_SECRET`. | Defensa en profundidad (código + WAF), 0 € de coste, 100% testeable en Vitest. | Requiere añadir `LLM_GATEWAY_SECRET` en Vercel y en la regla WAF de Cloudflare cuando el usuario quiera activar el bloqueo del túnel. | ✅ **Elegida** |
| **C. Migrar Rate Limit a Redis (Upstash)** | Sustituir `lib/security/rateLimit.ts` por Redis distribuido. | Rate limit global exacto entre lambdas de Vercel. | Introduce dependencia y credenciales nuevas no solicitadas ahora mismo. | ⏳ Opcional futura |

### Revisión de los 3 Expertos + Threat Modeling
* **UX/UI:** Las cabeceras (`X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`) no afectan al renderizado normal ni a las fuentes/imágenes de la landing o `/admin`. Si un usuario intenta usar un chat desactivado, recibe un mensaje claro con enlace alternativo a WhatsApp.
* **Dev Lead:** Centralizar la construcción de cabeceras hacia Ollama en un único helper (`lib/llm/headers.ts`) para evitar duplicación entre `lib/knowledge/agencialquimia.ts`, `lib/rag/qdrant.ts`, `app/api/admin/prospecting/search/route.ts` y `app/api/admin/health/route.ts`.
* **Sec Specialist:**
  * *A01 / A07:* Eliminar comparación con `===` en `lib/auth/admin.ts` usando `crypto.timingSafeEqual`.
  * *A04:* Bloquear `POST /api/chat` en servidor (`403`) si `chat_enabled` es `false` en `system_settings`.
  * *A05:* Añadir cabeceras de endurecimiento HTTP en `next.config.mjs`.
  * *LLM04 (Model DoS):* Inyectar `X-Alquimia-Gateway-Key` desde `LLM_GATEWAY_SECRET` para autenticar el tráfico Vercel → Cloudflare Tunnel → Ollama.

---

## 2. PACK 2: PLANNER — Cambios Técnicos por Archivo

1. **[next.config.mjs](file:///c:/Proyectos/agencialquimia/next.config.mjs)**
   - Añadir `async headers()` aplicando a `/(.*)`:
     - `X-Frame-Options: DENY`
     - `X-Content-Type-Options: nosniff`
     - `Referrer-Policy: strict-origin-when-cross-origin`
     - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
     - `X-DNS-Prefetch-Control: on`
2. **[lib/auth/admin.ts](file:///c:/Proyectos/agencialquimia/lib/auth/admin.ts)**
   - Implementar `safeTokenEquals(provided, expected)` usando `crypto.timingSafeEqual` (validando longitud previa) tanto para `x-admin-token` como para la cookie `agencialquimia_admin_token`.
3. **[app/api/chat/route.ts](file:///c:/Proyectos/agencialquimia/app/api/chat/route.ts)**
   - Consultar `getSystemSettings()` al inicio de `POST /api/chat` (después del rate-limit).
   - Si `!settings.chat_enabled`, devolver HTTP `403` con `error: 'CHAT_DISABLED'`, mensaje informativo (`settings.maintenance_message`) y `fallbackUrl: WHATSAPP_FALLBACK_URL`.
4. **`lib/llm/headers.ts` (nuevo helper compartido)**
   - Exportar `buildOllamaHeaders(apiKey?: string): Record<string, string>`:
     - Incluye `'Content-Type': 'application/json'`.
     - Añade `Authorization: Bearer ${apiKey}` si existe `apiKey`.
     - Añade `'X-Alquimia-Gateway-Key': gatewaySecret` si `process.env.LLM_GATEWAY_SECRET` está definido.
   - Reemplazar la construcción manual de headers en:
     - [lib/knowledge/agencialquimia.ts](file:///c:/Proyectos/agencialquimia/lib/knowledge/agencialquimia.ts)
     - [lib/rag/qdrant.ts](file:///c:/Proyectos/agencialquimia/lib/rag/qdrant.ts)
     - [app/api/admin/prospecting/search/route.ts](file:///c:/Proyectos/agencialquimia/app/api/admin/prospecting/search/route.ts)
     - [app/api/admin/health/route.ts](file:///c:/Proyectos/agencialquimia/app/api/admin/health/route.ts)
5. **[.env.example](file:///c:/Proyectos/agencialquimia/.env.example)**
   - Documentar `LLM_GATEWAY_SECRET=` como variable opcional recomendada para proteger el túnel hacia Ollama con Cloudflare WAF.

---

## 3. Estrategia de Pruebas y Edge Cases Críticos (Regla Diseño 3)

Crear `__tests__/security-hardening.test.ts` validando:
1. **Auth Admin (`timingSafeEqual` + Default-Deny):**
   - Rechaza tokens vacíos, de distinta longitud o parcialmente iguales tanto en cabecera como en cookie.
   - En `NODE_ENV === 'production'` sin `ADMIN_ACCESS_TOKEN`, deniega incluso desde `localhost`.
2. **Bloqueo Server-Side de `/api/chat` (`Default-Deny`):**
   - Con `chat_enabled: false`, `POST /api/chat` devuelve HTTP `403` (`CHAT_DISABLED`) aunque se envíe un payload válido por `curl`.
   - Con `chat_enabled: true` y mensaje > `800` chars, devuelve `400` (`MESSAGE_TOO_LONG`).
3. **Gateway Header Ollama:**
   - `buildOllamaHeaders` omite `X-Alquimia-Gateway-Key` si no hay secreto y lo incluye exactamente cuando `LLM_GATEWAY_SECRET` está configurado.

---

## 4. 🗺️ Mapa de Trabajo por Fases (Roadmap)

- [x] **Fase 1 — Cabeceras HTTP (`next.config.mjs`):** Configurar `headers()` con protección anti-clickjacking, `nosniff`, `Referrer-Policy` y `Permissions-Policy`.
- [x] **Fase 2 — Auth Timing-Safe (`lib/auth/admin.ts`):** Sustituir comparación `===` por `crypto.timingSafeEqual` en cabecera y cookie admin.
- [x] **Fase 3 — Bloqueo Server-Side del Chat (`app/api/chat/route.ts`):** Validar `chat_enabled` en servidor devolviendo `403` si está pausado.
- [x] **Fase 4 — Protección Túnel LLM (`lib/llm/headers.ts` y callers):** Centralizar `buildOllamaHeaders` con `LLM_GATEWAY_SECRET` en `agencialquimia.ts`, `qdrant.ts`, `search/route.ts`, `health/route.ts` y documentarlo en `.env.example`.
- [x] **Fase 5 — Tests & Auditoría (`__tests__/security-hardening.test.ts`):** Ejecutar `npx tsc --noEmit`, `npm run lint` y `npm test` y detenerse antes de `git push` para pedir confirmación.

---

## 5. ⚙️ Métodos Aplicados (Code Refinement Suite)

- **PACK 1 (`ARCHITECT`):** Aplicado mediante **Tree of Thoughts (ToT)** evaluando WAF-only vs Código + Gateway Header vs Redis, y revisión de **3 Expertos (UX, Dev, Sec)** cubriendo OWASP A01/A04/A05/A07 y LLM04.
- **PACK 2 (`PLANNER`):** Aplicado mediante **Step-Back Prompting** para centralizar la autenticación del túnel LLM en un único helper sin duplicación, y definición explícita de invariantes *default-deny* en `/api/chat` y `/admin`.
- **PACK 3 (`CODER`):** Se aplicará con **Chain of Verification (CoVe)** sobre `next.config.mjs`, `lib/auth/admin.ts` y las llamadas a Ollama, validado por suite dedicada en Vitest + `tsc` + `lint`.
- **PACK 4 (`AUDITOR`):** Se aplicará verificando que no hay regresiones en los tests existentes ni secretos expuestos, deteniéndose antes de cualquier `git push`.
