# Implementation Plan: Diseño Responsivo Móvil & Chat Estilo WhatsApp

> **Nivel de Complejidad (Code Refinement Suite):** **Nivel 2–3 (UX Mobile-First + Integración con `visualViewport` para Teclado Móvil)**
> **Objetivo:** Eliminar los desbordamientos y problemas de usabilidad en pantallas móviles (`360px–430px`) tanto en la web pública como en `/admin`, y transformar el `ChatWidget` en móvil en una experiencia a pantalla completa estilo WhatsApp que se adapta al teclado virtual sin solapamientos ni auto-zoom en iOS/Android.

---

## 1. PACK 1: ARCHITECT — Comparativa ToT y Panel de 3 Expertos

### Árbol de Pensamiento (Tree of Thoughts — 3 Alternativas para el Chat Móvil)

| Opción | Enfoque | Ventajas | Riesgos / Costes | Decisión |
| :--- | :--- | :--- | :--- | :--- |
| **A. Solo CSS `100dvh`** | Usar `h-[100dvh]` en un modal flotante. | Cero JS extra. | En iOS Safari y ciertos WebViews Android, `100dvh` no siempre sigue el desplazamiento real del teclado virtual al hacer focus, ocultando la cabecera o el input. | ❌ Parcial |
| **B. Modal Full-Screen en `< sm` + `window.visualViewport` + Safe Areas** | En móvil (`< 640px`), el chat pasa a `fixed inset-0` estilo WhatsApp; escucha `visualViewport.resize/scroll` para ajustar su `height` y `top` exactos al área visible sobre el teclado, con input `16px` (`text-base`) y `pb-[env(safe-area-inset-bottom)]`. En desktop (`>= 640px`) mantiene el widget flotante actual. | Experiencia nativa tipo WhatsApp, cero auto-zoom en iOS, cabecera siempre fija arriba, mensajes con scroll automático e input pegado justo encima del teclado. | Requiere ~25 líneas de hook/effect en `ChatWidget.tsx`. | ✅ **Elegida** |
| **C. Abrir siempre una página `/chat` separada** | Redirigir a otra ruta en móvil. | Teclado nativo simple. | Rompe la navegación en la landing y pierde el contexto visual de los planes/demos. | ❌ Descartada |

### Revisión de los 3 Expertos
* **UX/UI:**
  * En móvil, ocultar el botón flotante del bot mientras el chat esté abierto (`isOpen ? 'hidden sm:flex' : 'flex'`) para que no tape la zona de envío estilo WhatsApp.
  * Usar `text-base` (`16px`) en el `<input>` del chat en móvil para evitar que iOS Safari haga zoom automático al tocar el campo de texto.
  * En `/admin`, reemplazar el sidebar vertical permanente en `< md` por una barra superior compacta con botón de menú desplegable para que el contenido (Calendario, Prospector, Leads) aparezca arriba desde el primer píxel.
* **Dev Lead:**
  * Restringir `html { font-size: 18px; }` a `@media (min-width: 640px)` y usar `16px` en `< 640px`, preservando la legibilidad ampliada en desktop/tablet sin romper rejillas estrechas (`grid-cols-2` / `grid-cols-7`) en `360px`.
  * Mantener los cambios CSS/JSX encapsulados por componente sin alterar lógica de negocio ni APIs.
* **Sec Specialist:**
  * Sin cambios en superficie de ataque; las cabeceras de seguridad y límites del chat se mantienen intactos.

---

## 2. PACK 2: PLANNER — Cambios Técnicos por Archivo

