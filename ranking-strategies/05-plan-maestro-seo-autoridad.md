# Plan Maestro de SEO Técnico, Autoridad y Captación — AgenciAlquimia (v3 — Definitivo)

Hoja de ruta técnica definitiva para escalar `agencialquimia.com` desde la base SEO local desplegada (Fases 1–7) hacia una arquitectura de autoridad temática, conversión B2B/recruiter y visibilidad en buscadores generativos (GEO), 100% alineada con la estructura real del repositorio.

---

## Decisiones de Arquitectura y Restricciones Técnicas
1. **Convención de carpetas en raíz (sin `src/`):** Todos los contratos de tipos van en `types/` (junto a `types/vertical.ts`), los catálogos estáticos en `lib/content/` (junto a `lib/content/servicios.ts` y `lib/content/sectores.ts`) y los componentes SEO en `components/` (`components/JsonLd.tsx`).
2. **Precedencia de Open Graph en Next.js 15:** Una propiedad `images` explícita en `metadata` sobrescribe la convención `opengraph-image.tsx`. En `lib/metadata.ts`, el parámetro `image` en `constructMetadata()` debe ser opcional (`image?: string`) sin valor por defecto forzado, permitiendo que Next.js sirva las imágenes dinámicas generadas con `ImageResponse`.
3. **Runtime Node.js en `opengraph-image.tsx`:** Mantener el runtime por defecto (Node.js — **no** declarar `export const runtime = 'edge'`) para leer fuentes locales (`public/assets/fonts/inter-v20-700.ttf`) mediante `fs/promises` y evitar límites de bundle en Vercel.
4. **Separación de intención (`/casos-de-exito` vs `/blog`):** No crear `/recursos` para evitar canibalización. `/casos-de-exito` cubre prueba técnica/comercial de sistemas en producción; `/blog` cubre captación informacional *long-tail* y GEO.
5. **Presupuesto de longitud de `<title>`:** Umbral duro en tests de `<= 75` caracteres (acomodando el sufijo `| AgenciAlquimia` en `sectores.ts` y `servicios.ts`) con aviso suave si supera los 65 caracteres.

---

## Estado Actual (Fases 1–7 Completadas)
- Redirección canónica `308` verificada de `www.agencialquimia.com` a `agencialquimia.com`.
- Coherencia geográfica unificada (Santiago de Compostela / Galicia presencial + alcance remoto en España).
- Schema.org (`components/JsonLd.tsx`) con `@graph` (`#organization` y `#faq`), sin exposición de domicilio ni coordenadas privadas y con escape XSS (`<` → `\u003c`).
- Catálogo anti-doorway (`lib/content/sectores.ts`) y enrutamiento SSG en `app/servicios/[slug]/page.tsx` con `dynamicParams = false`.
- `app/sitemap.ts` actualizado y procesado en Google Search Console (12 URLs descubiertas) + retirada solicitada de subdominios/rutas internas antiguas.

---

## Fase 8: Verificación en Producción y Cierre de Despliegue (Actual)
**Objetivo:** Confirmar que el despliegue en Vercel sirve la compilación estática sin errores ni advertencias de datos estructurados.

### Checklist de ejecución
- [ ] Validar `https://agencialquimia.com/servicios/clinicas` (y `/restaurantes`, `/comercios`) en **Google Rich Results Test** (`search.google.com/test/rich-results`) comprobando `LocalBusiness`, `Service`, `FAQPage` y `BreadcrumbList` sin errores críticos.
- [ ] Verificar código HTTP `404` real en `https://agencialquimia.com/servicios/ruta-inexistente`.
- [ ] Ejecutar auditoría **Lighthouse** (móvil) en `/` y `/servicios/clinicas` (objetivo: SEO = `100`, Performance > `90`).
- [ ] Confirmar en **Google Search Console → Indexación → Páginas** (48–72 h tras solicitud) que las 3 verticales locales aparecen indexadas.

---

## Fase 9: Open Graph Dinámico y Tarjetas Sociales (`opengraph-image.tsx`)
**Objetivo:** Generar tarjetas visuales profesionales (1200×630 px) al compartir cualquier URL de `agencialquimia.com` en LinkedIn, WhatsApp o X.

### Tareas técnicas en código
- [ ] Refactorizar `constructMetadata()` en `lib/metadata.ts` para que `image` sea opcional (`image?: string`) y no inyecte `/assets/images/og-image.jpg` por defecto cuando exista `opengraph-image.tsx`.
- [ ] Crear `app/opengraph-image.tsx` en runtime Node.js usando `ImageResponse` (`next/og`) y cargando `public/assets/fonts/inter-v20-700.ttf` vía `fs/promises`.
- [ ] Crear `app/servicios/[slug]/opengraph-image.tsx` (runtime Node.js) para generar tarjetas OG dinámicas personalizadas por vertical (`/clinicas`, `/restaurantes`, `/comercios`) y servicio.
- [ ] Verificar `openGraph` (`type: "website"`, `locale: "es_ES"`, `siteName: "AgenciAlquimia"`) y `twitter` (`card: "summary_large_image"`), y validar con el **LinkedIn Post Inspector**.

---

## Fase 10: Sección de Casos de Ingeniería (`/casos-de-exito` y `/casos-de-exito/[slug]`)
**Objetivo:** Convertir los proyectos reales en producción (*Frutería Nexus*, *Centro Melros*, *Alquimia LMS*, *Nexova Solutions*, *kinekids.store*) en fichas técnicas indexables dentro del dominio raíz `agencialquimia.com` (manteniendo los subdominios de demo en `noindex`).

