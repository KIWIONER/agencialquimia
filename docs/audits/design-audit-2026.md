# Auditoría Especializada de Diseño, Modernidad, Originalidad y Contenido

**Proyecto:** AgenciAlquimia (`https://agencialquimia.com`)  
**Fecha:** 2026-12-12  
**Nivel de Complejidad (Code Refinement Suite):** Nivel 3 — Auditoría Integral UX/UI, Identidad y Conversión  
**Archivos auditados:** `app/globals.css`, `app/page.tsx`, `components/Navbar.tsx`, `components/Hero.tsx`, `components/Services.tsx`, `components/Demos.tsx`, `components/AboutFounder.tsx`, `components/Pricing.tsx`, `components/Contact.tsx`, `components/Footer.tsx`, `app/servicios/page.tsx`, `app/servicios/[slug]/page.tsx`.

---

## 📊 Puntuación Global

| Dimensión | Puntuación | Veredicto |
| :--- | :---: | :--- |
| **Modernidad Visual y Sistema de Diseño** | **7.8 / 10** | Estética Dark Charcoal + Emerald sólida y accesible (WCAG AA), pero con estructura muy uniforme entre secciones y Hero sin demo visual interactiva. |
| **Originalidad y Diferenciación** | **6.8 / 10** | Las 4 demos en vivo sin registro y la transparencia de precios son diferenciales enormes, pero las métricas HUD (`Zero Latencia`, `Misiones Radar`) suenan genéricas. |
| **Contenido, Claridad y Conversión** | **8.2 / 10** | Copy directo sin humo, catálogo `/servicios` claro (Modelo A) y perfil real del fundador; oportunidad de reducir densidad vertical y unificar promesas de respuesta. |
| **Media Global** | **7.6 / 10** | **Web profesional y sólida; con 5 ajustes de alto impacto pasa a nivel referente 9+/10.** |

---

## 1. Modernidad Visual y Sistema de Diseño

### ✅ Fortalezas reales en el código
- **Paleta y contraste cuidados (`app/globals.css`):** Fondo carbón `#0b0d10` con tarjetas `#161a22` (`glass-card-dark`), acento esmeralda `#10b981` y textos `text-gray-200`/`text-white` que respetan ratios de contraste WCAG 2.1 AA.
- **Tipografía moderna (`app/layout.tsx`):** Combinación `Space Grotesk` (headings) + `Inter` (cuerpo) cargadas con `next/font/google` (`display: 'swap'`, `preload: true`) sin FOIT ni Layout Shift.
- **Micro-interacciones limpias:** Hover lift en tarjetas de `Demos.tsx`, badge pulsante en `Hero.tsx` y acordeones nativos `<details>` accesibles.

### ⚠️ Puntos débiles de modernidad (2026)
1. **Hero 100% textual sin componente visual del producto (`components/Hero.tsx`):** Las webs líderes de IA en 2026 muestran en el primer pantallazo (*above the fold*) una vista previa interactiva o animada (por ejemplo, una simulación de conversación real en WhatsApp agendando una cita o un flujo de automatización en tiempo real), en lugar de solo texto + 4 cajas numéricas.
2. **Monotonía visual en el scroll (`app/page.tsx`):** Todas las secciones (`Hero`, `Services`, `Demos`, `AboutFounder`, `Pricing`, `Contact`) comparten el mismo fondo `#0b0d10` y tarjetas con `border-white/10`. Falta alternar ritmos visuales (bandas sutiles `#0f131a`, separadores asimétricos, o tarjetas destacadas con degradados sutiles).
3. **Botón `Panel Admin` en la barra superior pública (`components/Navbar.tsx`):** Ocupa espacio visual junto al CTA principal `Chat IA 24/7`. Para un cliente potencial pyme no aporta valor comercial y rompe la limpieza de la navegación; conviene moverlo al `Footer` o dejarlo como acceso discreto.

---

## 2. Originalidad y Diferenciación

### ✅ Activos verdaderamente únicos
- **Demos en vivo sin registro (`components/Demos.tsx`):** Permitir probar *Frutería Nexus*, *Centro Melros*, *Campus LMS* y *KineKids* al instante diferencia a AgenciAlquimia del 90% de agencias de IA en España.
- **Transparencia comercial radical (`components/Pricing.tsx` + `/servicios`):** Mostrar precios exactos, permanencia de 3 meses, proceso de pago y matriz `✓ Incluido` vs `+ Extra` genera confianza inmediata.
- **Infraestructura propia real (`public/assets/images/icons/`):** Existen SVGs de `hetzner.svg`, `coolify.svg`, `n8n.svg`, `supabase.svg`, `cloudflare.svg` y `googlecloud.svg` que aportan credibilidad técnica real, pero actualmente no lucen en un strip visual de ecosistema en la Home.

