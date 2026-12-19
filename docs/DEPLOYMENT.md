# Guía de Despliegue, Entornos y SEO Operativo — AgenciAlquimia

Procedimiento completo para levantar el proyecto en local, desplegar en **Vercel**, configurar **Cloudflare WAF** y mantener la indexación en **Google Search Console**.

---

## 1. Desarrollo Local

```powershell
# 1. Instalar dependencias
npm install

# 2. Crear .env.local desde la plantilla oficial
Copy-Item .env.example .env.local   # Linux/macOS: cp .env.example .env.local

# 3. Arrancar servidor de desarrollo
npm run dev
```
Abre [http://localhost:3000](http://localhost:3000). Sin credenciales externas, la app arranca usando fallback en memoria y respuestas léxicas deterministas.

> [!TIP]
> Si ejecutas `npm run build` mientras `npm run dev` está abierto y aparece `Cannot find module './XXXX.js'`, detén `npm run dev`, ejecuta `Remove-Item -Recurse -Force .next` y vuelve a arrancarlo.

---

## 2. Pipeline de Validación Pre-Release

Ejecuta siempre antes de fusionar a `main` o desplegar:

```bash
npx tsc --noEmit
npm run lint
npm test
npm run audit:all
npm run build
```

---

## 3. Despliegue en Vercel

### A. Vercel CLI
```powershell
npx vercel login     # solo la primera vez
npx vercel link      # enlaza con el proyecto "agencialquimia" (solo la primera vez)
npx vercel --prod    # despliega a producción
```

### B. Integración GitHub
Cada push o merge a `main` dispara el build de producción en Vercel. Si necesitas forzar un redeploy manual: **Vercel Dashboard → `agencialquimia` → Deployments → `⋯` → Redeploy**.

### C. Dominio Canónico (`308 Permanent Redirect`)
En **Vercel → Project Settings → Domains**, verificar que:
- `agencialquimia.com` es el dominio principal (`verified: true`).
- `www.agencialquimia.com` redirige con **`308 Permanent Redirect`** hacia `agencialquimia.com` (alineado con `metadataBase` y `app/sitemap.ts`).

---

## 4. Checklist de Variables de Entorno en Vercel (`Production`)

Configurar secretos **distintos** para `Production` y `Preview` (y distintos por proyecto: `agencialquimia`, `fruterianexus`, `kinekids`):

- **Obligatorias de seguridad:** `ADMIN_ACCESS_TOKEN`, `ADMIN_JWT_SECRET`, `CHAT_SESSION_SECRET` (3 claves independientes ≥ 32 chars).
- **Persistencia & RAG:** `MONGODB_URI`, `MONGODB_DB_NAME`, `QDRANT_URL`, `QDRANT_API_KEY`, `QDRANT_COLLECTION`.
- **LLM Principal (Túnel Cloudflare):** `LLM_PROVIDER=ollama`, `LLM_BASE_URL=https://cerebro.agencialquimia.com` *(sin `/v1`)*, `LLM_MODEL`, `LLM_EMBEDDING_MODEL`, `LLM_TIMEOUT_MS=5000`, `LLM_GATEWAY_SECRET`.
- **Opcional Cloudflare Access:** `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`.
- **Fallback Cloud (recomendado activo en prod):** `LLM_FALLBACK_PROVIDER`, `LLM_FALLBACK_API_KEY`, `LLM_FALLBACK_MODEL`.
- **Rate Limiting Distribuido (recomendado en prod):** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
- **WhatsApp Meta Cloud API:** `WHATSAPP_PROVIDER=meta`, `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_ADMIN_PHONE`.
- **Prospector local:** `GOOGLE_PLACES_API_KEY` *(restringida en Google Cloud Console, nunca en código)*.

---

## 5. Checklist Post-Deploy SEO & GEO

1. Verificar `200 OK` en `/`, `/servicios`, `/servicios/clinicas`, `/servicios/restaurantes`, `/servicios/comercios`, `/casos-de-exito`, `/blog`, `/llms.txt`, `/llms-full.txt`, `/sitemap.xml` y `/robots.txt`.
2. Verificar `404` real en `/servicios/ruta-inexistente` (`dynamicParams = false`).
3. Validar JSON-LD en **Google Rich Results Test** y tarjetas OG en **LinkedIn Post Inspector**.
4. Reenviar `https://agencialquimia.com/sitemap.xml` en **Google Search Console → Sitemaps**.
5. Confirmar que el subdominio antiguo `mercadolagaliciana.agencialquimia.com` está dado de baja y retirado en GSC.