1. **[components/ChatWidget.tsx](file:///c:/Proyectos/agencialquimia/components/ChatWidget.tsx)**
   - Añadir estado `viewportStyle` controlado por `window.visualViewport` únicamente en móvil (`window.innerWidth < 640`) cuando `isOpen` es `true`, ajustando `height` y `top` en tiempo real al abrirse/cerrarse el teclado virtual y disparando `scrollToBottom()`.
   - En `< sm`: layout `fixed inset-0 rounded-none` estilo WhatsApp (cabecera fija, lista de mensajes flexible con fondo oscuro limpio, burbujas compactas y barra inferior fija con `pb-[max(0.75rem,env(safe-area-inset-bottom))]` + `text-base sm:text-sm` en el input).
   - En `>= sm`: conserva `sm:inset-auto sm:bottom-24 sm:right-6 sm:w-[400px] sm:h-[540px] sm:max-h-[80vh] sm:rounded-3xl`.
   - Ocultar el botón disparador en móvil cuando `isOpen` está activo (`isOpen ? 'hidden sm:flex' : 'flex'`).
2. **[app/globals.css](file:///c:/Proyectos/agencialquimia/app/globals.css) & [app/page.tsx](file:///c:/Proyectos/agencialquimia/app/page.tsx)**
   - En `globals.css`: `html { font-size: 16px; }` por defecto y `@media (min-width: 640px) { html { font-size: 18px; } }`.
   - En `page.tsx`: añadir `overflow-x-clip` al wrapper raíz.
3. **[components/Hero.tsx](file:///c:/Proyectos/agencialquimia/components/Hero.tsx), [components/Navbar.tsx](file:///c:/Proyectos/agencialquimia/components/Navbar.tsx), [components/Pricing.tsx](file:///c:/Proyectos/agencialquimia/components/Pricing.tsx)**
   - `Hero.tsx`: escalar métricas a `text-2xl sm:text-3xl` (y `WhatsApp` a `text-xl sm:text-3xl`) y padding `px-4 sm:px-6`.
   - `Navbar.tsx`: `px-4 sm:px-6` y logo `text-xl sm:text-2xl`.
   - `Pricing.tsx`: `gap-10 md:gap-8` en el grid de planes para separar bien el badge `"MÁS POPULAR"` en móvil.
4. **[app/admin/page.tsx](file:///c:/Proyectos/agencialquimia/app/admin/page.tsx) & [components/admin/CalendarView.tsx](file:///c:/Proyectos/agencialquimia/components/admin/CalendarView.tsx)**
   - `app/admin/page.tsx`: añadir `isMobileNavOpen` para mostrar una barra compacta en `< md` (logo + pestaña activa + botón menú) que despliega la navegación al tocarla, y añadir `flex-wrap` en los badges del header de `<main>`.
   - `CalendarView.tsx`: compactar rejilla semanal `gap-1 sm:gap-2` y celdas en `< sm` para que los 7 días quepan sin desbordamiento en `360px`.

---

## 3. 🗺️ Mapa de Trabajo por Fases (Roadmap)

- [x] **Fase 1 — Chat Estilo WhatsApp + `visualViewport` (`components/ChatWidget.tsx`):** Pantalla completa móvil, adaptación dinámica al teclado virtual, input `text-base` sin auto-zoom y `safe-area-inset-bottom`.
- [x] **Fase 2 — Base Tipográfica, Overflow y Landing Móvil (`globals.css`, `page.tsx`, `Hero.tsx`, `Navbar.tsx`, `Pricing.tsx`):** Base `16px` en `< 640px` / `18px` en `>= 640px`, `overflow-x-clip` y ajuste de métricas/badges.
- [x] **Fase 3 — Panel Admin & Calendario Móvil (`app/admin/page.tsx`, `CalendarView.tsx`):** Menú colapsable en `< md`, `flex-wrap` en header y rejilla de calendario compacta.
- [x] **Fase 4 — Verificación (`tsc`, `lint`, `test`):** Ejecutar comprobaciones y validar antes de preguntar por `git push`.

---

## 4. ⚙️ Métodos Aplicados (Code Refinement Suite)

- **PACK 1 (`ARCHITECT`):** Aplicado mediante **Tree of Thoughts (ToT)** comparando `100dvh` vs `visualViewport` + `inset-0` estilo WhatsApp vs ruta separada `/chat`, con revisión **UX/Dev/Sec** (prevención de auto-zoom iOS con `16px` en input y preservación de layout desktop).
- **PACK 2 (`PLANNER`):** Aplicado mediante **Step-Back Prompting** atacando la causa raíz tipográfica (`18px` global en móviles de `360px`) y la usabilidad del sidebar en `/admin`.
- **PACK 3 (`CODER`):** Se aplicará con **Chain of Verification (CoVe)** sobre props/clases Tailwind y validación con `npx tsc --noEmit`, `npm run lint` y `npm test`.
- **PACK 4 (`AUDITOR`):** Se revisará responsividad en `360px`/`390px` y desktop sin regresiones antes de solicitar confirmación para `git push`.
