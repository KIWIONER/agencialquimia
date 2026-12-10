# Auditoría Técnica y de Seguridad: AgenciAlquimia

**Fecha:** 10 de diciembre de 2026  
**Repositorio:** `c:\Proyectos\agencialquimia`  
**Stack:** Next.js `15.5.22` (App Router) · React `19.0.0` · TypeScript `5.7.3` · Tailwind CSS `4.0.0`

---

## 1. Arquitectura Actual del Proyecto

El proyecto está unificado bajo **Next.js `15.5.22` (App Router)**, **React `19.0.0`**, **TypeScript `5.7.3` (`strict: true`)** y **Tailwind CSS `4.0.0`**:

- **Capa de Presentación (`app/`, `components/`):** Landing comercial en tema oscuro (`#0b0d10`), páginas legales ([`app/aviso-legal/page.tsx`](../app/aviso-legal/page.tsx), [`app/politica-de-privacidad/page.tsx`](../app/politica-de-privacidad/page.tsx)), widget de chat ([`components/ChatWidget.tsx`](../components/ChatWidget.tsx)) y panel administrativo ([`app/admin/page.tsx`](../app/admin/page.tsx) + [`components/admin/CalendarView.tsx`](../components/admin/CalendarView.tsx)).
- **Capa de Negocio y Agente (`lib/`):**
  - Orquestador determinista por máquina de estados ([`lib/agent/orchestrator.ts`](../lib/agent/orchestrator.ts)) y base de conocimiento ([`lib/knowledge/agencialquimia.ts`](../lib/knowledge/agencialquimia.ts)).
  - Motor de disponibilidad en zona horaria `Europe/Madrid` ([`lib/calendar/availability.ts`](../lib/calendar/availability.ts)) y gestor de reservas ([`lib/calendar/bookings.ts`](../lib/calendar/bookings.ts)).
  - Adaptador WhatsApp para Meta Cloud API y Evolution API ([`lib/whatsapp.ts`](../lib/whatsapp.ts)).
- **Capa API (`app/api/`):** Endpoints para chat web (`/api/chat`), webhook bidireccional de WhatsApp (`/api/webhooks/whatsapp`), disponibilidad (`/api/availability`) y gestión de citas (`/api/appointments`).

---

## 2. Lo que Está Bien

1. **Tipado estricto y cero deuda de migración:** `npx tsc --noEmit` pasa con **0 errores**. Los contratos están centralizados en [`types/chat.ts`](../types/chat.ts) y [`types/appointment.ts`](../types/appointment.ts).
2. **WPO y SEO técnico bien resueltos:**
   - Precarga de fuentes con `next/font/google` (`preload: true`, `display: 'swap'`) y `preconnect` en [`app/layout.tsx`](../app/layout.tsx).
   - Datos estructurados Schema.org `LocalBusiness` en [`components/JsonLd.tsx`](../components/JsonLd.tsx), metadatos centralizados en [`lib/metadata.ts`](../lib/metadata.ts), compresión y `removeConsole` en producción en [`next.config.mjs`](../next.config.mjs), y caché inmutable en [`nginx.conf`](../nginx.conf).
3. **Accesibilidad WCAG 2.1 AA cuidada:** Alto contraste en textos oscuros, `aria-live="polite"`, cierre con `Escape` y restauración de foco en [`components/ChatWidget.tsx`](../components/ChatWidget.tsx), y tarjetas de demos con vista previa 16:9 en [`components/Demos.tsx`](../components/Demos.tsx).
4. **Desacoplamiento de n8n encaminado:** La lógica conversacional de reservas ya no depende de flujos externos opacos sino de una máquina de estados determinista en TypeScript.

---

## 3. Lo que Está Mal (Deuda Técnica e Inconsistencias)

1. **Formulario de contacto simulado (Pérdida silenciosa de leads):**
   - En [`components/Contact.tsx`](../components/Contact.tsx), `handleSubmit` ejecuta únicamente un `setTimeout(..., 1200)` y muestra confirmación de éxito **sin enviar ni guardar el lead** en ninguna API, base de datos ni WhatsApp.
2. **Panel `/admin` parcialmente conectado:**
   - En [`app/admin/page.tsx`](../app/admin/page.tsx), las métricas del Dashboard y la tabla de Prospectos (`leads`) siguen usando datos estáticos de ejemplo (`Carlos Ruiz`, `Lucía Fer`, etc.), y las pestañas `leads`, `trainer` y `settings` no tienen vistas implementadas (muestran la misma vista de Dashboard).
3. **Estado en memoria no compartido ni persistente:**
   - Al no haber base de datos conectada todavía, `memoryAppointments` en [`lib/calendar/bookings.ts`](../lib/calendar/bookings.ts) y `memorySessions` en [`lib/agent/orchestrator.ts`](../lib/agent/orchestrator.ts) viven en memoria de proceso: se pierden al reiniciar, no funcionan en entornos serverless multi-instancia y [`lib/calendar/availability.ts`](../lib/calendar/availability.ts) no lee las reservas guardadas en `memoryAppointments` cuando falta base de datos.
4. **ESLint no configurado (`npm run lint` falla):**
   - Al ejecutar `npm run lint`, Next.js solicita configuración interactiva y sale con código `1`, por lo que no hay linting automático activo en el proyecto.
