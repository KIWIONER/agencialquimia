# Política y Arquitectura de Seguridad — AgenciAlquimia

Este documento centraliza el modelo de amenazas, las reglas del WAF de Cloudflare, el contrato criptográfico y los procedimientos de rotación de secretos de **AgenciAlquimia**.

---

## 1. Principios No Negociables

1. **Fail-Closed en Producción:** Ante ausencia o debilidad (< 32 chars) de cualquier secreto crítico (`ADMIN_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, etc.), las rutas deniegan el acceso (`401`/`503`).
2. **Zero Trust en Identidad e Historial:** `sessionId` y `history` enviados en `req.body` se ignoran; el servidor usa exclusivamente la cookie `HttpOnly` firmada y `getSessionHistory()`.
3. **Comparación en Tiempo Constante:** Todo secreto, token o firma HMAC se compara mediante `crypto.timingSafeEqual` (`safeTimingEqual`).
4. **Doble Defensa IA (`Pre-Guard` + `Post-Verifier`):** Ninguna regla de seguridad depende exclusivamente del `systemPrompt`.
5. **Agencia Mínima:** El LLM no ejecuta herramientas de escritura ni borrado en base de datos ni fija precios ni sesiones de pago.

---

## 2. Reglas WAF Independientes en Cloudflare (Túnel Ollama)

Para evitar que una fuga de clave en un proyecto exponga los otros dos o las rutas administrativas de Ollama (`/api/pull`, `/api/delete`, `/api/create`, `/api/push`), configura **3 Custom Rules independientes (acción: *Block*)** en Cloudflare WAF, una por subdominio:

> [!IMPORTANT]
> Incluye **`"/v1/embeddings"`** en la allowlist porque [lib/rag/qdrant.ts](../lib/rag/qdrant.ts) invoca `POST /v1/embeddings`.

### Regla 1 — AgenciAlquimia (`cerebro.agencialquimia.com`)
```text
(http.host eq "cerebro.agencialquimia.com" and (
  http.request.method ne "POST" or
  not (http.request.uri.path in {"/v1/chat/completions" "/api/embeddings" "/v1/embeddings"}) or
  not any(http.request.headers["x-alquimia-gateway-key"][*] eq "<LLM_GATEWAY_SECRET_AGENCIA>")
))
```

### Regla 2 — Frutería Nexus (`llm-fruteria.agencialquimia.com`)
```text
(http.host eq "llm-fruteria.agencialquimia.com" and (
  http.request.method ne "POST" or
  not (http.request.uri.path in {"/v1/chat/completions" "/api/embeddings" "/v1/embeddings"}) or
  not any(http.request.headers["x-alquimia-gateway-key"][*] eq "<LLM_GATEWAY_SECRET_FRUTERIA>")
))
```

### Regla 3 — KineKids (`llm-kinekids.agencialquimia.com`)
```text
(http.host eq "llm-kinekids.agencialquimia.com" and (
  http.request.method ne "POST" or
  not (http.request.uri.path in {"/v1/chat/completions" "/api/embeddings" "/v1/embeddings"}) or
  not any(http.request.headers["x-alquimia-gateway-key"][*] eq "<LLM_GATEWAY_SECRET_KINEKIDS>")
))
```

---

## 3. Criptografía y Separación de Claves

| Variable | Uso | Dominio Derivado | Rotación |
| :--- | :--- | :--- | :--- |
| `ADMIN_ACCESS_TOKEN` | Login `/api/admin/auth` y cabecera `x-admin-token` *break-glass* | N/A (≥ 32 chars) | Generar con `crypto.randomBytes(32).toString('hex')` |
| `ADMIN_JWT_SECRET` | Firma de cookies/JWT admin (8h) | `agencialquimia:admin:v1` | Independiente de `ADMIN_ACCESS_TOKEN` |
| `CHAT_SESSION_SECRET` | Firma de cookie `HttpOnly` del chat web (24h) | `agencialquimia:chat:v1` | Independiente de secretos admin |
| `LLM_GATEWAY_SECRET` | Cabecera `X-Alquimia-Gateway-Key` hacia Cloudflare WAF | N/A | **Distinto por proyecto y entorno** |
| `CF_ACCESS_CLIENT_ID` / `SECRET` | Opcional: Cloudflare Access Service Tokens | N/A | Independiente por proyecto |
| `WHATSAPP_APP_SECRET` | Verificación HMAC `X-Hub-Signature-256` en webhooks Meta | N/A | Desde Meta Developers |

### Comando para generar secretos nuevos (PowerShell / Node.js)
```powershell
node -e "['AGENCIA','FRUTERIA','KINEKIDS'].forEach(p => console.log('LLM_GATEWAY_SECRET_' + p + '=' + require('crypto').randomBytes(32).toString('hex')))"
```

---

## 4. Contrato de Defensa IA (`lib/security/promptGuard.ts`)

1. **`normalizeForSecurityScan(text)`:** Aplica `NFKC`, elimina caracteres invisibles (`\u200B-\u200F\uFEFF`) y colapsa únicamente secuencias de **≥ 3 letras individuales consecutivas separadas por espacios** (evitando falsos positivos en español y acrónimos como `IA`, `UE`, `RGPD`).
2. **`evaluatePromptSecurity(message, history)`:** Escanea el mensaje actual y **todos los roles** (`user` y `assistant`) de los últimos 6 turnos del historial server-side.
3. **Delimitación RAG (`RAG_CONTEXT_TAG = 'datos_externos_verificados'`):** Encapsula los chunks de Qdrant y se reutiliza en `PROMPT_LEAK_MARKERS`.
4. **`verifyKnowledgeOutput(reply)`:**
   - Bloquea marcadores de prompt, `RAG_CONTEXT_TAG`, `X-Alquimia-Gateway-Key`, `LLM_GATEWAY_SECRET` y `CF_ACCESS_CLIENT_SECRET`.
   - Extrae URLs sueltas y enlaces Markdown `[texto](url)`, los parsea con `new URL()` (sin `includes()`), exige `protocol === 'https:'` y coincidencia exacta en `ALLOWED_OUTPUT_HOSTS`.
   - Para `wa.me`, exige `pathname === '/34604051111'` y en `searchParams` permite únicamente `text` (≤ 200 chars, sin caracteres de control ni URLs embebidas).
   - Valida tarifas mensuales (`97 / 197 / 397 €/mes`) y setups (`800 / 1.800 / 3.500 €`).
5. **`redactPii(text)`:** Redacta emails, DNI/NIE y secuencias de tarjeta antes de registrar eventos en telemetría.

---

## 5. Cabeceras HTTP y CSP (`next.config.mjs`)

- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (en producción)
- `Content-Security-Policy`: `connect-src 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, sin `'unsafe-eval'` en producción.
- `poweredByHeader: false`, `productionBrowserSourceMaps: false` y `removeConsole` (preservando `error`/`warn`).
