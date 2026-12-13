# AgenciAlquimia

Web corporativa, centralita de atención con Inteligencia Artificial (RAG + Orquestador determinista) y sistema de reservas 24/7 para **AgenciAlquimia** ([agencialquimia.com](https://agencialquimia.com)).

---

## Stack Tecnológico

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript (`strict: true`)
- **Estilos:** Tailwind CSS v4
- **Base de datos y RAG:** MongoDB (citas, leads y sesiones) + Qdrant Cloud (búsqueda vectorial)
- **IA & Orquestación:** Motor nativo (`lib/agent/orchestrator.ts`) compatible con `ollama`, `gemini` y `openai`
- **Mensajería:** WhatsApp Meta Cloud API (`lib/whatsapp.ts`) con verificación HMAC
- **Testing y Calidad:** Vitest (`__tests__/`), ESLint y auditoría de seguridad (`scripts/security-audit.mjs`)

---

## Requisitos Previos

- **Node.js** 20+ (recomendado 22 LTS) y **npm**
- Archivo de variables de entorno `.env.local` (basado en [`.env.example`](.env.example))

> [!NOTE]
> El entorno local puede arrancar y ejecutar los tests sin credenciales externas activas; las integraciones (MongoDB, Qdrant, LLM, WhatsApp) aplican fallbacks seguros o modo memoria en desarrollo.

---

## Cómo Levantar el Proyecto en Local

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar variables de entorno:**
   - En **PowerShell (Windows):**
     ```powershell
     Copy-Item .env.example .env.local
     ```
   - En **Linux / macOS:**
     ```bash
     cp .env.example .env.local
     ```
   Edita `.env.local` con tus credenciales según los módulos que vayas a probar:
   - **MongoDB:** `MONGODB_URI`, `MONGODB_DB_NAME`
   - **Qdrant Cloud:** `QDRANT_URL`, `QDRANT_API_KEY`, `QDRANT_COLLECTION`
   - **Proveedor LLM:** `LLM_PROVIDER` (`ollama` | `gemini` | `openai`), `LLM_BASE_URL`, `LLM_MODEL`, `LLM_EMBEDDING_MODEL`, `LLM_API_KEY`, `LLM_GATEWAY_SECRET`
   - **WhatsApp Cloud API:** `WHATSAPP_PROVIDER`, `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_ADMIN_PHONE`
   - **Admin & Maps:** `ADMIN_ACCESS_TOKEN`, `GOOGLE_PLACES_API_KEY`

3. **Iniciar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

---

## Scripts Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo en `localhost:3000` |
| `npm run build` | Genera el build de producción de Next.js |
| `npm run start` | Sirve el build de producción localmente |
| `npm run typecheck` | Comprueba tipos con `tsc --noEmit` |
| `npm run lint` | Ejecuta ESLint (`next lint`) |
| `npm test` | Ejecuta la suite de tests con Vitest (`vitest run`) |
| `npm run audit:all` | Ejecuta auditoría de dependencias y código (`audit:deps` + `audit:code`) |

---

## Cómo Hacer Deploy y Redeploy a Vercel

### Opción 1: Desde la terminal con Vercel CLI

1. **Iniciar sesión y enlazar el proyecto** *(solo la primera vez en tu equipo)*:
   ```powershell
   npx vercel login
   npx vercel link
   ```
   Selecciona la cuenta/equipo y enlaza con el proyecto **`agencialquimia`**.

2. **Desplegar a producción:**
   ```powershell
   npx vercel --prod
   ```

> [!TIP]
> Asegúrate de que todas las variables de [`.env.example`](.env.example) estén cargadas en **Vercel → Project Settings → Environment Variables** para el entorno `Production` (y `Preview` si usas ramas de prueba).

---

### Opción 2: Con GitHub + Dashboard de Vercel

1. **Subir cambios a `main`:**
   ```bash
   git add .
   git commit -m "chore: update"
   git push origin main
   ```
   Si la integración Git de Vercel está conectada, el push disparará automáticamente un nuevo build de producción.

2. **Redeploy manual desde el Dashboard:**
   - Entra en [vercel.com](https://vercel.com) → proyecto **`agencialquimia`** → pestaña **Deployments**.
   - Si no se inició automáticamente, haz clic en **Create Deployment**, selecciona la rama `main` y pulsa **Deploy** (o abre el menú `⋯` del último despliegue → **Redeploy**).
   - Cuando el estado pase a **`Ready`**, los cambios quedarán publicados en `agencialquimia.com`.
