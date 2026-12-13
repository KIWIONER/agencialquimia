/**
 * ==============================================================================
 * Catálogo de Artículos Técnicos: lib/content/articulos.ts
 * ==============================================================================
 * Descripción:
 *  Artículos pilar de ingeniería aplicada, seguridad en LLMs y automatización
 *  en producción para /blog y /blog/[slug].
 * ==============================================================================
 */

import type { ArticleDetail } from '@/types/articulo';

export const ARTICLES_CATALOG: ArticleDetail[] = [
  {
    slug: 'validacion-determinista-post-llm-produccion',
    title: 'Validación determinista post-LLM: cómo evitar que un agente de IA invente precios o citas en producción',
    shortTitle: 'Validación determinista post-LLM',
    category: 'Seguridad IA & Producción',
    readingTimeMinutes: 6,
    publishedAt: '2026-12-01',
    seoTitle: 'Validación Determinista Post-LLM en Producción | AgenciAlquimia',
    seoDescription:
      'Cómo blindar agentes de IA en producción con Pre-Guards, máquinas de estado y verificadores deterministas post-LLM para precios, stock y citas reales.',
    keywords: [
      'validación determinista post-LLM',
      'evitar alucinaciones agentes IA precios',
      'seguridad LLM producción guardrails',
      'OWASP LLM Top 10 agentes comerciales',
    ],
    executiveSummary:
      'Confiar únicamente en el systemPrompt para impedir que un modelo de lenguaje invente tarifas, descuentos o disponibilidad es insuficiente en producción. La arquitectura segura combina un Pre-Guard determinista antes del LLM, una máquina de estados que controla las transiciones y un Post-Verifier que contrasta cada dato crítico contra la fuente de verdad en servidor.',
    sections: [
      {
        id: 'por-que-falla-el-prompt',
        heading: '1. Por qué no basta con pedirlo en el System Prompt',
        paragraphs: [
          'Un modelo de lenguaje predice tokens probables; no ejecuta lógica transaccional ni garantiza invariantes de negocio. Ante usuarios insistentes, mensajes ambiguos o ataques de prompt injection indirecto, un prompt defensivo aislado puede ceder y prometer un descuento inexistente o confirmar una hora ya ocupada.',
          'En AgenciAlquimia aplicamos defensa en profundidad: el modelo redacta respuestas naturales y clasifica intención, pero nunca tiene la última palabra sobre precios, inventario ni disponibilidad de agenda.',
        ],
      },
      {
        id: 'doble-barrera-pre-y-post',
        heading: '2. Doble barrera: Pre-Guard + Verificador Post-LLM',
        paragraphs: [
          'Antes de invocar el LLM, un filtro determinista sanea la entrada y bloquea patrones de inyección o intentos de forzar estados no autorizados. Después de generar la respuesta, el Post-Verifier valida que cualquier tarifa mencionada coincida con el catálogo oficial (97 € / 197 € / 397 € o los precios de base de datos en e-commerce).',
        ],
        codeBlock: {
          language: 'ts',
          code: `export function verifyOfficialPricing(reply: string, allowedPrices: number[]): boolean {
  const matches = reply.match(/\\b(\\d{2,4})\\s*€/g) ?? [];
  return matches.every((token) => {
    const numeric = Number.parseInt(token.replace(/[^\\d]/g, ''), 10);
    return allowedPrices.includes(numeric);
  });
}`,
        },
      },
      {
        id: 'cobros-y-citas-en-servidor',
        heading: '3. Cálculos de Stripe y locks de citas siempre en servidor',
        paragraphs: [
          'En sistemas comerciales como Frutería Nexus o kinekids.store, el modelo jamás construye el importe de cobro ni el enlace de pago: solo identifica los SKUs y cantidades, mientras FastAPI recalcula el total en servidor y crea la sesión de Stripe con webhooks idempotentes.',
          'De igual modo, en reservas de clínicas o restaurantes, la disponibilidad se consulta con locks atómicos en base de datos para impedir double-booking.',
        ],
      },
    ],
    relatedVerticalSlug: 'comercios',
    relatedCaseSlug: 'fruteria-nexus',
  },
  {
    slug: 'arquitectura-reservas-whatsapp-google-calendar',
    title: 'Arquitectura de reservas 24/7 en WhatsApp y Google Calendar para clínicas y negocios locales',
    shortTitle: 'Reservas 24/7 WhatsApp + Calendar',
    category: 'Arquitectura & Automatización',
    readingTimeMinutes: 5,
    publishedAt: '2026-12-05',
    seoTitle: 'Arquitectura Reservas WhatsApp y Google Calendar | AgenciAlquimia',
    seoDescription:
      'Diseño técnico de un sistema de citas 24/7 sin double-booking con WhatsApp Meta Cloud API, Google Calendar, buffers y recordatorios anti no-show.',
    keywords: [
      'arquitectura reservas WhatsApp Google Calendar',
      'sistema citas 24/7 sin double-booking',
      'webhooks WhatsApp Meta Cloud API HMAC',
      'recordatorios automáticos clínicas restaurantes',
    ],
    executiveSummary:
      'Un sistema de reservas fiable por WhatsApp requiere desacoplar la conversación natural del motor de disponibilidad. Combinando webhooks firmados con HMAC de Meta, una máquina de estados persistente, buffers entre citas y verificación atómica contra Google Calendar y MongoDB, se eliminan solapamientos y se reduce el ausentismo hasta en un 40%.',
    sections: [
      {
        id: 'webhooks-y-verificacion',
        heading: '1. Webhooks serverless firmados con HMAC (Zero Trust)',
        paragraphs: [
          'Toda petición entrante desde Meta Cloud API debe verificarse con `crypto.timingSafeEqual` usando el secreto oficial de la aplicación (`WHATSAPP_APP_SECRET`) antes de procesar el payload.',
          'Si falta el secreto en producción, el endpoint falla cerrado (`401`/`503`) para evitar inyecciones de mensajes falsos.',
        ],
      },
      {
        id: 'maquina-de-estados',
        heading: '2. Máquina de estados frente a conversaciones libres',
        paragraphs: [
          'Dejar que el LLM gestione fechas en texto libre produce errores de zona horaria y confirmaciones a medias. Nuestra arquitectura guía el flujo por estados explícitos (`selecting_date` → `selecting_slot` → `collecting_contact` → `confirmed`) con regla default-deny ante mensajes contradictorios.',
        ],
        codeBlock: {
          language: 'ts',
          code: `// Transición segura: nunca confirmar si el usuario expresa duda en el mismo mensaje
const hasHesitation = /\\b(pero|aunque|no estoy seguro|luego confirmo)\\b/i.test(userMessage);
if (state === 'confirming' && hasHesitation) {
  return { nextState: 'selecting_slot', action: 'clarify_slot' };
}`,
        },
      },
      {
        id: 'buffers-y-recordatorios',
        heading: '3. Buffers entre citas y recordatorios anti no-show',
        paragraphs: [
          'Cada clínica o restaurante define su `buffer_minutes`, límite diario de citas y franjas cerradas desde el panel administrativo. Dos horas antes de la cita confirmada, el sistema dispara un recordatorio por WhatsApp que permite confirmar o liberar el hueco automáticamente.',
        ],
      },
    ],
    relatedVerticalSlug: 'clinicas',
    relatedCaseSlug: 'centro-melros',
  },
  {
    slug: 'prototipo-a-produccion-sistemas-multi-agente',
    title: 'De prototipo a producción: seguridad, observabilidad y evaluación en sistemas Multi-Agente',
    shortTitle: 'Multi-Agente de prototipo a producción',
    category: 'LLMOps & Multi-Agente',
    readingTimeMinutes: 7,
    publishedAt: '2026-12-09',
    seoTitle: 'Sistemas Multi-Agente en Producción: Seguridad y Evals | AgenciAlquimia',
    seoDescription:
      'Cómo llevar sistemas RAG y Multi-Agente (LangGraph, Qdrant, Langfuse) de demo a producción con evaluaciones automatizadas, OAuth 2.1 y HITL.',
    keywords: [
      'sistemas multi-agente en producción LangGraph',
      'observabilidad RAG Langfuse Qdrant',
      'evaluaciones automatizadas RAG context recall',
      'Human-in-the-Loop OAuth 2.1 agentes IA',
    ],
    executiveSummary:
      'El salto de una demo llamativa a un sistema en producción se decide en tres capas que raramente aparecen en tutoriales: observabilidad por traza, evaluaciones automatizadas antes de desplegar y aislamiento de permisos mediante OAuth 2.1 e interrupciones Human-in-the-Loop (HITL).',
    sections: [
      {
        id: 'observabilidad-y-evals',
        heading: '1. Sin métricas de Context Recall no hay RAG fiable',
        paragraphs: [
          'En Alquimia LMS implementamos un pipeline híbrido en Qdrant instrumentado con Langfuse y respaldado por 38 evaluaciones automatizadas que validan un 1.00 de Context Recall antes de liberar cambios.',
          'Esto permite detectar al instante si un cambio de chunking, embedding o prompt degrada la precisión sobre el temario real.',
        ],
      },
      {
        id: 'hitl-y-desacoplamiento',
        heading: '2. Colas asíncronas, streaming y Human-in-the-Loop (HITL)',
        paragraphs: [
          'Para flujos largos de soporte técnico u operaciones internas (como en Nexova Solutions), desacoplamos la API en FastAPI + Redis + Celery y persistimos cada transición de nodo en LangGraph.',
          'Las acciones de lectura se ejecutan de forma autónoma, pero cualquier herramienta con impacto de escritura queda protegida por un punto de interrupción HITL y tokens OAuth 2.1 con scopes mínimos.',
        ],
      },
      {
        id: 'resiliencia-fallback',
        heading: '3. Resiliencia ante caídas del proveedor LLM',
        paragraphs: [
          'Un negocio no puede quedarse mudo si un proveedor externo sufre latencia o si una GPU local está en mantenimiento. En AgenciAlquimia diseñamos modos de guardia deterministas que mantienen operativa la recogida de datos y reservas aun sin respuesta del modelo generativo.',
        ],
      },
    ],
    relatedVerticalSlug: 'restaurantes',
    relatedCaseSlug: 'alquimia-lms',
  },
];

export function getArticleBySlug(slug: string): ArticleDetail | undefined {
  return ARTICLES_CATALOG.find((article) => article.slug === slug);
}
