/**
 * ==============================================================================
 * Catálogo de Casos de Éxito: lib/content/casos-exito.ts
 * ==============================================================================
 * Descripción:
 *  Fichas técnicas de sistemas reales diseñados y desplegados por
 *  AgenciAlquimia en producción (Cuerpo + Cerebro, seguridad y métricas).
 * ==============================================================================
 */

import type { CaseStudyDetail } from '@/types/caso-exito';

export const CASE_STUDIES_CATALOG: CaseStudyDetail[] = [
  {
    slug: 'fruteria-nexus',
    title: 'Frutería Nexus: Agente Comercial IA y Venta Directa 24/7 por WhatsApp',
    shortTitle: 'Frutería Nexus',
    sector: 'Comercio Local & Alimentación',
    badge: 'E-Commerce Conversacional · Producción',
    seoTitle: 'Caso de Éxito Frutería Nexus: Ventas WhatsApp IA | AgenciAlquimia',
    seoDescription:
      'Arquitectura real de agente comercial IA en WhatsApp y web con LangGraph, FastAPI, Qdrant, Stripe idempotente y verificador de precios en servidor.',
    keywords: [
      'caso de éxito agente comercial WhatsApp IA',
      'Stripe idempotente chatbot ventas',
      'LangGraph FastAPI Qdrant producción',
      'verificador precios post-LLM',
    ],
    summary:
      'Asistente comercial capaz de consultar stock real, armar la cesta de compra y generar enlaces de pago seguro en Stripe en menos de 1 minuto desde WhatsApp y web.',
    problem:
      'Un comercio de alimentación fresca recibía decenas de pedidos diarios por WhatsApp fuera de horario y en horas punta, con errores manuales al calcular totales, roturas de stock y cobros pendientes.',
    solution:
      'Desplegamos un agente conversacional conectado en tiempo real al catálogo y a Stripe. El usuario pregunta disponibilidad, arma su pedido en lenguaje natural y recibe un checkout seguro con verificación determinista de precios.',
    architecture: {
      frontend: 'Next.js (App Router), React, Tailwind CSS, widget conversacional en vivo',
      backend: 'Python + FastAPI con endpoints tipados, webhooks idempotentes de Stripe y WhatsApp Business API',
      aiAndRag: 'LangGraph para flujo comercial con estado + Qdrant para búsqueda semántica de productos',
      storageAndInfra: 'PostgreSQL / Supabase para inventario y pedidos, despliegue serverless con OAuth 2.1',
    },
    securityDecisions: [
      'Verificador determinista post-LLM: el modelo nunca fija precios ni descuentos; todo importe se recalcula contra base de datos en servidor antes de crear la sesión de Stripe.',
      'Idempotencia estricta en webhooks de Stripe para evitar pedidos duplicados ante reintentos de red.',
      'Validación de firma HMAC en webhooks de WhatsApp y aislamiento de sesión por token firmado.',
    ],
    metrics: [
      { value: '100%', label: 'Precios verificados en servidor' },
      { value: '< 1 min', label: 'De consulta a enlace Stripe' },
      { value: '24/7', label: 'Recepción automática de pedidos' },
    ],
    demoUrl: 'https://fruterianexus.vercel.app/',
    relatedVerticalSlug: 'comercios',
    relatedServiceSlug: 'centralita-whatsapp-ia',
    relatedArticleSlug: 'validacion-determinista-post-llm-produccion',
    publishedAt: '2026-11-15',
  },
  {
    slug: 'centro-melros',
    title: 'Centro Melros: Reservas 24/7 y Reducción del 40% en Ausencias en Clínica',
    shortTitle: 'Centro Melros',
    sector: 'Clínicas, Fisioterapia & Wellness',
    badge: 'Salud & Reservas · Producción',
    seoTitle: 'Caso de Éxito Centro Melros: Citas IA Clínicas | AgenciAlquimia',
    seoDescription:
      'Cómo automatizamos la reserva de citas en Google Calendar y recordatorios por WhatsApp para clínicas y centros de bienestar reduciendo ausencias hasta un 40%.',
    keywords: [
      'caso de éxito chatbot clínicas WhatsApp',
      'automatización citas Google Calendar clínica',
      'reducir no-shows fisioterapia WhatsApp',
      'centralita IA salud Galicia',
    ],
    summary:
      'Centralita de atención y agenda automática conectada a Google Calendar que cierra citas fuera de horario y envía recordatorios interactivos 2h antes.',
    problem:
      'Las llamadas sin atender durante sesiones en cabina generaban pérdida de primeras valoraciones, mientras los olvidos de citas dejaban huecos vacíos sin margen de reasignación.',
    solution:
      'Implementamos un flujo determinista de reservas que consulta disponibilidad real por profesional, respeta buffers entre sesiones, confirma por WhatsApp y dispara recordatorios automáticos.',
    architecture: {
      frontend: 'Next.js + interfaz de chat accesible WCAG 2.1 AA',
      backend: 'API Routes Next.js con locks transaccionales anti double-booking',
      aiAndRag: 'Orquestador híbrido con máquina de estados determinista + RAG sobre protocolos del centro',
      storageAndInfra: 'MongoDB Atlas + Google Calendar API + WhatsApp Meta Cloud API',
    },
    securityDecisions: [
      'Bloqueo atómico de franja horaria en servidor para impedir double-booking ante dos solicitudes simultáneas.',
      'Minimización de PII (RGPD): solo se solicita nombre, teléfono y franja horaria, sin almacenar historiales clínicos.',
      'Pre-Guard determinista contra prompt injection antes de invocar el modelo.',
    ],
    metrics: [
      { value: '-40%', label: 'Ausencias sin avisar' },
      { value: '0', label: 'Solapamientos de agenda' },
      { value: '< 3s', label: 'Respuesta por WhatsApp' },
    ],
    demoUrl: 'https://agencialquimia.com/#showcase',
    relatedVerticalSlug: 'clinicas',
    relatedServiceSlug: 'sistemas-reservas-recordatorios',
    relatedArticleSlug: 'arquitectura-reservas-whatsapp-google-calendar',
    publishedAt: '2026-11-20',
  },
  {
    slug: 'alquimia-lms',
    title: 'Alquimia LMS: Tutor IA con RAG Verificable y 38 Evaluaciones Automatizadas',
    shortTitle: 'Alquimia LMS',
    sector: 'Academias & Formación Online',
    badge: 'EdTech & RAG Verificable · Producción',
    seoTitle: 'Caso de Éxito Alquimia LMS: Tutor IA con RAG | AgenciAlquimia',
    seoDescription:
      'Plataforma LMS con tutoría IA basada en temario real, pipeline híbrido en Qdrant, trazabilidad con Langfuse y 38 evals automatizadas (1.00 Context Recall).',
    keywords: [
      'campus LMS con tutor IA',
      'RAG verificable Qdrant Langfuse',
      'evaluación sistemas RAG 1.00 context recall',
      'plataforma formación IA AWS SQS Lambda',
    ],
    summary:
      'Campus virtual con asistente académico que responde exclusivamente sobre el temario oficial del curso, con trazabilidad completa en Langfuse y evaluación continua.',
    problem:
      'Los tutores basados en LLMs genéricos alucinan conceptos fuera de temario o dan respuestas imposibles de auditar por el equipo docente.',
    solution:
      'Construimos un pipeline RAG híbrido (búsqueda densa + léxica) en Qdrant con ingesta asíncrona en AWS y un harness de 38 evaluaciones automáticas antes de cada cambio.',
    architecture: {
      frontend: 'Next.js App Router + visor de lecciones y chat contextual por módulo',
      backend: 'Servicios asíncronos en AWS (S3, SQS, Lambda) para ingesta y chunking de temarios',
      aiAndRag: 'Pipeline RAG híbrido en Qdrant + Langfuse Tracing + 38 evals automatizadas',
      storageAndInfra: 'AWS Cloud + Qdrant Cloud + métricas de Context Recall y Faithfulness',
    },
    securityDecisions: [
      'Aislamiento estricto por curso/cohorte en los filtros de Qdrant para evitar fugas entre temarios.',
      'Observabilidad completa en Langfuse por traza para auditar cada respuesta y coste de tokens.',
      'Política de respuesta abstencionista cuando la similitud documental cae por debajo del umbral.',
    ],
    metrics: [
      { value: '1.00', label: 'Context Recall en evals' },
      { value: '38', label: 'Evaluaciones automatizadas' },
      { value: '100%', label: 'Trazabilidad en Langfuse' },
    ],
    demoUrl: 'https://lms.agencialquimia.com/',
    relatedVerticalSlug: 'comercios',
    relatedServiceSlug: 'webs-ecommerce-campus-lms-ia',
    relatedArticleSlug: 'prototipo-a-produccion-sistemas-multi-agente',
    publishedAt: '2026-11-25',
  },
  {
    slug: 'nexova-solutions',
    title: 'Nexova Solutions: Arquitectura Multi-Agente con Streaming y Human-in-the-Loop',
    shortTitle: 'Nexova Solutions',
    sector: 'Operaciones Internas & Soporte B2B',
    badge: 'Multi-Agente & HITL · Producción',
    seoTitle: 'Caso de Éxito Nexova Solutions: Multi-Agente IA | AgenciAlquimia',
    seoDescription:
      'Arquitectura desacoplada con Next.js, FastAPI, Redis, Celery, LangGraph, RAG en Qdrant, MCP OAuth 2.1 y aprobación humana (HITL) en decisiones críticas.',
    keywords: [
      'arquitectura multi-agente LangGraph producción',
      'Human-in-the-Loop HITL agentes IA',
      'MCP OAuth 2.1 FastAPI Celery Redis',
      'automatización soporte técnico L1 IA',
    ],
    summary:
      'Sistema multi-agente desacoplado para soporte técnico L1 y flujos internos con streaming en tiempo real y pausas obligatorias de aprobación humana (HITL).',
    problem:
      'Un equipo técnico saturado por tickets repetitivos necesitaba automatizar diagnósticos y borradores de acción sin ceder el control de operaciones sensibles en producción.',
    solution:
      'Diseñamos un grafo LangGraph sobre FastAPI + Celery + Redis con streaming incremental hacia Next.js y puntos de interrupción HITL antes de ejecutar herramientas de escritura.',
    architecture: {
      frontend: 'Next.js con consumo de eventos SSE / streaming incremental de estados intermedios',
      backend: 'FastAPI + Redis + Celery para ejecución asíncrona y colas desacopladas',
      aiAndRag: 'LangGraph Multi-Agente + RAG en Qdrant + herramientas MCP con OAuth 2.1',
      storageAndInfra: 'Persistencia de estado por transición de nodo y auditoría completa de acciones',
    },
    securityDecisions: [
      'Aprobación humana obligatoria (HITL) con clasificador default-deny ante mensajes ambiguos.',
      'Autenticación MCP mediante OAuth 2.1 con scopes mínimos por herramienta.',
      'Persistencia incremental de estado en cada nodo para reanudar sin pérdida ante fallos.',
    ],
    metrics: [
      { value: 'HITL', label: 'Control humano en acciones críticas' },
      { value: 'SSE', label: 'Streaming en tiempo real' },
      { value: 'OAuth 2.1', label: 'Scopes por herramienta' },
    ],
    demoUrl: 'https://agencialquimia.com/#showcase',
    relatedVerticalSlug: 'clinicas',
    relatedServiceSlug: 'integracion-total-sistemas',
    relatedArticleSlug: 'prototipo-a-produccion-sistemas-multi-agente',
    publishedAt: '2026-12-01',
  },
  {
    slug: 'kinekids-store',
    title: 'kinekids.store: E-Commerce Headless con Motor de Margen Dinámico en Python',
    shortTitle: 'kinekids.store',
    sector: 'E-Commerce Headless & Retail',
    badge: 'E-Commerce Autónomo · Producción',
    seoTitle: 'Caso de Éxito kinekids.store: E-Commerce Headless | AgenciAlquimia',
    seoDescription:
      'Tienda online headless en Next.js con motor autónomo en Python/FastAPI para ajuste dinámico de precios y márgenes, Stripe idempotente y Supabase.',
    keywords: [
      'e-commerce headless Next.js FastAPI',
      'dynamic pricing Python Stripe Supabase',
      'tienda online automatizada márgenes',
      'arquitectura e-commerce alto rendimiento',
    ],
    summary:
      'Storefront headless de alta conversión acoplado a un motor autónomo en Python que sincroniza catálogo, calcula márgenes dinámicos y procesa pagos seguros en Stripe.',
    problem:
      'Gestionar manualmente cambios de tarifas de proveedor, stock y márgenes en decenas de referencias provocaba ventas con margen negativo y pérdida de competitividad.',
    solution:
      'Separamos la tienda rápida en Next.js (Vercel) del motor de reglas en Python/FastAPI, automatizando la actualización de catálogo, cálculo de PVP y cobro idempotente.',
    architecture: {
      frontend: 'Next.js App Router desplegado en Vercel con renderizado optimizado para Core Web Vitals',
      backend: 'Motor autónomo en Python / FastAPI con reglas de margen dinámico y sincronización programada',
      aiAndRag: 'Enriquecimiento semántico de fichas de producto y categorización automática',
      storageAndInfra: 'Supabase (PostgreSQL) + Stripe (webhooks idempotentes) + contenedores Docker',
    },
    securityDecisions: [
      'Validación estricta de precios y stock en backend antes de emitir la sesión de Stripe Checkout.',
      'Webhooks idempotentes con verificación criptográfica de firma de Stripe.',
      'Separación de credenciales de administración y storefront público.',
    ],
    metrics: [
      { value: '100%', label: 'Margen protegido por reglas' },
      { value: 'Headless', label: 'Next.js + FastAPI desacoplado' },
      { value: '0', label: 'Cobros duplicados en Stripe' },
    ],
    demoUrl: 'https://kinekids.store/',
    relatedVerticalSlug: 'comercios',
    relatedServiceSlug: 'webs-ecommerce-campus-lms-ia',
    relatedArticleSlug: 'validacion-determinista-post-llm-produccion',
    publishedAt: '2026-12-05',
  },
];

export function getCaseStudyBySlug(slug: string): CaseStudyDetail | undefined {
  return CASE_STUDIES_CATALOG.find((item) => item.slug === slug);
}
