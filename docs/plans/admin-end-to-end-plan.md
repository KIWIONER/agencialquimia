# Implementation Plan (Nivel 4): Panel Administrativo End-to-End de AgenciAlquimia

**Objetivo:** Transformar `/admin` en un centro operativo integral (*Command Center*) que permita gestionar el negocio de **AgenciAlquimia** de principio a fin sin depender de CRMs, calendarios ni hojas de cálculo externas, cubriendo las **5 áreas clave**: CRM/Pipeline, Agenda Inteligente, Clientes/MRR, IA Trainer (Qdrant) y Salud/Configuración.

**Clasificación según `code-refinement-suite`:** **Nivel 4 (Sistema con Estado Persistente, RAG Editable y Operación Crítica)** — aplica `PACK 1 (ToT + 3 Expertos + Threat Modeling/FMEA)` $\rightarrow$ `PACK 2 (Diagramas + Invariantes + Roadmap)` $\rightarrow$ `PACK 3 (CoVe + TDD + Wiring)` $\rightarrow$ `PACK 4 (Red Teaming + WCAG + Control Git)`.

---

## 📐 PACK 1: ARCHITECT — Comparativa ToT, 3 Expertos y Threat Modeling

### 1.1 Tree of Thoughts (ToT): 3 Alternativas de Implementación

| Rama | Enfoque Técnico | Pros | Contras / Riesgos | Decisión |
| :--- | :--- | :--- | :--- | :---: |
| **Rama A** | Subproyecto separado en Vite o React Router fuera de Next.js | Aislamiento físico del bundle | Duplica despliegue en Vercel, rompe autenticación por cookie `HttpOnly` compartida y reintroduce mantenimiento doble | ❌ Descartada |
| **Rama B** | Server Actions exclusivas sin endpoints REST | Menos archivos en `app/api/` | Peor trazabilidad para pruebas automatizadas, más difícil de auditar límites de tasa y permisos por ruta | ❌ Descartada |
| **Rama C** | **Módulos Client en `components/admin/*` + API Routes `/api/admin/*` protegidas + MongoDB/Qdrant** | Un único despliegue en Vercel, reutiliza cookie `HttpOnly`, contratos estrictos en `types/admin.ts` y APIs testeables con Vitest | Requiere mantener disciplina estricta de `isAdminAuthorized` en cada nueva ruta | ✅ **Seleccionada** |

### 1.2 Análisis de los 3 Expertos + Threat Modeling & FMEA

* **UX/UI Lead:** El panel debe conservar la estética oscura corporativa (`slate-950` / `slate-900`, acentos `#10b981`), bordes suaves (`border-white/10`, `ring-1 ring-inset` para evitar pixelado en curvas), tipografía legible (`18px` base) y navegación fluida por pestañas sin recargas completas.
* **Dev Lead:** Separar la UI en componentes modulares por dominio (`LeadsPipeline.tsx`, `CalendarView.tsx`, `ClientsMrrView.tsx`, `AiTrainerView.tsx`, `SystemSettingsView.tsx`) para evitar que `app/admin/page.tsx` crezca como un monolito.
* **Sec Specialist (Threat Modeling & FMEA):**
  * **FMEA 1 — Acceso sin autenticar a nuevos endpoints:** *Mitigación:* toda ruta nueva (`/api/admin/clients`, `/api/admin/settings`, `/api/admin/rag`, `/api/admin/availability-rules`) **debe** invocar `isAdminAuthorized(req)` en su primera línea (regla *Default-Deny*).
  * **FMEA 2 — Envenenamiento del RAG (`IA Trainer`):** Si un texto corrupto o demasiado largo rompe los embeddings al re-indexar, la base vectorial queda incompleta. *Mitigación:* validar longitud/formato de cada chunk antes de borrar o sobrescribir puntos en Qdrant (`upsert` atómico).
  * **FMEA 3 — Desincronización Chat Web vs Interruptor Admin:** Si el chat se activa/desactiva desde `/admin`, `ChatWidget.tsx` debe consultar el estado real (`/api/chat/status`) sin exponer datos internos.

---

## 📝 PACK 2: PLANNER — Pipeline, Arquitectura e Invariantes

### 2.1 Flujo de Ciclo de Vida Comercial (CRM $\rightarrow$ Cliente $\rightarrow$ MRR)

```mermaid
stateDiagram-v2
    [*] --> nuevo_lead
    nuevo_lead --> consultoria_agendada : Reserva en CalendarView / Chat
    consultoria_agendada --> diagnostico_hecho : Sesión completada + notas
    diagnostico_hecho --> propuesta_enviada : Setup € + MRR € definidos
    propuesta_enviada --> cliente_activo : Alta en Cartera + Onboarding + MRR
    propuesta_enviada --> descartado : Sin encaje / Rechazada
    nuevo_lead --> descartado : No cualifica
```

### 2.2 Invariantes Obligatorias
1. **Default-Deny Administrativo:** Ningún dato de leads, clientes, facturación, conversaciones o configuración del sistema puede renderizarse ni devolverse sin cookie `HttpOnly` válida (`agencialquimia_admin_token`).
2. **Fuente Única de Verdad en MongoDB:** Las reglas de horario, el interruptor del Chat Web (`chat_enabled`) y los chunks de conocimiento residen en MongoDB (`mdb-agencialquimia`) para persistir entre despliegues serverless en Vercel.
3. **Zero Double-Booking Preservado:** Las mejoras en `availability_rules` (buffers entre citas y tope diario) deben respetar siempre el índice único parcial `idx_unique_active_slot`.
4. **Re-indexación Segura en Qdrant:** Si falla la generación de embeddings (ej. GPU apagada o sin `LLM_API_KEY`), el sistema mantiene los documentos intactos en MongoDB y reporta el error explícito sin dejar Qdrant vacío.