5. **Inconsistencia en el clasificador de intención (Edge Case):**
   - En [`lib/agent/orchestrator.ts`](../lib/agent/orchestrator.ts), la detección de intención usa expresiones regulares simples (`isBookingIntent`), lo que puede activar la reserva aunque el usuario exprese duda o negación en la misma frase (ej. *"No quiero reservar todavía, solo saber precios"*).
6. **Imágenes pesadas y archivos SEO duplicados en raíz:**
   - En `public/assets/images/demos/`, `restaurant.png` (3.7 MB), `realestate.png` (2.9 MB) y `retail.png` (1.5 MB) son muy pesados; además coexisten `robots.txt` y `sitemap.xml` en la raíz junto a [`app/robots.ts`](../app/robots.ts) y [`app/sitemap.ts`](../app/sitemap.ts).

---

## 4. Auditoría de Seguridad

| Severidad | Hallazgo | Ubicación | Riesgo Real |
| :---: | :--- | :--- | :--- |
| **Alta** | **Webhook de WhatsApp sin verificación criptográfica en `POST`** | [`app/api/webhooks/whatsapp/route.ts`](../app/api/webhooks/whatsapp/route.ts) | Cualquier actor externo que conozca la URL puede inyectar payloads falsos simulando mensajes de clientes y disparar envíos de WhatsApp o reservas ficticias. Falta validar `X-Hub-Signature-256` (Meta) o cabecera secreta (Evolution). |
| **Alta** | **Sin Rate Limiting en `/api/chat` ni `/api/availability`** | [`app/api/chat/route.ts`](../app/api/chat/route.ts) | Un bot puede saturar llamadas al LLM (`LLM_API_KEY`) o crear reservas/sesiones masivas sin límite por IP. |
| **Media** | **Fallback permisivo en `localhost` para `ADMIN_ACCESS_TOKEN`** | [`lib/auth/admin.ts`](../lib/auth/admin.ts) | Si se despliega detrás de un proxy inverso (ej. Nginx) que reenvía `Host: localhost:...` y no se define `ADMIN_ACCESS_TOKEN`, las rutas `/api/appointments` y `/api/availability` quedarían abiertas. |
| **Media** | **UI `/admin` accesible sin login previo** | [`app/admin/page.tsx`](../app/admin/page.tsx) | Aunque el calendario pide token al recibir `401`, la página `/admin` y los datos mockeados son públicos en el bundle cliente. |
| **Baja** | **Sin tests automatizados** | Repositorio completo | No hay suite de tests unitarios ni de integración para validar regresiones en reservas concurrentes o webhooks. |

---

## 5. Nivel de Madurez Actual del Proyecto

El proyecto se encuentra en **~65–70% de madurez hacia producción completa**:
- **Landing corporativa, SEO, diseño y WPO:** **95%** (lista para producción).
- **Motor determinista de citas, chat y WhatsApp:** **70%** (lógica implementada y tipada, pero operando en memoria a falta de conectar base de datos real, credenciales WhatsApp y tests).
- **Panel administrativo (`/admin`) y captación completa:** **45%** (el calendario funciona contra la API, pero el formulario de contacto público es mock y las pestañas de leads/configuración/autenticación no están cerradas).

---

## 6. Correcciones y Funciones Priorizadas a Agregar

1. **Prioridad Crítica (Seguridad y Pérdida de Datos):**
   - Conectar [`components/Contact.tsx`](../components/Contact.tsx) a una API Route real (`POST /api/leads`) que guarde el lead en base de datos y notifique por WhatsApp al equipo.
   - Validar firma `X-Hub-Signature-256` (o token secreto) en `POST /api/webhooks/whatsapp` y eliminar el bypass por `host` en [`lib/auth/admin.ts`](../lib/auth/admin.ts) en producción (`NODE_ENV === 'production'`).
   - Añadir *rate limiting* básico en `/api/chat` y `/api/availability`.
2. **Prioridad Alta (Persistencia NoSQL + Qdrant):**
   - Reemplazar el almacenamiento temporal y Supabase por **MongoDB** (citas con índice único anti-solapamientos, leads del formulario, bloqueos y sesiones) + **Qdrant** (RAG semántico sobre conocimiento de AgenciAlquimia).
   - Endurecer el clasificador de intención en [`lib/agent/orchestrator.ts`](../lib/agent/orchestrator.ts) aplicando la regla *Default-Deny* de `code-refinement-suite` (evaluar el mensaje completo ante negaciones o cambios de tema).
3. **Prioridad Media (Calidad, WPO y Admin):**
   - Configurar ESLint (`eslint.config.mjs`) para que `npm run lint` pase sin intervención manual y añadir tests con Vitest para reservas concurrentes y webhook.
   - Comprimir/convertir a `.webp` las imágenes pesadas en `public/assets/images/demos/` (`restaurant.png`, `realestate.png`, `retail.png`) y limpiar los `robots.txt`/`sitemap.xml` estáticos redundantes de la raíz.
   - Implementar las vistas reales de **Prospectos (Leads)** y **Configuración de horarios** en [`app/admin/page.tsx`](../app/admin/page.tsx).
