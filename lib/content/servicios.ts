/**
 * ==============================================================================
 * Archivo: lib/content/servicios.ts
 * ==============================================================================
 * Descripción:
 *  Fuente única de verdad tipada para el catálogo detallado de servicios de
 *  AgenciAlquimia (sincronizada con /servicios/*.md).
 *  Alimenta las rutas /servicios y /servicios/[slug], así como el sitemap y JSON-LD.
 * ==============================================================================
 */

export interface ServiceIntegrationRow {
  category: string;
  systems: string;
  availability: string;
}

export interface ServicePlanRow {
  planName: string;
  setupFee: string;
  monthlyFee: string;
  accessStatus: 'Incluido de serie' | 'Disponible como extra' | 'Plan base + extras aparte';
  scope: string;
  idealFor: string;
  highlighted?: boolean;
  highlightLabel?: string;
}

export interface ServiceDemoRef {
  title: string;
  description: string;
  url?: string;
  isPrivate?: boolean;
}

export interface ServiceFaqItem {
  question: string;
  answer: string;
}

export interface ServiceDetail {
  slug: string;
  order: number;
  badge?: string;
  includedFromPlan: 'Plan Esencial' | 'Plan Operacional' | 'Plan Ecosistema';
  shortTitle: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  summary: string;
  description: string;
  capabilities: string[];
  supportedItemsTitle?: string;
  supportedItems?: string[];
  integrations: ServiceIntegrationRow[];
  plans: ServicePlanRow[];
  extraImplementationNote: string;
  permanencePolicy: {
    minimumTerm: string;
    reason: string;
    afterTerm: string;
    monthlyCoverage: string;
  };
  paymentSteps: {
    step: string;
    title: string;
    detail: string;
  }[];
  relatedDemos: ServiceDemoRef[];
  faqs: ServiceFaqItem[];
}

export const GENERAL_TRANSPARENCY_FAQS: ServiceFaqItem[] = [
  {
    question: '¿Puedo añadir un servicio de un plan superior o algo a medida sin cambiar de plan?',
    answer:
      'Sí. Cada plan (Esencial, Operacional y Ecosistema) incluye un conjunto cerrado de herramientas. Si contratas el Plan Esencial o el Plan Operacional y quieres añadir una funcionalidad superior (por ejemplo, procesamiento de documentos, Campus LMS o panel admin a medida), puedes incorporarla pagando esa implementación extra aparte. Igualmente, en el Plan Ecosistema todo lo incluido viene de serie y cualquier desarrollo adicional fuera de ese alcance se presupuesta como servicio extra.',
  },
  {
    question: '¿Cuál es el compromiso mínimo de permanencia?',
    answer:
      'Todos los planes tienen un compromiso mínimo de 3 meses desde la puesta en producción. Este periodo es necesario para calibrar las respuestas con tráfico real, optimizar los flujos y consolidar el retorno de inversión. Pasados los 3 meses, puedes continuar mes a mes sin permanencia adicional.',
  },
  {
    question: '¿Cómo se realiza el pago del setup y la mensualidad?',
    answer:
      'Primero realizamos una consultoría gratuita de 30 minutos para validar qué plan encaja con tu negocio. Al aprobar la propuesta, se abona el setup único contra factura oficial para iniciar el desarrollo. Una vez desplegado el sistema en producción, se factura la cuota mensual recurrente mediante transferencia bancaria, domiciliación o el enlace de pago acordado.',
  },
  {
    question: '¿Qué incluye exactamente la cuota mensual?',
    answer:
      'La mensualidad cubre el alojamiento en nuestra infraestructura propia, la monitorización de los flujos e integraciones, actualizaciones y soporte técnico continuo en horario laboral de España (Lunes a Jueves de 09:30–13:30 y 16:00–19:00; Viernes de 09:30–14:00).',
  },
  {
    question: '¿Trabajáis solo en Santiago de Compostela o en toda España?',
    answer:
      'Nuestra sede está en Santiago de Compostela (Galicia), pero implantamos sistemas de automatización e IA para pymes y empresas de toda España.',
  },
];

