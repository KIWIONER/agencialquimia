# Implementation Plan: Web-Chat Comercial 24/7 con RAG Resiliente y Reservas Deterministas

> **Nivel de Complejidad (Code Refinement Suite):** **Nivel 3–4 (Arquitectura Híbrida + Sistema Conversacional con Estado Persistente y RAG Resiliente)**
> **Objetivo:** Activar un Web-Chat en `agencialquimia.com` capaz de atender consultas comerciales y cerrar reservas de consultoría **24/7**, aprovechando la GPU local (`Ollama`) cuando el equipo del administrador está encendido y degradando de forma transparente a búsqueda léxica sobre **Qdrant Cloud** + máquina de estados determinista en **MongoDB Atlas** cuando el equipo está apagado.

---

## 1. Diagnóstico del Estado Actual (Verificado en Código)

1. **Frontend ([components/ChatWidget.tsx](file:///c:/Proyectos/agencialquimia/components/ChatWidget.tsx)):**
   - Widget flotante accesible (WAI-ARIA, `Escape`, autoscroll, efecto typewriter, fallback a WhatsApp).
   - Consulta `/api/chat/status` al montar y permanece bloqueado (`Agente IA en mantenimiento (Próximamente)`) mientras `chat_enabled` sea `false` en `system_settings`.
2. **Orquestador ([lib/agent/orchestrator.ts](file:///c:/Proyectos/agencialquimia/lib/agent/orchestrator.ts)):**
   - Máquina de estados determinista (`idle` → selección fecha → hora → nombre → teléfono → sector → `createConsultancyBooking`) persistida en MongoDB (`conversation_sessions`).
   - **Las reservas ya son 100% independientes del LLM** y funcionan 24/7 en Vercel + MongoDB Atlas.
3. **Motor RAG y Conocimiento ([lib/rag/qdrant.ts](file:///c:/Proyectos/agencialquimia/lib/rag/qdrant.ts), [lib/knowledge/agencialquimia.ts](file:///c:/Proyectos/agencialquimia/lib/knowledge/agencialquimia.ts)):**
   - **Cuello de botella detectado:** `searchKnowledgeChunks(query)` llama primero a `generateEmbedding(query)` usando `Ollama` (`nomic-embed-text`). Si el PC del administrador está apagado, `generateEmbedding` falla/expira sin timeout corto y devuelve `null`, **impidiendo consultar Qdrant Cloud aunque Qdrant esté online 24/7**.
   - Además, `answerBusinessQuestion` salta directo a `deterministicKnowledgeFallback(question)` (reglas estáticas cortas) sin aprovechar los documentos cargados en Qdrant desde el Entrenador IA (`/admin`).

---

## 2. PACK 1: ARCHITECT — Comparativa ToT y Panel de 3 Expertos

### Árbol de Pensamiento (Tree of Thoughts — 3 Alternativas)

| Opción | Enfoque | Ventajas | Riesgos / Costes | Decisión |
| :--- | :--- | :--- | :--- | :--- |
| **A. GPU-Only (`Ollama`)** | Depender siempre de `https://ia.agencialquimia.com` para embeddings y chat. | Cero coste en APIs externas. | Si el PC se apaga o reinicia, Qdrant queda inaccesible y solo hay 4 respuestas estáticas. | ❌ Descartada |
| **B. Cascada Híbrida: `Ollama` + Búsqueda Léxica en Qdrant Cloud ("Modo Guardia")** | Timeout corto en `Ollama` (2.5s embeddings / 8s chat). Si está offline, busca por keywords normalizadas sobre los payloads de Qdrant Cloud y devuelve la respuesta oficial + `quickReplies` de reserva. | **0 € extra**, 100% independiente de terceros para el modo guardia, aprovecha todo lo entrenado en `/admin` (Qdrant), reservas 24/7 intactas. | En modo guardia la redacción no es generativa (muestra el bloque oficial de Qdrant estructurado). | ✅ **Elegida (Fase 1)** |
| **C. Cascada `Ollama` → API Cloud (Gemini/Groq)** | Si `Ollama` falla, llamar a una API LLM externa de pago/cuota. | Redacción generativa 24/7. | Requiere gestionar otra API key/cuota y los espacios vectoriales de embeddings distintos no son compatibles con los vectores `nomic-embed-text` ya guardados en Qdrant. | ⏳ Opcional futura |

### Revisión de los 3 Expertos + Threat Modeling IA
* **UX/UI:** El usuario no debe notar pantallas de carga de 15 segundos si el PC está apagado; el timeout de detección offline debe ser corto (~2.5s–3s en embeddings). En el `ChatWidget`, ofrecer chips iniciales (`"¿Qué servicios ofrecéis?"`, `"Ver demos"`, `"Reservar consultoría"`) acelera la conversión incluso en modo guardia.
* **Dev Lead:** Separar claramente `searchKnowledgeChunks` (vectorial) de `searchKnowledgeByKeywords` (léxica sobre Qdrant `scroll`) y normalizar texto (minúsculas, sin tildes, eliminación de stopwords) para un scoring robusto en español y variantes informales.
* **Sec Specialist (OWASP LLM Top 10):**
  * *Prompt Injection / System Prompt Leakage:* Mantener `systemPrompt` acotado y no exponer errores crudos de red, URLs internas del túnel (`ia.agencialquimia.com`) ni tokens al cliente web.
  * *DoS / Abuso de GPU:* Mantener `checkRateLimit` en `/api/chat` (25 req/min/IP) y límite máximo de longitud de mensaje (`<= 800` caracteres).
  * *PII en logs:* No registrar teléfonos ni mensajes privados completos en telemetría pública; registrar únicamente eventos técnicos (`rag_offline_guard_mode`, latencia y estado).

---

## 3. PACK 2: PLANNER — Diseño Técnico y Máquina de Estados

### Flujo de Respuesta 24/7 (`sequenceDiagram`)

```mermaid
sequenceDiagram
    participant U as Usuario Web
    participant CW as ChatWidget
    participant ORQ as Orchestrator (MongoDB)
    participant RAG as Qdrant + Ollama
    participant TR as Telemetría

    U->>CW: Mensaje / Click en QuickReply
    CW->>ORQ: POST /api/chat
    alt Intención de reserva o flujo activo
        ORQ->>ORQ: Máquina de estados determinista (24/7)
        ORQ-->>CW: Fechas/Horas reales o Confirmación cita
    else Consulta comercial / FAQ
        ORQ->>RAG: 1. Intentar Embedding Ollama (timeout 2.5s)
        alt PC encendido (Ollama OK)
            RAG->>RAG: Búsqueda vectorial Qdrant + LLM qwen2.5:14b
            RAG-->>ORQ: Respuesta natural generativa
        else PC apagado (Ollama Offline/Timeout)
            RAG->>RAG: searchKnowledgeByKeywords (Qdrant scroll)
            RAG->>TR: Log warning (modo_guardia_qdrant)
            RAG-->>ORQ: Respuesta oficial desde Qdrant + CTA reserva
        end
        ORQ-->>CW: Texto + quickReplies ("Reservar consultoría")
    end
```

### Contratos y Archivos a Modificar

1. **[lib/rag/qdrant.ts](file:///c:/Proyectos/agencialquimia/lib/rag/qdrant.ts)**
   - Añadir `AbortSignal.timeout(2500)` en `generateEmbedding` para `provider === 'ollama'` (evita esperas largas si el túnel está caído).
   - Añadir `searchKnowledgeByKeywords(query: string, limit = 3): Promise<KnowledgeChunk[]>`:
     - Normaliza texto (NFKD sin tildes, minúsculas, tokenización `>= 3` chars sin stopwords básicas).
     - Ejecuta `getQdrantClient().scroll(COLLECTION_NAME, { limit: 100, with_payload: true, with_vector: false })`.
     - Puntúa coincidencias en `title` (peso x3), `category` (peso x2) y `content` (peso x1) + bonus por coincidencia de frase exacta.
     - Devuelve los `limit` chunks mejor puntuados (`score > 0`).
2. **[lib/knowledge/agencialquimia.ts](file:///c:/Proyectos/agencialquimia/lib/knowledge/agencialquimia.ts)**
   - Actualizar `answerBusinessQuestion`:
     - Añadir retorno estructurado o mantener firma `Promise<{ text: string; mode: 'llm' | 'qdrant_guard' | 'fallback' }>` (o helper compatible `answerBusinessQuestionWithMeta`) para que el orquestador sepa si usar `quickReplies` de respaldo y registrar telemetría.
     - Si el LLM falla/expira (timeout reducido a `8000ms` para Vercel serverless):
       1. Llamar a `searchKnowledgeByKeywords(question, 2)`.
       2. Si hay resultados en Qdrant Cloud, construir una respuesta clara y amable combinando el título y contenido del mejor fragmento encontrado (ej. `"📌 **{title}**\n{content}\n\n¿Te gustaría reservar una consultoría gratuita de 30 minutos para verlo aplicado a tu caso?"`).
       3. Si Qdrant no está configurado o no hay match, buscar también por keywords sobre `AGENCIALQUIMIA_CHUNKS` antes del fallback genérico.
3. **[lib/agent/orchestrator.ts](file:///c:/Proyectos/agencialquimia/lib/agent/orchestrator.ts)**
   - Asegurar que cuando `handleIncomingMessage` responda una pregunta en estado `idle`, adjunte `quickReplies` útiles (`"Reservar consultoría"`, `"Ver servicios"`, `"Hablar por WhatsApp"`).
   - **Regla Default-Deny en mensajes mixtos:** verificar que en estados de confirmación o selección (`choosing_date`, `choosing_time`, `collecting_name`, etc.), mensajes con duda o contradicción (ej. `"Sí, pero espera ¿cuánto cuesta?"`) respondan la duda sin confirmar erróneamente una cita ni corromper el borrador en `conversation_sessions`.
4. **[app/api/chat/route.ts](file:///c:/Proyectos/agencialquimia/app/api/chat/route.ts)**
   - Validar longitud máxima del mensaje (`<= 800` chars) y sanitizar entrada.
   - Registrar en `recordTelemetry` cuando la respuesta haya usado modo guardia (`qdrant_guard` / `fallback`) sin guardar PII.
5. **[components/ChatWidget.tsx](file:///c:/Proyectos/agencialquimia/components/ChatWidget.tsx)**
   - Añadir chips de inicio rápido en el primer mensaje de bienvenida (`"¿Qué automatizaciones hacéis?"`, `"Precios y consultoría"`, `"Ver demos"`, `"Reservar cita"`).
   - Añadir botón discreto en la cabecera del chat para **"Nueva conversación"** (resetea `sessionId` y mensajes locales).
   - Mejorar el renderizado de `quickReplies` y formato legible de saltos de línea en las burbujas del bot.
   - Mantener la sincronización con `/api/chat/status` (`chat_enabled` en `/admin`) para que el administrador active/desactive el chat público en un clic.

---

## 4. Estrategia de Pruebas y Edge Cases Críticos (Regla Diseño 3)

La suite de tests en `__tests__/web-chat-24-7.test.ts` (o ampliando `__tests__/orchestrator-and-security.test.ts`) debe validar explícitamente:
1. **Persistencia incremental en MongoDB/LocalStore:** verificar que tras cada turno (`idle` → `choosing_date` → `choosing_time`), la sesión persistida refleja el estado intermedio antes de finalizar la reserva.
2. **Modo Guardia Offline (PC apagado):** simular fallo/timeout de `Ollama` (`fetch` rechazado) con mocks de Qdrant `scroll` devolviendo chunks reales, verificando que:
   - `answerBusinessQuestion` responde con contenido real de Qdrant Cloud en `< 3s` (sin colgarse).
   - El flujo de reserva (`"Quiero reservar una cita"`) completa la reserva determinista igualmente con `Ollama` apagado.
3. **Variantes informales / bilingües:** consultas coloquiales o con faltas/sin tildes (`"cuanto cobrais por un bot"`, `"quero reserva"`, `"donde estais en santiago"`).
4. **Default-Deny / Intenciones mixtas:** mensajes ambiguos durante la reserva (`"Sí, pero antes dime el precio"`, `"No estoy seguro, mejor dime qué servicios tenéis"`) no deben confirmar ni guardar citas erróneas.

---

## 5. 🗺️ Mapa de Trabajo por Fases (Roadmap)

- [x] **Fase 1 — RAG Resiliente 24/7 (`lib/rag/qdrant.ts`):** Añadir timeout corto (2.5s) en `generateEmbedding` para Ollama e implementar `searchKnowledgeByKeywords` usando `scroll` sobre Qdrant Cloud.
- [x] **Fase 2 — Motor de Respuesta en Cascada (`lib/knowledge/agencialquimia.ts`):** Integrar cascada `Ollama LLM → Qdrant Léxico (Modo Guardia) → Fallback Oficial` sin exponer errores internos.
- [x] **Fase 3 — Orquestador, API y Telemetría (`lib/agent/orchestrator.ts`, `app/api/chat/route.ts`):** Añadir `quickReplies` contextuales en respuestas FAQ, validación de longitud de entrada (<=800 chars), manejo seguro de intenciones mixtas y logging en telemetría cuando entre en modo guardia.
- [x] **Fase 4 — UX del Web-Chat (`components/ChatWidget.tsx`):** Incorporar chips de bienvenida, botón de reinicio de chat y renderizado limpio de respuestas multilínea.
- [x] **Fase 5 — Tests Automatizados y Auditoría (`PACK 3` & `PACK 4`):** Crear tests unitarios/integración (modo PC encendido, modo PC apagado, reservas 24/7, intenciones mixtas), ejecutar `npx tsc --noEmit`, `npm run lint`, `npm test`, y verificar el flujo antes de preguntar si habilitar `chat_enabled` y hacer `git push`.

---

## 6. ⚙️ Métodos Aplicados (Code Refinement Suite)

- **PACK 1 (`ARCHITECT`):** Aplicado mediante análisis **Tree of Thoughts (ToT)** comparando 3 arquitecturas (GPU-Only vs Cascada Híbrida Qdrant Léxico vs API Cloud) y evaluación multidisciplinar de **3 Expertos (UX, Dev, Sec)** junto con Threat Modeling OWASP LLM (rate limit, validación de longitud, no fuga de URLs internas ni PII).
- **PACK 2 (`PLANNER`):** Aplicado mediante **Step-Back Prompting** (desacoplando la disponibilidad de la GPU de la disponibilidad de Qdrant Cloud y MongoDB) y diseño explícito de máquina de estados y edge cases (persistencia incremental, consultas sin tildes/informales y *default-deny* en mensajes mixtos).
- **PACK 3 (`CODER`):** Se aplicará en la implementación mediante **Chain of Verification (CoVe)** sobre los tipos reales de `@qdrant/js-client-rest`, `lib/agent/orchestrator.ts` y `components/ChatWidget.tsx`, seguido de pruebas automatizadas (`tsc`, `lint`, `vitest`).
- **PACK 4 (`AUDITOR`):** Se aplicará antes del despliegue mediante revisión de seguridad (XSS/inyección en mensajes, rate-limit, timeout fail-safe) y cumplimiento estricto de la regla de no ejecutar `git push` sin confirmación explícita del usuario.
