# Plan de Acción 4: Refinamiento de Datos Estructurados (`JsonLd.tsx`) y Metadatos Técnicos

**Nivel de Complejidad (Code Refinement Suite):** Nivel 2 — Refactorización SEO Técnica y Esquemas Estructurados (Complejidad Media)  
**Objetivo SEO:** Corregir inconsistencias en `components/JsonLd.tsx` y `lib/metadata.ts`, ampliar la cobertura semántica de Schema.org (`LocalBusiness` + `areaServed` + `Service` + `OfferCatalog` + `FAQPage`) y preparar la capa técnica de metadatos para escalar de Santiago/Galicia a toda España.

---

## 🎯 Diagnóstico de Partida (Hallazgos Reales en el Código)

1. **`components/JsonLd.tsx`:**
   - Usa `@type: 'LocalBusiness'` con `streetAddress: 'Santiago de Compostela'` (demasiado genérico) y sin `areaServed`, lo que restringe la señal geográfica solo al punto local.
   - `openingHoursSpecification` declara `Monday–Friday` `09:00–18:00`, lo cual **contradice** el horario oficial en `lib/knowledge/agencialquimia.ts` (`Lunes a Jueves 09:30–13:30 y 16:00–19:00`, `Viernes 09:30–14:00`).
   - No incluye `Service` ni `OfferCatalog` con tus planes reales (97€/mes, 197€/mes, 397€/mes) ni `FAQPage`.
2. **`lib/metadata.ts`:**
   - El título por defecto (`Agencia de Automatización con IA en Santiago de Compostela | AgenciAlquimia`) y la descripción están muy bien optimizados para Santiago, pero no cubren el alcance nacional (*España*) ni variantes como *Agentes IA WhatsApp*.
   - `openGraph.images` y `twitter.images` apuntan a `/assets/images/og-image.jpg`; conviene verificar que el recurso existe en `public/assets/images/og-image.jpg` y responde con HTTP 200.
3. **`app/page.tsx`:**
   - Al tener `'use client'` en el componente raíz de la home, conviene asegurar que la carga de contenido textual crítico para SEO se renderiza limpiamente en el HTML inicial (SSR) y evaluar extraer el wrapper de `ChatWidget` para mantener `app/page.tsx` como Server Component si es viable sin romper interactividad.

---

## 🏗️ Cambios Técnicos Propuestos

### 1. Enriquecimiento de `components/JsonLd.tsx`
- Usar `@graph` de Schema.org para combinar entidades conectadas mediante `@id`:
  1. **`Organization` / `ProfessionalService` (subtipo de `LocalBusiness`)**:
     - `name`: `'AgenciAlquimia'`
     - `email`: `'hola@agencialquimia.com'`
     - `telephone`: `'+34604051111'`
     - `areaServed`: `['Santiago de Compostela', 'Galicia', 'España']` (con objetos `City`, `AdministrativeArea`, `Country`).
     - `openingHoursSpecification`: Alinear exactamente con `lib/knowledge/agencialquimia.ts` (dos tramos L–J: `09:30–13:30` y `16:00–19:00`; V: `09:30–14:00`).
     - `sameAs`: Añadir perfiles oficiales verificados (LinkedIn, X `@agencialquimia`, Sortlist/Clutch cuando estén activos).
  2. **`OfferCatalog` / `Service`**:
     - `Agentes Comerciales IA 24/7 en Web y WhatsApp`
     - `Sistemas de Reservas y Recordatorios Automáticos`
     - `Procesamiento Inteligente de Documentos (Facturas y Albaranes)`
     - `Webs y E-Commerce con Asesores IA Integrados`
     - Planes con `Offer` (`97 EUR`, `197 EUR`, `397 EUR` / mes) para enriquecer la comprensión comercial de Google.
  3. **`WebSite`** con `potentialAction` o referencia a `https://agencialquimia.com`.

### 2. Mejora de `lib/metadata.ts`
- Mantener la flexibilidad de `constructMetadata({ title, description, path, image, keywords })` permitiendo que cada nueva landing page (Plan 1) y artículo (Plan 2) inyecte sus propias `keywords` y `type` (`'website'` vs `'article'`) en OpenGraph.
- Ajustar título/descripción de `/` si se decide ampliar el alcance en home a `"Santiago de Compostela y España"` manteniendo `"Santiago de Compostela"` al inicio para no perder el posicionamiento ya ganado.

### 3. Verificación de Recursos Estáticos y Cabeceras SEO
- Comprobar existencia real en `public/` de: `/assets/images/og-image.jpg`, `/assets/images/favicon.png`, `/favicon.svg`, `/favicon.ico`, `/apple-touch-icon.png`.
- Verificar que `robots.txt` (`/robots.txt`) y `sitemap.xml` (`/sitemap.xml`) devuelven `200 OK` en producción con `NEXT_PUBLIC_SITE_URL=https://agencialquimia.com`.

---

## 🗺️ Mapa de Trabajo por Fases (Roadmap)

- [ ] **Fase 1 — Auditoría de Activos y Horarios:** Verificar en `public/` la existencia de `og-image.jpg` e iconos referenciados en `lib/metadata.ts`, y confirmar horario oficial único en `lib/knowledge/agencialquimia.ts`.
- [ ] **Fase 2 — Refactorización de `components/JsonLd.tsx`:** Migrar a `@graph` con `ProfessionalService` + `areaServed` (Santiago, Galicia, España) + `openingHoursSpecification` corregido + `OfferCatalog` de servicios y planes.
- [ ] **Fase 3 — Extensión de `lib/metadata.ts`:** Añadir parámetros opcionales `keywords` y `type` (`'website' | 'article'`) en `constructMetadata()` para dar soporte limpio a los Planes 1 y 2.
- [ ] **Fase 4 — Revisión de SSR en `app/page.tsx`:** Evaluar extracción de `handleOpenChat` a un wrapper cliente para convertir `app/page.tsx` en Server Component sin alterar la UX.
- [ ] **Fase 5 — Validación Técnica y Rich Results:** Ejecutar `npx tsc --noEmit`, `npm run lint`, `npm run build` y validar el JSON-LD resultante en el Validador de Schema.org / Google Rich Results Test.

---

## ⚙️ Métodos Aplicados (Code Refinement Suite)

- **PACK 1 (Architect — ToT):** Se evaluó mantener un único objeto plano `LocalBusiness` vs. un `@graph` enlazado por `@id` (`Organization`/`ProfessionalService` + `WebSite` + `OfferCatalog`). Se eligió `@graph` por ser el estándar recomendado por Google para conectar negocio local, servicios y contenido sin duplicar nodos.
- **PACK 2 (Planner — Step-Back):** Centralización de la configuración SEO en `lib/metadata.ts` y `components/JsonLd.tsx` para que los Planes 1 y 2 hereden la arquitectura sin duplicar código.
- **PACK 3 (Coder — CoVe):** Verificación directa contra los archivos reales `components/JsonLd.tsx`, `lib/metadata.ts` y `lib/knowledge/agencialquimia.ts`, detectando la discrepancia real de horarios y la ausencia de `areaServed`.
- **PACK 4 (Auditor):** Validación de sintaxis JSON-LD válida, ausencia de datos ficticios, comprobación de `tsc`/`lint`/`build` y verificación de activos en `public/` antes del despliegue.
