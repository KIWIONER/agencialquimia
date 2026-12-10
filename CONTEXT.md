# CONTEXT.md — Contexto Global de AgenciAlquimia

Documento de referencia técnica y operativa del repositorio **AgenciAlquimia**. Centraliza el propósito, stack, arquitectura, comandos de validación, invariantes y estado actual del proyecto.

---

## 1. Identidad y Propósito del Proyecto

**AgenciAlquimia** es la plataforma web corporativa y de captación de leads para una agencia de automatización con Inteligencia Artificial orientada a pymes y negocios locales en **Santiago de Compostela (Galicia)**.  
El sistema opera en **Next.js App Router** con una landing page comercial en tema oscuro, un **orquestador conversacional determinista nativo** conectado a **WhatsApp** y **Supabase** (reemplazando a n8n), y un panel administrativo (`/admin`) con **calendario profesional de consultorías**.  
Su objetivo principal es maximizar la conversión de visitantes en consultorías confirmadas mediante demos interactivas por sector, atención IA 24/7 en Web y WhatsApp sin solapamiento de citas, doble confirmación WhatsApp y rendimiento WPO/SEO optimizado.

---

## 2. Stack Tecnológico y Entorno

| Capa / Componente | Tecnología y Versión Exacta | Detalles / Configuración |
| :--- | :--- | :--- |
| **Runtime** | Node.js `v22.22.0` | Entorno de ejecución y build |
| **Framework Core** | Next.js `15.5.22` (`^15.1.6` en `package.json`) | App Router, compilación SWC, compresión activa (`next.config.mjs`) |
| **Biblioteca UI** | React `19.0.0` (`react`, `react-dom`) | `reactStrictMode: true` |
| **Lenguaje** | TypeScript `5.7.3` | `strict: true` en `tsconfig.json`, alias `@/*` |
| **Estilos e Iconos** | Tailwind CSS `4.0.0` (`@tailwindcss/postcss`), PostCSS `8.5.1`, Lucide React `0.474.0` | Tokens corporativos en `app/globals.css` |
| **Agente IA & WhatsApp** | Orquestador determinista nativo + Meta/Evolution API + LLM (`gemini`/`openai`) | `lib/agent/orchestrator.ts`, `lib/whatsapp.ts`, `app/api/webhooks/whatsapp/route.ts` |
| **Base de Datos / Agenda** | `@supabase/supabase-js` `^2.48.1` (PostgreSQL) | `lib/supabase/server.ts`, `supabase/migrations/001_consultancies_and_chat.sql` |
| **Tipografía y SEO** | `next/font/google` (*Space Grotesk* e *Inter*), `Metadata API` | Preload WPO, `JsonLd` Schema.org `LocalBusiness`, `robots.ts`, `sitemap.ts` |
| **Infraestructura / Web** | `.env.local` / `.env.example`, `nginx.conf` | Cache inmutable de 1 año en Nginx para `/assets`, `/images`, `/fonts`, `/videos` |

---

## 3. Mapa de Arquitectura y Directorios Críticos

Para evitar duplicidades o editar la capa incorrecta, cada responsabilidad vive en un directorio definido:

- `app/page.tsx`: Landing page principal (`/`). Compone las secciones comerciales y despacha el evento global `open-ai-chat` para abrir el chat desde CTAs.
- `app/layout.tsx`: Root Layout. Configura fuentes WPO (`preload: true`, `display: 'swap'`), `preconnect`/`dns-prefetch`, metadatos globales y `<JsonLd />`.
- `app/globals.css`: Estilos globales, tokens de TailwindCSS v4 y utilidades de tema oscuro (`#0b0d10`, `glass-card-dark`).
- `app/api/chat/route.ts`: Endpoint del chat web (`POST /api/chat`) conectado al orquestador determinista nativo (`handleIncomingMessage`).
- `app/api/webhooks/whatsapp/route.ts`: Webhook bidireccional (`GET`/`POST`) para Meta Cloud API y Evolution API conectado al mismo orquestador.
- `app/api/availability/route.ts` y `app/api/appointments/route.ts`: API REST de disponibilidad sin colisiones y CRUD del calendario administrativo.
- `app/admin/page.tsx` y `components/admin/CalendarView.tsx`: Panel de administración (`/admin`) con calendario mensual/diario de consultorías, bloqueo de fechas y retorno rápido a la web oficial (`/`).
- `lib/agent/orchestrator.ts`, `lib/knowledge/agencialquimia.ts`, `lib/whatsapp.ts`: Máquina de estados determinista, base de conocimiento y doble notificación WhatsApp (cliente + equipo).
- `lib/calendar/availability.ts`, `lib/calendar/bookings.ts`, `lib/supabase/server.ts`: Motor de franjas libres (`Europe/Madrid`) y reservas atómicas en Supabase.
- `supabase/migrations/001_consultancies_and_chat.sql`: Esquema PostgreSQL con índice único parcial anti-solapamientos (`idx_unique_active_slot`).
- `app/aviso-legal/page.tsx` y `app/politica-de-privacidad/page.tsx`: Páginas legales corporativas.
- `app/robots.ts` y `app/sitemap.ts`: Generadores dinámicos nativos de `/robots.txt` y `/sitemap.xml`.
- `components/`: Componentes UI de presentación e interacción (`Navbar.tsx`, `Hero.tsx`, `Services.tsx`, `Demos.tsx`, `Pricing.tsx`, `Contact.tsx`, `Footer.tsx`, `ChatWidget.tsx`, `JsonLd.tsx`).
- `lib/metadata.ts`: Helper centralizado `constructMetadata()` para títulos, OpenGraph, Twitter Cards y URLs canónicas.
- `types/chat.ts`: Contratos TypeScript compartidos entre cliente y API (`ChatMessage`, `ChatRequestPayload`, `ChatResponseData`).
- `public/`: Assets estáticos servidos por Next.js (`favicon.*`, `assets/images/`, `assets/fonts/`, `assets/videos/`).
- `audit/AUDIT.md`, `MEMORY/memory-bank.md`, `copilot-instruction.md`, `.github/implementation-plan.md`: Documentación de auditoría, memoria operativa e instrucciones del repositorio.