---

## 🗺️ Mapa de Trabajo por Fases (Roadmap)

### Fase 1: CRM y Pipeline Comercial (Área 1)
- [x] Ampliar `types/admin.ts` con el modelo completo de Lead (`pipeline_stage`, `estimated_setup`, `estimated_mrr`, `pain_point`, `current_stack`, `notes`, `utm_source`).
- [x] Actualizar `app/api/leads/route.ts` (`PATCH` y `DELETE` protegidos) para mover etapas del pipeline, guardar notas y actualizar importes estimados.
- [x] Crear `components/admin/LeadsPipeline.tsx` con vista Kanban / Tabla filtrable por etapa, ficha lateral 360° del prospecto y botón directo **"Convertir a Cliente Activo"**.

### Fase 2: Agenda Inteligente y Reglas desde UI (Área 2)
- [x] Extender `lib/calendar/availability.ts` para soportar reglas dinámicas desde MongoDB (`availability_rules`), margen entre citas (`buffer_minutes`, ej. `15 min`) y límite máximo de citas por día (`max_daily_appointments`).
- [x] Crear `app/api/admin/availability-rules/route.ts` (`GET`, `PUT` protegidos) para guardar horarios semanales y buffers desde el panel.
- [x] Integrar un subpanel de **"Configurar Horarios y Buffers"** dentro de `components/admin/CalendarView.tsx`.

### Fase 3: Clientes Activos, Onboarding y Control de MRR (Área 3)
- [x] Crear colección `clients` en MongoDB (`lib/db/mongodb.ts`) con plan contratado (`Esencial`, `Operacional`, `Ecosistema`), `setup_paid`, `mrr_amount`, `billing_day`, `domain`, `onboarding_steps` y estado (`activo`, `pausado`, `baja`).
- [x] Crear `app/api/admin/clients/route.ts` (`GET`, `POST`, `PATCH`, `DELETE` protegidos) y cálculos agregados de MRR total, setups del mes y próximos cobros.
- [x] Crear `components/admin/ClientsMrrView.tsx` con tarjetas KPI financieras (MRR, ARR proyectado, clientes activos), tabla de cartera y checklist interactivo de Onboarding por cliente.

### Fase 4: IA Trainer y Gestor Visual de Qdrant (Área 4)
- [x] Crear colección `knowledge_docs` en MongoDB como fuente maestra editable de los fragmentos (`title`, `category`, `content`, `active`).
- [x] Crear `app/api/admin/rag/route.ts` (`GET`, `POST`, `DELETE` + acción `reindex`) para editar documentos y disparar `upsertKnowledgeChunks()` hacia Qdrant Cloud directamente desde `/admin`.
- [x] Crear `components/admin/AiTrainerView.tsx` con editor de conocimiento, botón **"Re-indexar en Qdrant"** con feedback de estado y visor de sesiones recientes (`conversation_sessions`).

### Fase 5: Centro de Control Técnico, Feature Flags y Wiring (Área 5)
- [x] Crear colección `system_settings` en MongoDB y endpoint `app/api/admin/settings/route.ts` (`GET`/`PUT` protegidos) + endpoint público ligero `GET /api/chat/status` para consultar `chat_enabled`.
- [x] Conectar `components/ChatWidget.tsx` con `/api/chat/status` para activar o pausar el chat desde `/admin` sin necesidad de hacer `git push`.
- [x] Crear `app/api/admin/health/route.ts` (protegido) para comprobar latencia real de MongoDB Atlas, Qdrant Cloud y LLM/Ollama, y renderizar `components/admin/SystemSettingsView.tsx`.
- [x] Integrar las 5 vistas en `app/admin/page.tsx` con métricas reales consolidadas en la pestaña **Dashboard**.

### Fase 6: Verificación Nivel 4 (`PACK 3` + `PACK 4`)
- [x] Añadir tests en `__tests__/` para: transición de Lead a Cliente, cálculo de buffers en `availability.ts`, bloqueo `401` en todas las nuevas rutas `/api/admin/*` y persistencia de `system_settings`.
- [x] Ejecutar `npx tsc --noEmit`, `npm run lint`, `npm test` y `npm run build` sin errores.
- [x] Realizar auditoría Red Teaming (intentos de acceso sin cookie, payloads inválidos en RAG/Clientes) y verificación WCAG 2.1 AA / responsividad en móvil y escritorio.
- [ ] Solicitar confirmación explícita antes de ejecutar `git push` a `main`.

---

## ⚙️ Métodos Aplicados (Code Refinement Suite)

- **Tree of Thoughts (ToT) + 3 Expertos (`PACK 1`):** Evaluadas 3 arquitecturas para el panel (subproyecto externo, Server Actions puras y módulos client + API Routes `/api/admin/*`), seleccionando la Rama C por cohesión con la cookie `HttpOnly` existente y facilidad de testing.
- **Threat Modeling & FMEA (`PACK 1`):** Mitigados riesgos de acceso no autorizado a datos financieros/PII, corrupción de la colección vectorial en Qdrant y desincronización del interruptor del Chat Web.
- **Step-Back + Invariantes (`PACK 2`):** Definido el ciclo comercial completo (`nuevo_lead` $\rightarrow$ `cliente_activo`), persistencia en MongoDB como fuente única de verdad y preservación del índice anti-solapamientos.
- **Chain of Verification (CoVe), TDD & Wiring Check (`PACK 3`):** Se validarán tipos estrictos, rutas protegidas con `401` y lógica de buffers/MRR mediante Vitest antes de cerrar cada fase.
- **Red Teaming & Control Git (`PACK 4`):** Verificación adversaria de endpoints administrativos, contraste WCAG 2.1 AA y parada obligatoria previa a cualquier `git push`.