### Tareas técnicas en código
- [ ] Crear `types/caso-exito.ts` (junto a `types/vertical.ts`) y `lib/content/casos-exito.ts` (junto a `lib/content/sectores.ts`) incluyendo:
  - Problema operativo real del negocio/sector.
  - Arquitectura técnica ("Cuerpo + Cerebro": stack exacto de frontend, backend, automatización, base de datos vectorial y observabilidad).
  - Decisiones de ingeniería y seguridad (validación determinista post-LLM, guardrails, webhooks idempotentes, evaluaciones automatizadas).
  - Métricas verificables y enlace a la demo interactiva (`rel="noopener noreferrer"`).
- [ ] Crear `app/casos-de-exito/page.tsx` y `app/casos-de-exito/[slug]/page.tsx` con `generateStaticParams` y `export const dynamicParams = false;`.
- [ ] Inyectar Schema.org `TechArticle` + `BreadcrumbList` vinculado a `#organization` y `#founder`.

---

## Fase 11: Blog Técnico de Autoridad (`/blog` y `/blog/[slug]`)
**Objetivo:** Capturar búsquedas informacionales de intención alta (*long-tail*) y demostrar criterio senior frente a empresas B2B y reclutadores técnicos.

### Tareas técnicas en código
- [ ] Crear `types/articulo.ts` y `lib/content/articulos.ts` (o soporte MDX tipado) bajo `app/blog/page.tsx` y `app/blog/[slug]/page.tsx` con `export const dynamicParams = false;`.
- [ ] Incluir tabla de contenidos, tiempo de lectura estimado, bloques de código limpios y CTA contextual hacia la vertical comercial relacionada.
- [ ] Inyectar Schema.org `BlogPosting` vinculado a `#founder` y `#organization`.
- [ ] Publicar los **3 artículos pilar iniciales**:
  1. *Validación determinista post-LLM: cómo evitar que un agente de IA invente precios o citas en producción.*
  2. *Arquitectura de reservas 24/7 en WhatsApp y Google Calendar para clínicas y negocios locales.*
  3. *De prototipo a producción: seguridad, observabilidad y evaluación en sistemas Multi-Agente.*

---

## Fase 12: Grafo Semántico Completo (`@graph`) y GEO (Generative Engine Optimization)
**Objetivo:** Completar el grafo de entidades en `components/JsonLd.tsx` y facilitar la extracción estructurada por buscadores generativos (ChatGPT Search, Perplexity, Gemini).

### Tareas técnicas en código
- [ ] Ampliar `@graph` en `components/JsonLd.tsx` (editando el archivo existente para evitar duplicados en `app/layout.tsx`):
  - Añadir nodo `#website` (`WebSite` con `inLanguage: "es-ES"` y `publisher` → `#organization`).
  - Asignar `@id: "https://agencialquimia.com/#founder"` al nodo `Person` del fundador y vincularlo con `founder` / `author`.
- [ ] Crear `public/llms.txt` (resumen estructurado en Markdown de servicios, verticales, casos de éxito y rutas canónicas) y `public/llms-full.txt` (especificación técnica ampliada).
- [ ] Confirmar en `app/robots.ts` que `allow: '/'` permite el acceso libre a `/llms.txt` y `/llms-full.txt`.

---

## Fase 13: Arquitectura de Enlazado Interno (Topic Clusters) y Sitemap Dinámico
**Objetivo:** Distribuir autoridad desde la home hacia verticales, casos de estudio y artículos técnicos evitando páginas huérfanas.

### Tareas técnicas en código
- [ ] Añadir bloques de *"Casos de éxito relacionados"* y *"Guías técnicas relacionadas"* dentro de `VerticalLanding.tsx` y fichas de servicio.
- [ ] Añadir enlaces bidireccionales desde cada ficha de `/casos-de-exito/[slug]` y cada artículo de `/blog/[slug]` hacia su vertical comercial correspondiente (`/servicios/clinicas`, `/servicios/restaurantes`, `/servicios/comercios`).
- [ ] Actualizar `app/sitemap.ts` para incorporar dinámicamente `/casos-de-exito`, `/casos-de-exito/[slug]`, `/blog` y `/blog/[slug]` con `lastModified` real y jerarquía de prioridades (`1.0` home, `0.9` verticales/servicios, `0.85` casos de éxito, `0.8` artículos).

---

## Fase 14: Blindaje de Calidad, Core Web Vitals y Suite de Tests SEO
**Objetivo:** Garantizar mediante pruebas automatizadas en Vitest que ningún cambio futuro rompa metadatos, datos estructurados, rutas estáticas ni rendimiento.

### Tareas técnicas en código
- [ ] Ampliar la suite de **Vitest** con tests automatizados de SEO técnico:
  - Validar que todas las rutas generadas en `app/sitemap.ts` tienen `title` único (`<= 75` caracteres, aviso suave si `> 65`) y `description` única (120–155 caracteres; ajustando o validando `sectores.ts`).
  - Verificar que ningún bloque JSON-LD contiene `streetAddress`, `postalCode` ni `geo`, y mantiene el escape seguro contra XSS.
  - Confirmar que `dynamicParams === false` está exportado en todas las rutas dinámicas `[slug]` (`/servicios/[slug]`, `/casos-de-exito/[slug]`, `/blog/[slug]`).
- [ ] Auditar imágenes (`next/image` con formatos modernos, `alt` descriptivos y `priority` exclusivo para el elemento LCP) y fuentes (`next/font` con `display: 'swap'`).
- [ ] Ejecutar pipeline completa de validación antes de cada despliegue:
  ```bash
  npx tsc --noEmit && npm run lint && npm test && npm run build
  ```