---

## 4. Comandos Canónicos (Ejecución, Tests y Linting)

Ejecutar desde la raíz `c:\Proyectos\agencialquimia`:

- **Servidor de desarrollo:** `npm run dev` (`next dev`)
- **Chequeo estricto de tipos TypeScript:** `npx tsc --noEmit`
- **Linting:** `npm run lint` (`next lint`)
- **Compilación de producción:** `npm run build` (`next build`; elimina `console.log` en producción vía `next.config.mjs`)
- **Arrancar build de producción local:** `npm run start` (`next start`)

> **Nota sobre testing:** El repositorio no dispone actualmente de suite de tests unitarios o E2E. Toda modificación debe validarse obligatoriamente con `npx tsc --noEmit` y `npm run build` sin errores antes de dar la tarea por terminada.

---

## 5. Invariantes y Guardrails (Reglas Inviolables)

- **Cero secretos en cliente:** `SUPABASE_SERVICE_ROLE_KEY`, `LLM_API_KEY`, `WHATSAPP_API_TOKEN`, `WHATSAPP_VERIFY_TOKEN`, `ADMIN_ACCESS_TOKEN` y los prompts de sistema viven exclusivamente en el servidor (sin prefijo `NEXT_PUBLIC_`).
- **Zero Double-Booking (Cero solapamientos):** Las reservas pasan por `createConsultancyBooking()` y están protegidas en PostgreSQL por el índice único parcial `idx_unique_active_slot` (`appointment_date, start_time WHERE status <> 'cancelled'`).
- **Doble confirmación WhatsApp y resiliencia:** Toda cita confirmada dispara notificación al cliente y a `WHATSAPP_ADMIN_PHONE` (`34604051111`), registrando el resultado en `appointments`. En `/api/chat`, cualquier error inesperado retorna un JSON controlado con `fallbackUrl` a WhatsApp.
- **Tipado estricto (`strict: true`):** Prohibido introducir `any` sin tipar. Los payloads de entrada/salida de API deben definirse en `types/`.
- **Accesibilidad WCAG 2.1 AA y teclado:** Mantener contraste mínimo AA (`text-gray-200`, `text-emerald-300` sobre fondos oscuros) y atributos ARIA explícitos (`aria-label`, `aria-expanded`, `aria-controls`, `aria-live="polite"`, cierre con `Escape` en `ChatWidget`).
- **Integridad de negocio y copy:** Conservar el idioma español de España, el tono comercial orientado a pymes y los datos corporativos auténticos (`+34 604 051 111`, `hola@agencialquimia.com`, Santiago de Compostela).
- **Sin archivos estáticos huérfanos:** No reintroducir HTMLs o subproyectos aislados (`live_site.html`, `_astro/`, `dashboard/`); toda nueva ruta pertenece al App Router en `app/`.

---

## 6. Convenciones de Código y Estilo

- **Extensiones y estructura:** Componentes React funcionales en `.tsx`; lógica, utilidades, rutas API y contratos de tipos en `.ts`.
- **Documentación JSDoc obligatoria:** Todo archivo nuevo o modificado debe incluir un bloque de cabecera JSDoc en español explicando su propósito, además de comentarios descriptivos en funciones y bloques JSX relevantes.
- **TailwindCSS v4 First:** Reutilizar la paleta Dark Charcoal (`#0b0d10`), superficies `glass-card-dark` (`#161a22`) y acentos esmeralda (`#10b981` / `#34d399`) junto a las variables tipográficas `--font-space-grotesk` e `--font-inter`.
- **WPO First:** Evitar `@import` CSS bloqueantes; usar `next/font` con `display: 'swap'` y `preload: true`, y mantener `compress: true` en `next.config.mjs`.

---

## 7. Estado Actual y Próximos Hitos (Vivo)

- **Estado actual:** Migración a Next.js `15.5.22` + React `19` + TypeScript + TailwindCSS v4 completada. Incidencias de [`audit/AUDIT.md`](file:///c:/Proyectos/agencialquimia/audit/AUDIT.md) resueltas y `npx tsc --noEmit` verificado con 0 errores.
- **Pendiente / Próximos hitos:**
  1. Conectar `app/admin/page.tsx` con persistencia real en Supabase (`@supabase/supabase-js`, actualmente usa estado local mockeado).
  2. Implementar autenticación y control de acceso real para la ruta `/admin`.
  3. Añadir cobertura de tests automatizados cuando se incorpore lógica de negocio en servidor o panel administrativo.