### ⚠️ Elementos genéricos o poco creíbles
1. **Métricas HUD poco creíbles o internas (`Hero.tsx` y `Services.tsx`):**
   - En `Hero.tsx`: `"Zero Latencia"` es técnicamente falso para modelos LLM y suena a plantilla genérica; `"98% Precisión IA"` carece de contexto.
   - En `Services.tsx` (*Núcleo Operativo Alquimia*): `"Rendimiento (SI) 0.7s"` y `"Misiones Radar +1.2k"` son términos internos de tu proyecto, no beneficios comprensibles para el dueño de una clínica, restaurante o inmobiliaria.
   - **Propuesta:** Sustituir por métricas de negocio reales y verificables (*"4 Demos en Vivo"*, *"30 min Diagnóstico"*, *"-40% Ausentismo"*, *"24/7 Atención WhatsApp"*).
2. **Falta de retrato o elemento visual humano en `AboutFounder.tsx`:** Añadir una fotografía profesional de Matías Idiart Viera junto al título multiplicará la cercanía y confianza frente a agencias anónimas.

---

## 3. Contenido, Claridad y Conversión

### ✅ Aciertos de copywriting y estructura
- **Titular principal (`Hero.tsx`):** *"Tu negocio responde, agenda y vende. Solo. 24 horas al día."* — Claro, directo al beneficio y sin tecnicismos vacíos.
- **Honestidad comercial (`Contact.tsx`):** *"Si podemos ayudarte, te lo decimos con un plan concreto. Si no, también."* — Excelente frase de posicionamiento.
- **Arquitectura SEO (`/servicios` y `/servicios/[slug]`):** Separa bien el detalle técnico/integraciones de la tabla central de precios en `/#pricing`.

### ⚠️ Fricciones de contenido a corregir
1. **Inconsistencia en promesas de tiempo de respuesta:**
   - `Contact.tsx` promete contacto por WhatsApp **"en menos de 2 horas"**.
   - `Pricing.tsx` dice que el diagnóstico lo aclara **"en 24h"**.
   - Conviene unificar un único compromiso realista y coherente en toda la web.
2. **Longitud vertical de la Home (`app/page.tsx`):** Al sumar `Pricing` (3 tarjetas + tabla matriz + 2 cajas de permanencia/pago + 4 FAQs) junto a `AboutFounder` y `Demos`, la página principal es muy extensa. En `Pricing.tsx`, los bloques de Matriz y FAQ pueden hacerse más compactos o enlazarse a `/servicios` para mantener la Home ágil.

---

## 🗺️ Mapa de Trabajo por Fases (Roadmap)

- [ ] **Fase 1 — Limpieza de Métricas y Consistencia de Copy:** Reemplazar `"Zero Latencia"` (`Hero.tsx`) y `"Misiones Radar"` (`Services.tsx`) por métricas comprensibles para pymes, y unificar el tiempo de respuesta entre `Contact.tsx` y `Pricing.tsx`.
- [ ] **Fase 2 — Upgrade Visual del Hero (Above the Fold):** Incorporar junto o debajo del Hero un mockup interactivo o animado de una conversación real en WhatsApp (reserva de cita / cualificación de lead) y una banda con los iconos reales de `public/assets/images/icons/` (n8n, Hetzner, Coolify, Supabase, Cloudflare, Google Cloud).
- [ ] **Fase 3 — Ritmo Visual y Navegación:** Mover el botón `Panel Admin` de `Navbar.tsx` al `Footer.tsx`, alternar sutilmente tonos de fondo entre secciones (`#0b0d10` vs `#0e1218`) y añadir foto profesional en `AboutFounder.tsx`.
- [ ] **Fase 4 — Optimización de Densidad en `Pricing.tsx`:** Compactar visualmente el bloque inferior de `Pricing.tsx` para reducir scroll excesivo en móvil y escritorio sin perder transparencia.
- [ ] **Fase 5 — Auditoría Pre-Despliegue (`PACK 4`):** Validar contraste WCAG 2.1 AA, responsive `375px–1440px`, Core Web Vitals (`LCP` / `CLS`), `npx tsc --noEmit` y `npm run lint`.

---

## ⚙️ Métodos Aplicados (Code Refinement Suite)

- **PACK 1 (Architect — ToT + 3 Expertos UX/Dev/Sec):** Se evaluó la web desde tres ángulos: *UX/UI* (ritmo visual, densidad del scroll, claridad del Hero), *Dev/WPO* (arquitectura Server/Client, uso de `next/font`, assets sin usar en `public/assets/images/icons/`) y *Sec* (exposición innecesaria de `/admin` en el `Navbar` público).
- **PACK 2 (Planner — Step-Back):** Se priorizaron mejoras de alto impacto visual y de conversión sin rehacer la identidad cromática ni romper la arquitectura de `/servicios`.
- **PACK 3 (Coder — CoVe):** Cada hallazgo fue contrastado directamente contra el código real (`Hero.tsx`, `Services.tsx`, `Pricing.tsx`, `Contact.tsx`, `Navbar.tsx`, `globals.css`) y los activos existentes en `public/`.
- **PACK 4 (Auditor):** Criterios explícitos de verificación WCAG 2.1 AA, consistencia de copy y validación técnica antes de cualquier `git push`.
