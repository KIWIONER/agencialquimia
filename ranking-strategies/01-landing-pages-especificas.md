# Plan de Acción 1: Arquitectura de Landing Pages Específicas (Prioridad Máxima)

**Nivel de Complejidad (Code Refinement Suite):** Nivel 2 — Nueva Funcionalidad / Módulo UI (Complejidad Media)  
**Objetivo SEO:** Romper el techo de visibilidad de una única URL comercial (`/`), captando tráfico transaccional tanto en **Santiago de Compostela / Galicia** como en **España** para servicios donde hoy `agencialquimia.com` no aparece (*chatbots WhatsApp IA*, *automatización de procesos*, *sectores verticales*).

---

## 🎯 Diagnóstico de Partida

1. **Arquitectura actual limitada:** `app/sitemap.ts` solo expone 3 rutas (`/`, `/aviso-legal`, `/politica-de-privacidad`). Competidores como `naxia.es`, `osix.tech` o `sintonai.com` posicionan múltiples URLs especializadas por servicio y sector.
2. **Oportunidad inmediata:** AgenciAlquimia ya dispone de precios públicos (97€/197€/397€) y 4 demos funcionales en vivo (`Frutería Nexus`, `Centro Melros`, `Campus LMS`, `KineKids`), además de soluciones para Hostelería e Inmobiliaria (`lib/knowledge/agencialquimia.ts`), pero no tienen URLs indexables propias.
3. **Nota técnica de código:** `app/page.tsx` usa `'use client'` en el nivel raíz. Las nuevas landing pages deben construirse como **Server Components** puros para exportar `metadata` dinámica con `constructMetadata()` y aislar únicamente el trigger del `ChatWidget` en un componente cliente ligero.

---

## 🏗️ Diseño Técnico y Rutas Objetivo

### Rutas a crear en `app/`
1. **`app/agentes-whatsapp-ia/page.tsx`**
   - **Target Keywords:** *agentes ia whatsapp empresas españa*, *chatbot whatsapp ia santiago de compostela*, *automatizar reservas whatsapp pymes*.
   - **Contenido clave:** API oficial de WhatsApp Business, cualificación de leads 24/7, integración con Google Calendar (reducción del ausentismo hasta 40%), comparativa con chatbots rígidos, enlace directo a demo y CTA a consultoría de 30 min.
2. **`app/automatizacion-procesos-ia/page.tsx`**
   - **Target Keywords:** *automatizacion procesos ia santiago de compostela*, *agencia automatizacion ia españa*, *procesamiento inteligente facturas albaranes*.
   - **Contenido clave:** OCR/extracción de facturas y albaranes, conexión CRM/ERP (Holded, Odoo, Google Workspace), flujos n8n/Make con IA y casos de ROI para pymes.
3. **`app/soluciones-ia/[sector]/page.tsx`** (Ruta dinámica con `generateStaticParams`)
   - **Sectores iniciales:**
     - `clinicas-y-wellness` (vinculada a demo *Centro Melros*)
     - `inmobiliarias`
     - `hosteleria-y-restauracion`
     - `academias-y-formacion` (vinculada a demo *Campus LMS*)
     - `ecommerce-y-comercio` (vinculada a demos *Frutería Nexus* y *KineKids*)
4. **`app/automatizacion-ia-galicia/page.tsx`** (opcional en fase 2 o integrada en vertical regional)
   - **Target Keywords:** *agencia automatizacion ia galicia*, *agencia inteligencia artificial santiago de compostela*.

### Componentes Modulares Reutilizables (`components/landing/`)
- `ServiceLandingLayout.tsx`: Shell Server-first que envuelve `Navbar`, `Footer` y `ChatWidget` (mediante un wrapper cliente `ClientPageShell.tsx` para no convertir la página entera en `'use client'`).
- `LandingHero.tsx`: H1 optimizado para la keyword objetivo + subtítulo de propuesta de valor + CTA doble (*Agendar consultoría 30 min* / *Probar Demo*).
- `FaqAccordion.tsx`: Preguntas frecuentes específicas de cada servicio/sector (conectadas a esquema `FAQPage` JSON-LD).

---

## 🔍 Verificación y Criterios de Aceptación

- **SEO On-Page:** Cada ruta define `export const metadata = constructMetadata({ title, description, path })` con URL canónica única, H1 único y jerarquía H2/H3 semántica.
- **Sitemap:** `app/sitemap.ts` incluye dinámicamente todas las nuevas rutas con `priority: 0.85` - `0.9`.
- **Calidad de código (`PACK 3`):** `npx tsc --noEmit`, `npm run lint` y `npm run build` pasan sin errores ni warnings de hidratación.
- **Auditoría (`PACK 4`):** Revisión móvil (`375px`–`1440px`), contraste WCAG 2.1 AA sobre `#0b0d10` y Core Web Vitals (sin `CLS` ni JS innecesario en Server Components).

---

## 🗺️ Mapa de Trabajo por Fases (Roadmap)

- [ ] **Fase 1 — Infraestructura Server-First:** Crear `components/ClientPageShell.tsx` para aislar `Navbar` + `ChatWidget` + evento `'open-ai-chat'`, permitiendo que las nuevas páginas sean Server Components.
- [ ] **Fase 2 — Componentes Reutilizables:** Implementar `LandingHero.tsx`, `UseCasesGrid.tsx` y `FaqAccordion.tsx` reutilizando la paleta `#0b0d10` / acentos esmeralda y tipografías `Space Grotesk` / `Inter`.
- [ ] **Fase 3 — Landing de Servicios Core:** Crear `app/agentes-whatsapp-ia/page.tsx` y `app/automatizacion-procesos-ia/page.tsx` con `constructMetadata()` específico y enlaces internos hacia `/` y demos.
- [ ] **Fase 4 — Landing de Sectores Verticales:** Implementar `app/soluciones-ia/[sector]/page.tsx` con `generateStaticParams` para clínicas/wellness, inmobiliarias, hostelería, academias y e-commerce.
- [ ] **Fase 5 — Indexación y Enlazado Interno:** Actualizar `app/sitemap.ts` y añadir enlaces desde `components/Services.tsx` y `components/Footer.tsx` hacia las nuevas URLs.
- [ ] **Fase 6 — Validación Técnica y Auditoría:** Ejecutar `npx tsc --noEmit`, `npm run lint`, `npm run build`, revisar responsive móvil y verificar meta etiquetas y canónicas renderizadas.

---

## ⚙️ Métodos Aplicados (Code Refinement Suite)

- **PACK 1 (Architect — ToT + 3 Expertos):** Se evaluaron 3 alternativas (subdominios por servicio, secciones ancla en `/`, o rutas dedicadas en App Router). Se eligió rutas dedicadas con Server Components + `generateStaticParams` para maximizar indexación en Google sin duplicar lógica visual (UX/Dev) y sin exponer lógica de cliente innecesaria (WPO/Sec).
- **PACK 2 (Planner — Step-Back):** Separación limpia entre datos de cada vertical/servicio, layout compartido (`ClientPageShell`) y capa de metadatos (`constructMetadata`).
- **PACK 3 (Coder — CoVe):** Verificación de compatibilidad real con `lib/metadata.ts`, `app/sitemap.ts` y el evento `'open-ai-chat'` definido en `app/page.tsx`.
- **PACK 4 (Auditor):** Validación previa al despliegue de build estático, accesibilidad WCAG 2.1 AA, responsividad móvil y ausencia de enlaces rotos antes de cualquier `git push`.
