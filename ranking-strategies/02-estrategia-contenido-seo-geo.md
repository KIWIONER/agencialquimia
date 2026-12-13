# Plan de Acción 2: Estrategia de Contenido SEO y GEO (Casos Prácticos y Blog Técnico)

**Nivel de Complejidad (Code Refinement Suite):** Nivel 2 — Nueva Funcionalidad / Módulo de Contenidos (Complejidad Media)  
**Objetivo SEO & GEO:** Captar tráfico informacional y comparativo en toda **España** (donde dominan `articagency.com`, `zululabs.es`, `consultoria-ia.es`, `cyberclick.es`) y lograr que **AgenciAlquimia** sea citada como fuente en Google AI Overviews y motores generativos (GEO).

---

## 🎯 Diagnóstico de Partida

1. **Ausencia total de contenido editorial:** Actualmente `agencialquimia.com` no cuenta con `/blog`, `/recursos` ni `/casos-de-exito`. En búsquedas como *“agencia automatizacion ia espana”* o *“agentes ia whatsapp empresas espana”*, Google premia guías prácticas sobre ROI, API oficial de WhatsApp, RGPD/AI Act y comparativas técnicas.
2. **Ventaja diferenciadora real:** Ya cuentas con **casos demostrables** (`Frutería Nexus`, `Centro Melros`, `Campus LMS`, `KineKids`) y conocimiento técnico real en producción (Next.js, Qdrant RAG, Ollama/LLMs, WhatsApp webhooks, Google Calendar). Documentarlos en casos prácticos aporta prueba social y autoridad E-E-A-T.

---

## 🏗️ Arquitectura de Contenidos y Datos

### 1. Módulo de Contenidos en Next.js (`app/recursos/`)
- **Índice:** `app/recursos/page.tsx` (listado filtrable por categoría: *WhatsApp IA*, *Automatización*, *Casos Prácticos*, *Guías Pymes*).
- **Detalle de artículo:** `app/recursos/[slug]/page.tsx` generado estáticamente (`generateStaticParams`) desde archivos locales estructurados (`content/recursos/*.mdx` o módulos tipados en `lib/content/recursos.ts`) para evitar dependencias externas en runtime y lograr TTFB mínimo.
- **Esquema JSON-LD por artículo:** Componente `ArticleJsonLd` (`@type: 'Article'` / `'TechArticle'`, `author`, `datePublished`, `publisher: AgenciAlquimia`) + `BreadcrumbList`.

### 2. Calendario Editorial Inicial (8 Piezas Clave SEO + GEO)

#### Bloque A — Captación Nacional (España)
1. **`cuanto-cuesta-agente-ia-whatsapp-pymes-espana`**: Desglose transparente de costes (API oficial de Meta, setup, mantenimiento mensual, comparativa frente a recepcionista/call center).
2. **`n8n-vs-make-vs-desarrollo-a-medida-automatizacion-pymes`**: Guía técnica orientada a directores de pymes y responsables de operaciones.
3. **`cumplimiento-rgpd-y-ai-act-agentes-ia-empresas-espana`**: Cómo implementar RAG privado sin fugas de datos ni alucinaciones.
4. **`automatizar-facturas-y-albaranes-ocr-ia-holded-odoo`**: Caso de uso de procesamiento documental conectado a ERPs españoles.

#### Bloque B — Autoridad Local (Santiago de Compostela y Galicia) y Casos Prácticos
5. **`como-reducir-ausentismo-40-citas-automaticas-whatsapp-clinicas`**: Caso práctico basado en la arquitectura de *Centro Melros* + Google Calendar.
6. **`digitalizacion-y-automatizacion-ia-pymes-santiago-compostela-galicia`**: Guía práctica aplicada al tejido empresarial gallego (hostelería, comercio, clínicas, asesorías), incluyendo soporte bilingüe castellano/gallego.
7. **`tienda-online-con-asistente-ia-integrado-caso-kinekids-nexus`**: Cómo un asesor IA conversacional aumenta la conversión en e-commerce y venta directa.
8. **`campus-lms-con-tutor-ia-para-academias-y-formacion`**: Caso de uso para academias y centros de formación en España.

### 3. Reglas de Optimización GEO (Generative Engine Optimization)
- Iniciar cada artículo con un **resumen ejecutivo directo (40–60 palabras)** que responda la pregunta principal de forma citable.
- Incluir **tablas comparativas** y **listas numeradas** claras (los motores de búsqueda e IA extraen fragmentos estructurados con mayor frecuencia).
- Añadir bloque **FAQ al final de cada guía** (3–4 preguntas reales de clientes) sincronizado con JSON-LD `FAQPage`.

---

## 🗺️ Mapa de Trabajo por Fases (Roadmap)

- [ ] **Fase 1 — Estructura de Datos y Renderizado:** Definir la interfaz tipada `ResourceArticle` en `lib/content/recursos.ts` (o soporte MDX) con campos SEO (`title`, `description`, `slug`, `publishedAt`, `category`, `faqs`, `readingTime`).
- [ ] **Fase 2 — Rutas `/recursos` y `/recursos/[slug]`:** Implementar índice y vista de artículo como Server Components usando `ClientPageShell` y `constructMetadata({ path: '/recursos/' + slug })`.
- [ ] **Fase 3 — Datos Estructurados de Artículos:** Crear componente `ArticleJsonLd.tsx` con `@type: 'Article'`, `BreadcrumbList` y `FAQPage`.
- [ ] **Fase 4 — Redacción y Publicación Bloque A (España):** Publicar los 4 artículos orientados a intención nacional (precios WhatsApp IA, n8n/Make, RGPD/AI Act, OCR facturas/albaranes).
- [ ] **Fase 5 — Redacción y Publicación Bloque B (Galicia + Casos):** Publicar los 4 artículos locales y casos prácticos vinculados a las demos en vivo (`Centro Melros`, `Frutería Nexus`, `KineKids`, `Campus LMS`).
- [ ] **Fase 6 — Enlazado Interno y Sitemap:** Conectar cada artículo con las landing pages del Plan 1 (`/agentes-whatsapp-ia`, `/automatizacion-procesos-ia`) y actualizar `app/sitemap.ts` para incluir dinámicamente todos los slugs.
- [ ] **Fase 7 — Validación Técnica:** Ejecutar `npx tsc --noEmit`, `npm run lint`, `npm run build` y validar marcado estructurado en Rich Results Test.

---

## ⚙️ Métodos Aplicados (Code Refinement Suite)

- **PACK 1 (Architect — ToT):** Se comparó usar un CMS externo (Notion/Sanity), base de datos en Supabase o contenido tipado local/MDX en el repo. Se optó por contenido local tipado/MDX versionado en Git por rendimiento estático máximo (SSG), cero latencia de red y control total de metadatos/JSON-LD.
- **PACK 2 (Planner — Step-Back):** Separación entre la capa editorial (`lib/content/`), la presentación (`app/recursos/`) y la capa de enlazado con landing pages transaccionales.
- **PACK 3 (Coder — CoVe):** Verificación de compatibilidad con `constructMetadata()` en `lib/metadata.ts` y generación dinámica de URLs en `app/sitemap.ts`.
- **PACK 4 (Auditor):** Comprobación de legibilidad tipográfica, contraste WCAG 2.1 AA, ausencia de contenido duplicado y verificación de compilación antes de publicar.
