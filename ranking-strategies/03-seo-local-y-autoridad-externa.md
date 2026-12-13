# Plan de Acción 3: SEO Local (Santiago / Galicia) y Autoridad Externa (Off-Page)

**Nivel de Complejidad (Code Refinement Suite):** Nivel 1–2 — Estrategia Operativa Off-Page + Validación de Consistencia NAP  
**Objetivo SEO:** Consolidar el posicionamiento local en **Google Maps / Local Pack de Santiago de Compostela** y construir autoridad de dominio (DR) y desambiguación de marca frente a homónimos (*Alquimia Publicidad*, *Alquimia Diseño*, etc.) y competidores como `osix.tech` o `naxia.es`.

---

## 🎯 Diagnóstico de Partida

1. **Ambigüedad de marca ("Alquimia"):** Al buscar `"agencialquimia"` o `"agencia alquimia"`, compites con agencias de publicidad y diseño en Valladolid, Madrid y Latinoamérica. Google necesita señales externas inequívocas (*NAP*, enlaces, perfiles verificados) que asocien **"AgenciAlquimia" = Automatización e IA en Santiago de Compostela y España**.
2. **Brecha en directorios B2B:** En búsquedas clave como *“agencia inteligencia artificial santiago de compostela”* y *“agencia automatizacion ia madrid/barcelona/espana”*, los resultados están fuertemente respaldados por perfiles en **Sortlist**, **Clutch** y asociaciones TIC regionales (**Clúster TIC Galicia**), donde AgenciAlquimia aún no tiene presencia consolidada.
3. **Inconsistencias menores de entidad:** El código en `components/JsonLd.tsx` usa `streetAddress: 'Santiago de Compostela'` sin dirección específica ni `areaServed`, y un horario distinto al declarado en `lib/knowledge/agencialquimia.ts`.

---

## 🏗️ Pilares de Ejecución Off-Page

### Pilar 1: Google Business Profile (Local Pack Santiago de Compostela)
- **Categoría principal:** *Agencia de automatización / Consultora informática / Agencia de software* (ajustar según disponibilidad exacta de categorías GBP en España).
- **Categorías secundarias:** *Servicio de desarrollo de software*, *Consultor de marketing / transformación digital*.
- **NAP Oficial Unificado (idéntico en web, GBP y directorios):**
  - **Nombre:** `AgenciAlquimia — Automatización e Inteligencia Artificial` (o `AgenciAlquimia` si se busca nombre estricto de marca).
  - **Teléfono:** `+34 604 051 111`
  - **Web:** `https://agencialquimia.com`
  - **Email:** `hola@agencialquimia.com`
  - **Área de servicio:** Santiago de Compostela, A Coruña, Vigo, Galicia y España.
- **Horario sincronizado:** Lunes a Jueves `09:30–13:30` y `16:00–19:00`; Viernes `09:30–14:00`.
- **Plan de Reseñas:** Solicitar reseñas verificadas a clientes y usuarios de demos/consultorías incentivando de forma natural que mencionen el servicio (*"automatización con IA"*, *"agente WhatsApp"*, *"Santiago de Compostela"*).

### Pilar 2: Directorios B2B de Alto Impacto (España y Europa)
1. **Sortlist (`sortlist.es`):** Crear perfil completo en categorías *Inteligencia Artificial*, *Automatización de procesos* y *Chatbots / WhatsApp*. Añadir las 4 demos y rangos de precios reales (desde ~900€–1.800€).
2. **Clutch (`clutch.co`):** Alta de perfil técnico especificando stack (Next.js, Python, Qdrant RAG, WhatsApp Business API, n8n, Google Calendar) y solicitud de 2–3 reseñas verificadas.
3. **Ecosistema Gallego:** Evaluar alta/colaboración en **Clúster TIC Galicia**, **Cámara de Comercio de Santiago** o eventos/directorios de innovación locales (CESGA / CiTIUS / Cidade da Cultura) para obtener backlinks institucionales `.gal` y `.es` de alta autoridad.

### Pilar 3: Desambiguación de Marca y Entidad (`sameAs`)
- Actualizar y mantener activos los perfiles en **LinkedIn** (`linkedin.com/company/agencialquimia` y perfil fundador), **GitHub** (si aplica), **X/Twitter** (`@agencialquimia`, ya referenciado en `lib/metadata.ts`) y **YouTube** (vídeos cortos de las 4 demos en vivo).
- Incorporar todas las URLs verificadas en el array `sameAs` de `components/JsonLd.tsx` para reforzar el Knowledge Graph de Google.

---

## 🗺️ Mapa de Trabajo por Fases (Roadmap)

- [ ] **Fase 1 — Auditoría y Unificación NAP:** Definir el bloque oficial de Nombre, Dirección/Ubicación, Teléfono (`+34 604 051 111`), Email y Horario único para usarlo en GBP, web y directorios.
- [ ] **Fase 2 — Optimización de Google Business Profile:** Verificar/actualizar ficha en Santiago de Compostela con descripción rica en keywords, servicios detallados (Agentes WhatsApp IA, Automatización Documental, Reservas), fotos/capturas de demos y horario exacto.
- [ ] **Fase 3 — Alta en Directorios B2B Nacionales:** Crear y completar al 100% los perfiles en **Sortlist** y **Clutch** enlazando a `https://agencialquimia.com`.
- [ ] **Fase 4 — Citaciones y Ecosistema Gallego:** Gestionar presencia en directorios locales de Santiago/Galicia y explorar vinculación con Clúster TIC Galicia o Cámara de Comercio de Santiago.
- [ ] **Fase 5 — Campaña Inicial de Reseñas y Casos:** Conseguir las primeras 5–10 reseñas reales en Google Business Profile y 2–3 en Sortlist/Clutch.
- [ ] **Fase 6 — Contenido Audiovisual y Enlazado Social:** Publicar demostraciones breves de *Frutería Nexus*, *Centro Melros*, *Campus LMS* y *KineKids* en LinkedIn/YouTube y añadir sus URLs a `sameAs` en `JsonLd.tsx`.

---

## ⚙️ Métodos Aplicados (Code Refinement Suite)

- **PACK 1 (Architect — ToT):** Se evaluó priorizar únicamente linkbuilding genérico vs. directorios verticales B2B + GBP local. Se seleccionó GBP + Sortlist/Clutch + ecosistema gallego porque son exactamente las fuentes que Google está posicionando hoy en las SERPs de Santiago y España.
- **PACK 2 (Planner — Step-Back):** Separación por pilares (Local Pack, Directorios B2B, Entidad/Desambiguación) con entregables verificables y consistencia NAP estricta.
- **PACK 3 (Coder — CoVe):** Contraste fáctico de datos de contacto reales en `lib/knowledge/agencialquimia.ts`, `lib/metadata.ts` (`@agencialquimia`) y `components/JsonLd.tsx` (`+34604051111`).
- **PACK 4 (Auditor):** Verificación periódica mensual de consistencia NAP, aparición en Local Pack para *"agencia automatizacion ia santiago de compostela"* y ausencia de enlaces rotos en `sameAs`.