export const SERVICES_CATALOG: ServiceDetail[] = [
  {
    slug: 'centralita-whatsapp-ia',
    order: 1,
    badge: 'MÁS DEMANDADO',
    includedFromPlan: 'Plan Esencial',
    shortTitle: 'Centralita WhatsApp IA',
    title: 'Centralita WhatsApp IA y Agentes Comerciales 24/7',
    seoTitle: 'Centralita WhatsApp IA y Agentes Comerciales 24/7 | AgenciAlquimia',
    seoDescription:
      'Agentes de IA en tu WhatsApp corporativo y web 24/7. Cualifican leads, responden con lenguaje natural y agendan citas en Google Calendar. Desde 97€/mes.',
    keywords: [
      'Centralita WhatsApp IA',
      'Agentes IA WhatsApp empresas España',
      'Chatbot WhatsApp IA Santiago de Compostela',
      'Agente comercial IA 24/7',
      'Automatización WhatsApp pymes',
    ],
    summary:
      'Interacción nativa desde tu número corporativo. Resuelve consultas técnicas, cualifica interesados y coordina citas con lenguaje natural 24/7.',
    description:
      'Implementamos Agentes Comerciales y de Atención al Cliente con Inteligencia Artificial operando directamente sobre tu número corporativo de WhatsApp (y en el chat de tu web en el Plan Operacional). No es un bot rígido de menús: está conectado a la base de conocimientos real de tu empresa (RAG) y a tu calendario para resolver dudas, cualificar leads y cerrar citas o pedidos sin intervención humana.',
    capabilities: [
      'Interacción nativa desde tu número corporativo de WhatsApp los 365 días del año.',
      'Conversación experta y fluida con respuestas acotadas exclusivamente a tu información oficial.',
      'Cualificación automática de leads según servicio, presupuesto, urgencia o ubicación.',
      'Agendado directo de citas en Google Calendar sin solapamientos.',
      'Soberanía y seguridad de datos en infraestructura propia gestionada.',
      'Notificaciones automáticas y derivación al equipo humano en casos complejos (desde Plan Operacional).',
    ],
    integrations: [
      {
        category: 'Mensajería',
        systems: 'WhatsApp Business (número corporativo)',
        availability: 'Todos los planes',
      },
      {
        category: 'Multicanal Web',
        systems: 'Widget conversacional IA embebido en tu página web',
        availability: 'Plan Operacional y Ecosistema',
      },
      {
        category: 'Calendario y Citas',
        systems: 'Google Calendar (disponibilidad real, reservas y recordatorios)',
        availability: 'Todos los planes',
      },
      {
        category: 'Base de Conocimiento (RAG)',
        systems: 'Tarifas, catálogos, FAQs y documentación corporativa',
        availability: 'Todos los planes (memoria profunda en Ecosistema)',
      },
      {
        category: 'CRM y Alertas',
        systems: 'CRM básico de captación de leads y avisos al equipo',
        availability: 'Plan Operacional y Ecosistema',
      },
      {
        category: 'Automatización y APIs',
        systems: 'Flujos personalizados (n8n, webhooks, conexión con ERP/inventario)',
        availability: 'Plan Operacional y Ecosistema',
      },
    ],
    plans: [
      {
        planName: 'Plan Esencial',
        setupFee: '800 € (pago único)',
        monthlyFee: '97 €/mes',
        accessStatus: 'Incluido de serie',
        scope: 'Incluye Agente IA en WhatsApp, web corporativa con formulario, Google Calendar, hosting propio y soporte mensual. Si necesitas Chat IA en web o CRM, se contratan como implementación extra.',
        idealFor: 'Autónomos y clínicas pequeñas',
      },
      {
        planName: 'Plan Operacional',
        setupFee: '1.800 € (pago único)',
        monthlyFee: '197 €/mes',
        accessStatus: 'Incluido de serie',
        scope: 'Incluye todo lo Esencial + Agente IA multicanal (WhatsApp + Web), procesamiento de documentos, automatizaciones a medida, CRM básico y notificaciones al equipo.',
        idealFor: 'Restaurantes, inmobiliarias y centros médicos',
        highlighted: true,
        highlightLabel: 'MÁS POPULAR',
      },
      {
        planName: 'Plan Ecosistema',
        setupFee: '3.500 € (pago único)',
        monthlyFee: '397 €/mes',
        accessStatus: 'Incluido de serie',
        scope: 'Incluye todo lo anterior + Panel admin a medida, IA avanzada con memoria y contexto profundo, Campus LMS, seguimiento automático y reunión mensual de optimización.',
        idealFor: 'Academias, agencias y empresas con equipo',
      },
    ],
    extraImplementationNote:
      'Cada plan incluye su set cerrado de herramientas. Si partes del Plan Esencial y quieres añadir chat web IA, o si estás en Operacional/Ecosistema y necesitas integraciones adicionales fuera del plan, se presupuesta e implementa como servicio extra.',
    permanencePolicy: {
      minimumTerm: 'Compromiso mínimo de 3 meses desde la puesta en marcha.',
      reason:
        'Los primeros 90 días permiten entrenar y ajustar las respuestas con el tráfico real de tus clientes, optimizar los flujos y consolidar el retorno de inversión.',
      afterTerm: 'Tras los 3 meses iniciales, el servicio continúa mes a mes sin permanencia adicional.',
      monthlyCoverage:
        'Hosting en infraestructura propia, monitorización continua, mantenimiento evolutivo y soporte en horario laboral de España.',
    },
    paymentSteps: [
      {
        step: '01',
        title: 'Diagnóstico Gratuito (0 €)',
        detail: 'Consultoría estratégica de 30 minutos para analizar tu volumen de consultas e integraciones.',
      },
      {
        step: '02',
        title: 'Setup Único Inicial',
        detail: 'Abono del setup del plan elegido (800 €, 1.800 € o 3.500 €) contra factura oficial antes de iniciar la configuración.',
      },
      {
        step: '03',
        title: 'Mensualidad Recurrente',
        detail: 'Facturación mensual (97 €, 197 € o 397 €/mes) una vez desplegado en producción, mediante transferencia, domiciliación o enlace acordado.',
      },
    ],
    relatedDemos: [
      {
        title: 'Venta Directa (Frutería Nexus)',
        description: 'Catálogo inteligente + Agente de ventas 24/7 en WhatsApp.',
        url: 'https://fruterianexus.agencialquimia.com/',
      },
      {
        title: 'Wellness & Salud (Centro Melros)',
        description: 'Atención automatizada y agenda inteligente con recordatorios.',
        url: 'https://centromelros.agencialquimia.com/',
      },
    ],
    faqs: [
      {
        question: '¿Pierdo mi número actual de WhatsApp o tengo que cambiarlo?',
        answer: 'No. Integramos la centralita para operar desde tu número corporativo habitual.',
      },
      {
        question: '¿Puede el agente inventarse precios o respuestas?',
        answer:
          'No. Configuramos el agente con arquitectura RAG acotada para que responda exclusivamente con tus tarifas, horarios y datos oficiales aprobados.',
      },
      {
        question: '¿Qué ocurre si un cliente pide hablar con una persona?',
        answer:
          'El agente detecta la solicitud o la complejidad del caso y notifica automáticamente a tu equipo con el contexto de la conversación (Plan Operacional y Ecosistema).',
      },
    ],
  },
  {
    slug: 'gestion-inteligente-documentos',
    order: 2,
    includedFromPlan: 'Plan Operacional',
    shortTitle: 'Gestión de Documentos',
    title: 'Gestión Inteligente de Documentos (OCR + IA)',
    seoTitle: 'Automatización y Gestión Inteligente de Documentos con IA | AgenciAlquimia',
    seoDescription:
      'Extracción automática de datos en facturas, albaranes y notas simples mediante lectura inteligente de PDF e imagen sincronizada con tu base de datos.',
    keywords: [
      'Gestión inteligente de documentos IA',
      'Automatización facturas albaranes IA',
      'Extracción datos notas simples PDF',
      'OCR inteligente pymes España',
      'Automatización documental Santiago de Compostela',
    ],
    summary:
      'Procesamiento inteligente de registros oficiales. Extracción automatizada de datos en Notas Simples, Facturas y Albaranes para eliminar errores manuales.',
    description:
      'Automatizamos la lectura, extracción, validación y volcado de datos desde documentos operativos y registros oficiales hacia tus sistemas internos. Transformamos PDFs e imágenes en registros estructurados listos para tu base de datos, CRM o ERP.',
    capabilities: [
      'Lectura inteligente de PDFs digitales, documentos escaneados y fotografías móviles.',
      'Extracción estructurada de campos clave (CIF/NIF, fechas, importes, conceptos, referencias o cargas registrales).',
      'Eliminación de errores humanos de carga manual y ahorro de horas administrativas.',
      'Sincronización automática con bases de datos, hojas de cálculo, CRM o ERP.',
      'Alertas automáticas al equipo ante documentos incompletos o discrepancias.',
    ],
    supportedItemsTitle: 'Documentos soportados habitualmente',
    supportedItems: [
      'Facturas de proveedores y clientes',
      'Albaranes de entrega y recepción de mercancía',
      'Notas Simples y registros oficiales',
      'Partes de trabajo, formularios y contratos en PDF o imagen',
    ],
    integrations: [
      {
        category: 'Canales de Entrada',
        systems: 'Correo electrónico, WhatsApp, carpetas compartidas o formularios web',
        availability: 'Plan Operacional y Ecosistema',
      },
      {
        category: 'Bases de Datos y Hojas',
        systems: 'Bases de datos SQL/NoSQL, Google Sheets, Airtable, CRM',
        availability: 'Plan Operacional y Ecosistema',
      },
      {
        category: 'ERP y Facturación',
        systems: 'Conexión vía API, webhooks o flujos n8n hacia tu sistema de gestión',
        availability: 'Plan Operacional y Ecosistema',
      },
      {
        category: 'Supervisión',
        systems: 'Notificaciones al equipo y Panel Admin a medida',
        availability: 'Notificaciones en Operacional / Panel a medida en Ecosistema',
      },
    ],
    plans: [
      {
        planName: 'Plan Esencial',
        setupFee: '800 € + extra',
        monthlyFee: '97 €/mes + extra',
        accessStatus: 'Disponible como extra',
        scope: 'No incluido de serie en Plan Esencial. Si tienes el Plan Esencial y quieres procesar documentos, debes abonar esta implementación como servicio extra.',
        idealFor: 'Negocios con Plan Esencial que necesitan solo un flujo documental puntual',
      },
      {
        planName: 'Plan Operacional',
        setupFee: '1.800 € (pago único)',
        monthlyFee: '197 €/mes',
        accessStatus: 'Incluido de serie',
        scope: 'Procesamiento automático de documentos incluido de serie junto a Agente IA multicanal, CRM básico, automatizaciones y notificaciones al equipo.',
        idealFor: 'Inmobiliarias, asesorías, restaurantes y centros médicos',
        highlighted: true,
        highlightLabel: 'INCLUIDO DESDE ESTE PLAN',
      },
      {
        planName: 'Plan Ecosistema',
        setupFee: '3.500 € (pago único)',
        monthlyFee: '397 €/mes',
        accessStatus: 'Incluido de serie',
        scope: 'Todo lo Operacional + Panel admin a medida para auditoría documental, IA avanzada con memoria profunda y reunión mensual de optimización.',
        idealFor: 'Empresas con alto volumen documental, agencias y equipos',
      },
    ],
    extraImplementationNote:
      'El procesamiento automático de documentos se incluye de serie a partir del Plan Operacional. Si contratas el Plan Esencial y quieres añadirlo, o si en Operacional/Ecosistema necesitas conectores ERP específicos fuera de alcance, se abona como implementación extra.',
    permanencePolicy: {
      minimumTerm: 'Compromiso mínimo de 3 meses desde el despliegue.',
      reason:
        'Permite calibrar la extracción con las plantillas reales de tus proveedores o registros y estabilizar el volcado en producción.',
      afterTerm: 'Sin permanencia adicional obligatoria tras los primeros 3 meses.',
      monthlyCoverage: 'Alojamiento en infraestructura propia, monitorización de flujos y soporte técnico mensual.',
    },
    paymentSteps: [
      {
        step: '01',
        title: 'Diagnóstico Gratuito (0 €)',
        detail: 'Revisamos muestras reales de tus documentos y el sistema destino donde deben guardarse.',
      },
      {
        step: '02',
        title: 'Setup Único Inicial',
        detail: 'Abono del setup (1.800 € o 3.500 €, o presupuesto a medida) contra factura oficial al aprobar el proyecto.',
      },
      {
        step: '03',
        title: 'Mensualidad Recurrente',
        detail: 'Cuota mensual (197 € o 397 €/mes) una vez operativo en producción.',
      },
    ],
    relatedDemos: [
      {
        title: 'Inmobiliaria (Acceso bajo demanda)',
        description: 'Cualificación de leads y tratamiento ágil de documentación inmobiliaria tras sesión estratégica.',
        isPrivate: true,
      },
    ],
    faqs: [
      {
        question: '¿Funciona si los proveedores cambian el diseño de su factura o albarán?',
        answer:
          'Sí. Al emplear lectura inteligente basada en modelos de lenguaje en lugar de plantillas rígidas por coordenadas, el sistema interpreta el contexto aunque cambie el diseño.',
      },
      {
        question: '¿Puedo contratar solo la automatización documental?',
        answer:
          'En nuestra consultoría gratuita de 30 minutos podemos valorar si te conviene el Plan Operacional completo o un presupuesto a medida para tu flujo documental.',
      },
    ],
  },
  {
    slug: 'integracion-total-sistemas',
    order: 3,
    includedFromPlan: 'Plan Operacional',
    shortTitle: 'Integración Total de Sistemas',
    title: 'Integración Total de Sistemas y Automatización de Flujos',
    seoTitle: 'Integración Total de Sistemas y Automatización para Pymes | AgenciAlquimia',
    seoDescription:
      'Conectamos web, WhatsApp, agenda, inventario y CRM en un único ecosistema sincronizado. Automatizaciones personalizadas y panel admin a medida.',
    keywords: [
      'Integración de sistemas pymes',
      'Automatización flujos n8n empresas',
      'Conectar WhatsApp CRM inventario',
      'Agencia automatización procesos España',
      'Panel admin a medida IA',
    ],
    summary:
      'Conectamos tu web, WhatsApp, agenda, inventario y CRM en un único ecosistema sincronizado. Lo que pasa en un sitio se actualiza en todos automáticamente.',
    description:
      'Eliminamos las tareas manuales entre herramientas desconectadas. Diseñamos una arquitectura unificada donde cada interacción en tu web, WhatsApp o formularios actualiza al instante tu agenda, inventario, CRM y notificaciones internas.',
    capabilities: [
      'Flujos operativos sincronizados en tiempo real entre canales y herramientas.',
      'Gestión de inventario y catálogo actualizada automáticamente ante pedidos o consultas.',
      'CRM de captación de leads y seguimiento automático comercial sin olvidos.',
      'Notificaciones instantáneas al equipo cuando ocurre un evento clave.',
      'Panel de administración a medida y memoria/contexto profundo en el Plan Ecosistema.',
    ],
    integrations: [
      {
        category: 'Canales de Captación',
        systems: 'Web corporativa, formularios, WhatsApp Business y Chat IA web',
        availability: 'Plan Operacional y Ecosistema',
      },
      {
        category: 'Agendas e Inventario',
        systems: 'Google Calendar, catálogos de producto y stock en tiempo real',
        availability: 'Plan Operacional y Ecosistema',
      },
      {
        category: 'Orquestación y APIs',
        systems: 'n8n, webhooks y conectores API REST a medida',
        availability: 'Plan Operacional y Ecosistema',
      },
      {
        category: 'Control y Analítica',
        systems: 'CRM básico (Operacional) / Panel admin a medida + IA con memoria profunda (Ecosistema)',
        availability: 'Según plan',
      },
    ],
    plans: [
      {
        planName: 'Plan Esencial',
        setupFee: '800 € + extra',
        monthlyFee: '97 €/mes + extra',
        accessStatus: 'Disponible como extra',
        scope: 'Solo incluye web + WhatsApp IA + Google Calendar. Cualquier integración con CRM, inventario o automatización adicional se paga como implementación extra.',
        idealFor: 'Autónomos que añaden una integración puntual',
      },
      {
        planName: 'Plan Operacional',
        setupFee: '1.800 € (pago único)',
        monthlyFee: '197 €/mes',
        accessStatus: 'Incluido de serie',
        scope: 'Incluye automatizaciones personalizadas, CRM básico de leads, notificaciones al equipo, agente multicanal y procesamiento documental. Panel a medida aparte.',
        idealFor: 'Pymes en crecimiento, restaurantes, inmobiliarias y centros médicos',
      },
      {
        planName: 'Plan Ecosistema',
        setupFee: '3.500 € (pago único)',
        monthlyFee: '397 €/mes',
        accessStatus: 'Incluido de serie',
        scope: 'Único plan que incluye de serie Panel admin a medida, IA avanzada con memoria y contexto profundo, seguimiento automático de leads y reunión mensual de optimización.',
        idealFor: 'Academias, agencias y empresas con equipo',
        highlighted: true,
        highlightLabel: 'ECOSISTEMA COMPLETO',
      },
    ],
    extraImplementationNote:
      'El Panel Admin a medida y la IA con memoria profunda son exclusivos de serie en el Plan Ecosistema. Si estás en Plan Esencial u Operacional y los necesitas, o si en Plan Ecosistema requieres conectores adicionales a medida, se contratan pagando esa implementación extra.',
    permanencePolicy: {
      minimumTerm: 'Compromiso mínimo de 3 meses desde la puesta en marcha.',
      reason: 'Garantizar la estabilidad de todas las integraciones bajo carga real y medir el ahorro operativo.',
      afterTerm: 'Renovación mensual libre tras completar el trimestre inicial.',
      monthlyCoverage:
        'Hosting en infraestructura propia, supervisión de conectores/webhooks y soporte mensual (con reunión mensual de optimización en Plan Ecosistema).',
    },
    paymentSteps: [
      {
        step: '01',
        title: 'Diagnóstico Gratuito (0 €)',
        detail: 'Mapeamos tus herramientas actuales y los procesos repetitivos que consumen más horas.',
      },
      {
        step: '02',
        title: 'Setup Único Inicial',
        detail: 'Abono del setup (1.800 € o 3.500 €) al aprobar la arquitectura propuesta.',
      },
      {
        step: '03',
        title: 'Mensualidad Recurrente',
        detail: 'Cuota mensual (197 € o 397 €/mes) tras el despliegue en producción.',
      },
    ],
    relatedDemos: [
      {
        title: 'Venta Directa (Frutería Nexus)',
        description: 'Sincronización de catálogo, pedidos y agente conversacional.',
        url: 'https://fruterianexus.agencialquimia.com/',
      },
    ],
    faqs: [
      {
        question: '¿Tengo que cambiar el software que ya utilizo?',
        answer:
          'No. Conectamos tu web, WhatsApp, Google Calendar, CRM o inventario actual mediante integraciones y webhooks para que trabajen sincronizados.',
      },
      {
        question: '¿Podemos empezar por algo sencillo y ampliar después?',
        answer:
          'Sí. Puedes iniciar en el Plan Esencial o Plan Operacional y escalar hacia el Plan Ecosistema cuando necesites panel propio o memoria profunda.',
      },
    ],
  },
  {
    slug: 'sistemas-reservas-recordatorios',
    order: 4,
    includedFromPlan: 'Plan Esencial',
    shortTitle: 'Reservas y Recordatorios',
    title: 'Sistemas de Reservas y Recordatorios Automáticos',
    seoTitle: 'Sistemas de Reservas Automáticas con IA y Google Calendar | AgenciAlquimia',
    seoDescription:
      'Agendas inteligentes en WhatsApp y web conectadas a Google Calendar con recordatorios automáticos. Reduce el ausentismo hasta un 40%. Desde 97€/mes.',
    keywords: [
      'Sistema de reservas automáticas WhatsApp',
      'Reducir ausentismo citas clínicas IA',
      'Agenda automática Google Calendar WhatsApp',
      'Chatbot reservas restaurantes Santiago de Compostela',
    ],
    summary:
      'Agendas autónomas conectadas a Google Calendar con confirmación y recordatorios automáticos que reducen el ausentismo hasta un 40%.',
    description:
      'Automatizamos la gestión completa de citas y reservas desde WhatsApp y la web. El sistema consulta disponibilidad real en Google Calendar, confirma sin solapamientos y envía recordatorios automáticos para minimizar las ausencias.',
    capabilities: [
      'Agendado autónomo 24/7 sin llamadas ni intercambio manual de mensajes.',
      'Cero solapamientos gracias a la lectura y escritura en tiempo real sobre Google Calendar.',
      'Recordatorios automáticos previos a la cita que reducen el ausentismo hasta un 40%.',
      'Reprogramación y cancelación asistida liberando huecos al instante.',
      'Notificaciones al equipo y registro en CRM básico desde el Plan Operacional.',
    ],
    integrations: [
      {
        category: 'Calendario',
        systems: 'Google Calendar (reglas de disponibilidad, franjas y festivos)',
        availability: 'Todos los planes',
      },
      {
        category: 'Canales de Reserva',
        systems: 'WhatsApp Business y formulario web (Chat IA web añadido en Operacional)',
        availability: 'Todos los planes',
      },
      {
        category: 'CRM y Alertas',
        systems: 'CRM básico de clientes y avisos automáticos al equipo',
        availability: 'Plan Operacional y Ecosistema',
      },
      {
        category: 'Gestión Avanzada',
        systems: 'Panel admin a medida para reglas complejas',
        availability: 'Plan Ecosistema',
      },
    ],
    plans: [
      {
        planName: 'Plan Esencial',
        setupFee: '800 € (pago único)',
        monthlyFee: '97 €/mes',
        accessStatus: 'Incluido de serie',
        scope: 'Incluye gestión de citas con Google Calendar, Agente IA WhatsApp y web corporativa. Notificaciones al equipo o CRM se pagan como extra.',
        idealFor: 'Autónomos y clínicas pequeñas',
      },
      {
        planName: 'Plan Operacional',
        setupFee: '1.800 € (pago único)',
        monthlyFee: '197 €/mes',
        accessStatus: 'Incluido de serie',
        scope: 'Todo lo Esencial + Agente IA multicanal (WhatsApp + Web), CRM básico, notificaciones automáticas al equipo y automatizaciones a medida.',
        idealFor: 'Restaurantes, centros médicos y clínicas',
        highlighted: true,
        highlightLabel: 'MÁS POPULAR',
      },
      {
        planName: 'Plan Ecosistema',
        setupFee: '3.500 € (pago único)',
        monthlyFee: '397 €/mes',
        accessStatus: 'Incluido de serie',
        scope: 'Todo lo anterior + Panel admin a medida, seguimiento automático de leads y reunión mensual de optimización.',
        idealFor: 'Clínicas multisede, academias y empresas con equipo',
      },
    ],
    extraImplementationNote:
      'La agenda en Google Calendar y WhatsApp viene desde el Plan Esencial. Cualquier módulo superior (CRM, notificaciones, panel a medida) o regla especial fuera de tu plan se añade como implementación extra.',
    permanencePolicy: {
      minimumTerm: 'Compromiso mínimo de 3 meses desde la puesta en marcha.',
      reason: 'Medir la reducción real de no-shows y afinar los intervalos de recordatorio según tu clientela.',
      afterTerm: 'Continuidad mensual flexible sin permanencia adicional.',
      monthlyCoverage: 'Hosting propio, sincronización continua con Google Calendar y soporte técnico mensual.',
    },
    paymentSteps: [
      {
        step: '01',
        title: 'Diagnóstico Gratuito (0 €)',
        detail: 'Definimos horarios, duración de citas y reglas de reserva en 30 minutos.',
      },
      {
        step: '02',
        title: 'Setup Único Inicial',
        detail: 'Abono del setup (800 €, 1.800 € o 3.500 €) contra factura oficial.',
      },
      {
        step: '03',
        title: 'Mensualidad Recurrente',
        detail: 'Pago mensual (97 €, 197 € o 397 €/mes) desde la activación en producción.',
      },
    ],
    relatedDemos: [
      {
        title: 'Wellness & Salud (Centro Melros)',
        description: 'Agenda de citas inteligente con recordatorios que reduce el ausentismo un 40%.',
        url: 'https://centromelros.agencialquimia.com/',
      },
      {
        title: 'Hostelería & Restaurantes (Acceso bajo demanda)',
        description: 'Reservas autónomas y gestión de comandas disponible tras la llamada de diagnóstico.',
        isPrivate: true,
      },
    ],
    faqs: [
      {
        question: '¿Pueden reservar dos personas a la misma hora?',
        answer: 'No. El agente verifica la disponibilidad real en Google Calendar antes de confirmar cada cita.',
      },
      {
        question: '¿Puedo probar cómo funciona antes de contratar?',
        answer: 'Sí, puedes probar la demo en vivo de Centro Melros sin necesidad de registro.',
      },
    ],
  },
  {
    slug: 'webs-ecommerce-campus-lms-ia',
    order: 5,
    badge: 'INCLUYE EXCLUSIVAS ECOSISTEMA',
    includedFromPlan: 'Plan Ecosistema',
    shortTitle: 'Webs, E-Commerce y LMS IA',
    title: 'Webs, E-Commerce de Alta Conversión y Campus LMS con IA',
    seoTitle: 'Webs, E-Commerce y Campus LMS con Asesores IA Integrados | AgenciAlquimia',
    seoDescription:
      'Webs corporativas, tiendas online con asesor IA de ventas y Campus LMS con Tutor IA 24/7 entrenado con tu temario. Hosting propio incluido.',
    keywords: [
      'Web con asesor IA integrado',
      'E-commerce con asistente IA España',
      'Campus LMS con tutor IA 24/7',
      'Diseño web alta conversión Santiago de Compostela',
    ],
    summary:
      'Plataformas digitales orientadas a conversión con Inteligencia Artificial integrada: webs corporativas, e-commerce con asesor IA y Campus LMS con Tutor IA 24/7.',
    description:
      'Desarrollamos activos digitales rápidos y preparados para convertir visitantes en clientes o alumnos: desde webs corporativas optimizadas hasta tiendas online con asesor conversacional y plataformas de formación Campus LMS con Tutor IA.',
    capabilities: [
      'Web corporativa rápida con formulario de captación y hosting en infraestructura propia (desde Plan Esencial).',
      'E-Commerce con asesor IA integrado que recomienda productos por necesidad y guía la compra.',
      'Campus LMS completo con Tutor IA 24/7 entrenado con todo el temario oficial del curso (Plan Ecosistema).',
      'Panel de administración a medida para gestionar contenidos, leads o alumnos (Plan Ecosistema).',
    ],
    integrations: [
      {
        category: 'Infraestructura',
        systems: 'Hosting en infraestructura propia de alta velocidad y SEO técnico',
        availability: 'Todos los planes',
      },
      {
        category: 'Captación y Citas',
        systems: 'Formularios web + Agente IA WhatsApp + Google Calendar',
        availability: 'Todos los planes',
      },
      {
        category: 'Asesor IA Web / Tienda',
        systems: 'Chat IA embebido conectado a catálogo e inventario',
        availability: 'Plan Operacional y Ecosistema',
      },
      {
        category: 'Formación (LMS)',
        systems: 'Campus LMS con Tutor IA (memoria y contexto profundo) + Panel admin',
        availability: 'Plan Ecosistema',
      },
    ],
    plans: [
      {
        planName: 'Plan Esencial',
        setupFee: '800 € (pago único)',
        monthlyFee: '97 €/mes',
        accessStatus: 'Plan base + extras aparte',
        scope: 'Solo incluye Web corporativa con formulario + WhatsApp IA + hosting. E-Commerce IA o Campus LMS no están incluidos: si los quieres en este plan, se pagan como implementación extra.',
        idealFor: 'Autónomos y despachos (web corporativa base)',
      },
      {
        planName: 'Plan Operacional',
        setupFee: '1.800 € (pago único)',
        monthlyFee: '197 €/mes',
        accessStatus: 'Plan base + extras aparte',
        scope: 'Incluye web + Agente IA multicanal en web y WhatsApp + automatizaciones y CRM básico. Campus LMS y Panel Admin son exclusivos del Plan Ecosistema (o pago extra).',
        idealFor: 'Comercios, e-commerce y negocios locales',
      },
      {
        planName: 'Plan Ecosistema',
        setupFee: '3.500 € (pago único)',
        monthlyFee: '397 €/mes',
        accessStatus: 'Incluido de serie',
        scope: 'Único plan que incluye de serie Campus LMS / plataforma de formación con Tutor IA 24/7, Panel admin a medida, IA con memoria profunda y reunión mensual.',
        idealFor: 'Academias, centros de formación y empresas',
        highlighted: true,
        highlightLabel: 'EXCLUSIVO LMS + PANEL',
      },
    ],
    extraImplementationNote:
      'El Campus LMS con Tutor IA y el Panel Admin a medida solo vienen incluidos en el Plan Ecosistema. Si eliges Plan Esencial o Plan Operacional y quieres añadir funciones de e-commerce avanzado o LMS, debes pagar esa implementación extra. Del mismo modo, en Plan Ecosistema cualquier desarrollo adicional fuera de catálogo se presupuesta aparte.',
    permanencePolicy: {
      minimumTerm: 'Compromiso mínimo de 3 meses desde el lanzamiento.',
      reason: 'Cubrir el despliegue, ajuste del asesor o tutor IA con usuarios reales y optimización inicial.',
      afterTerm: 'Sin permanencia adicional obligatoria pasado el tercer mes.',
      monthlyCoverage: 'Hosting propio, mantenimiento técnico, seguridad y soporte mensual continuo.',
    },
    paymentSteps: [
      {
        step: '01',
        title: 'Diagnóstico Gratuito (0 €)',
        detail: 'Definimos si necesitas web corporativa, e-commerce con asesor IA o Campus LMS.',
      },
      {
        step: '02',
        title: 'Setup Único Inicial',
        detail: 'Pago único de setup (800 €, 1.800 € o 3.500 €) previa emisión de factura para arrancar el desarrollo.',
      },
      {
        step: '03',
        title: 'Mensualidad Recurrente',
        detail: 'Cuota mensual (97 €, 197 € o 397 €/mes) desde la entrega en producción.',
      },
    ],
    relatedDemos: [
      {
        title: 'E-Commerce Pedagógico (KineKids)',
        description: 'Tienda con Asesora Pedagógica IA que recomienda módulos por etapa y guía la compra.',
        url: 'https://kinekids.store/',
      },
      {
        title: 'Formación & Campus (LMS)',
        description: 'Campus con Tutor IA 24/7 que conoce todo tu curso.',
        url: 'https://lms.agencialquimia.com/',
      },
      {
        title: 'Venta Directa (Frutería Nexus)',
        description: 'Catálogo inteligente y ventas automatizadas.',
        url: 'https://fruterianexus.agencialquimia.com/',
      },
    ],
    faqs: [
      {
        question: '¿El hosting está incluido en los planes?',
        answer: 'Sí, todos los planes incluyen alojamiento en nuestra infraestructura propia y soporte mensual.',
      },
      {
        question: '¿Cómo aprende el Tutor IA de un Campus LMS?',
        answer:
          'Se alimenta con la documentación y temario oficial de tu academia para responder dudas de los alumnos 24/7 con precisión.',
      },
    ],
  },
];

export function getServiceBySlug(slug: string): ServiceDetail | undefined {
  return SERVICES_CATALOG.find((s) => s.slug === slug);
}
