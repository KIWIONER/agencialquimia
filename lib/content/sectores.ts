/**
 * ==============================================================================
 * Catálogo de Verticales por Sector: lib/content/sectores.ts
 * ==============================================================================
 * Descripción:
 *  Fuente de verdad para las páginas verticales de alta intención local:
 *   - /servicios/clinicas
 *   - /servicios/restaurantes
 *   - /servicios/comercios
 *  Cada vertical define casos de uso, flujo de conversación real, métricas,
 *  objeciones y FAQs redactadas desde cero para su sector.
 * ==============================================================================
 */

import type { VerticalDetail } from '@/types/vertical';

export const VERTICALS_CATALOG: VerticalDetail[] = [
  {
    slug: 'clinicas',
    shortName: 'Clínicas y Salud',
    badge: 'Sector Salud · Santiago, Galicia y España',
    h1: 'Automatización WhatsApp y Citas IA para Clínicas en Santiago y Galicia',
    heroSubtitle:
      'Reduce el ausentismo en camilla hasta un 40% y libera a recepción de llamadas repetitivas. Tu clínica responde al instante 24/7, agenda en Google Calendar y envía recordatorios automáticos por WhatsApp Business.',
    localPromise:
      'Implantación presencial en Santiago de Compostela, A Coruña y toda Galicia, o en remoto para clínicas de toda España. Diagnóstico inicial gratuito (0 €) y planes desde 97 €/mes.',
    seoTitle: 'Automatización WhatsApp Clínicas Santiago y Galicia | AgenciAlquimia',
    seoDescription:
      'Centralita WhatsApp IA, reserva de citas en Google Calendar y recordatorios automáticos para clínicas dentales, fisioterapia y estética en Santiago de Compostela, Galicia y España.',
    keywords: [
      'automatización WhatsApp clínicas Santiago',
      'chatbot citas clínicas Galicia',
      'recordatorios citas WhatsApp fisioterapia dental',
      'asistente IA clínicas Santiago de Compostela',
      'reducir ausentismo citas médicas WhatsApp',
    ],
    serviceType: 'Automatización WhatsApp y Gestión de Citas IA para Clínicas',
    useCases: [
      {
        title: 'Confirmación y Recordatorios Anti No-Show',
        problem: 'Pacientes que olvidan su cita de fisioterapia, odontología o estética y dejan un hueco vacío imposible de cubrir.',
        solution: 'Envío automático por WhatsApp 24h y 2h antes con botones de confirmación o reprogramación en 1 clic.',
        impact: 'Hasta un 40% menos de ausencias sin avisar y huecos reasignados al momento.',
      },
      {
        title: 'Agenda 24/7 Conectada a Google Calendar',
        problem: 'Pacientes que escriben a las 22:00 para pedir primera valoración y acaban reservando en otra clínica.',
        solution: 'El agente consulta los huecos reales por especialista/cabina en Google Calendar y cierra la cita sin intervención humana.',
        impact: 'Cero citas perdidas fuera de horario y sin solapamientos ni double-booking.',
      },
      {
        title: 'Pre-triaje Informativo y Preparación de Visita',
        problem: 'Recepción invierte horas explicando si hay que ir en ayunas, tarifas base o documentación previa.',
        solution: 'Base de conocimiento privada (RAG) entrenada solo con los protocolos oficiales de tu clínica.',
        impact: 'Respuestas precisas en menos de 3 segundos sin alucinaciones médicas.',
      },
      {
        title: 'Reprogramación sin Llamadas en Hora Punta',
        problem: 'Líneas colapsadas a primera hora de la mañana para mover citas ya reservadas.',
        solution: 'El propio paciente cambia su hora por WhatsApp respetando los márgenes de antelación configurados.',
        impact: 'Recepción centrada en atender presencialmente al paciente que entra por la puerta.',
      },
    ],
    conversationFlow: {
      channelLabel: 'WhatsApp Business · Clínica Dental / Fisio',
      syncLabel: 'Sincronizado con Google Calendar + Ficha de Paciente',
      messages: [
        {
          sender: 'client',
          text: 'Hola, ¿tenéis hueco mañana por la tarde para una valoración de fisioterapia?',
          meta: '21:14',
        },
        {
          sender: 'agent',
          text: '¡Hola! Sí, mañana tenemos disponibilidad con el equipo de fisioterapia a las 16:30 o a las 18:00. La primera valoración dura 45 minutos. ¿Qué hora te viene mejor?',
          meta: '21:14 · Consulta real Google Calendar',
        },
        {
          sender: 'client',
          text: 'A las 16:30 perfecto, soy Laura Gómez.',
          meta: '21:15',
        },
        {
          sender: 'agent',
          text: 'Cita confirmada para mañana a las 16:30 a nombre de Laura Gómez. Te enviaremos un recordatorio automático por WhatsApp 2 horas antes. ¡Te esperamos!',
          meta: '21:15 · Evento creado + Recordatorio programado',
        },
      ],
    },
    metrics: [
      {
        value: '-40%',
        label: 'Ausencias en consulta',
        detail: 'Gracias a los recordatorios interactivos 24h y 2h antes por WhatsApp.',
      },
      {
        value: '< 3s',
        label: 'Tiempo de respuesta 24/7',
        detail: 'Atiende consultas nocturnas y de fin de semana sin esperar al lunes.',
      },
      {
        value: '0 €',
        label: 'Diagnóstico inicial',
        detail: 'Auditoría de 30 min presencial en Galicia o videollamada en España.',
      },
    ],
    objections: [
      {
        objection: '¿El agente inventa diagnósticos o recomendaciones médicas?',
        answer: 'No. Aplicamos doble barrera determinista (Pre-Guard y Post-Verifier) y un sistema RAG cerrado: el asistente solo responde sobre horarios, servicios, preparación de citas y tarifas oficiales de tu clínica, y deriva cualquier duda clínica al profesional.',
      },
      {
        objection: '¿Cumple con el RGPD sanitario y la privacidad de los pacientes?',
        answer: 'Sí. Trabajamos sobre la API oficial de WhatsApp Business (Meta), cifrado en tránsito, acceso mínimo a datos necesarios para agendar y servidores europeos/controlados sin entrenar modelos públicos con datos de tus pacientes.',
      },
      {
        objection: '¿Tengo que cambiar el programa actual de mi clínica?',
        answer: 'No necesariamente. Empezamos conectando con Google Calendar o el calendario que ya uses en recepción, y si utilizas software específico de gestión clínica, evaluamos su API o webhooks en el diagnóstico gratuito.',
      },
    ],
    demo: {
      title: 'Demo Wellness & Salud (Centro Melros)',
      description: 'Asistente real en producción para reserva de citas, horarios y recordatorios automáticos con Google Calendar.',
      url: 'https://agencialquimia.com/#showcase',
      badge: 'Caso Salud en Vivo',
    },
    relatedServiceSlugs: ['sistemas-reservas-recordatorios', 'centralita-whatsapp-ia'],
    faqs: [
      {
        question: '¿Cómo protege el sistema los datos de salud y el RGPD en una clínica?',
        answer: 'Solo solicitamos los datos mínimos para gestionar la cita (nombre, teléfono y franja horaria), usando la API oficial de Meta y almacenamiento seguro. Tus conversaciones nunca se usan para reentrenar modelos públicos.',
      },
      {
        question: '¿Puedo configurar distintos especialistas, cabinas o duraciones de tratamiento?',
        answer: 'Sí. Configuramos reglas por tipo de servicio (primera valoración, revisión, sesión de 45 o 60 min), buffers entre pacientes y calendarios independientes en Google Calendar.',
      },
      {
        question: '¿Qué pasa si un paciente quiere cancelar o cambiar su cita a última hora?',
        answer: 'Definimos tu política de cancelación (por ejemplo, mínimo 12 o 24 horas antes). Si está en plazo, el agente libera el hueco automáticamente y avisa a recepción; si es urgente, escala la conversación a tu equipo.',
      },
      {
        question: '¿Cuánto tarda en estar funcionando en mi clínica en Santiago o Galicia?',
        answer: 'Entre 7 y 14 días desde el diagnóstico inicial. Nos reunimos presencialmente en Santiago de Compostela/Galicia o en remoto en toda España para dejarlo validado con tu equipo.',
      },
      {
        question: '¿Cuál es el precio mensual y qué incluye?',
        answer: 'El diagnóstico inicial es gratuito (0 €). Los planes de mantenimiento y soporte arrancan en 97 €/mes (Pack Base) y 197 €/mes (Pack Crecimiento con recordatorios avanzados y calendario completo), tras un setup único adaptado a tu clínica.',
      },
    ],
  },
  {
    slug: 'restaurantes',
    shortName: 'Restaurantes y Hostelería',
    badge: 'Sector Hostelería · Santiago, Galicia y España',
    h1: 'Chatbot de Reservas y Atención WhatsApp para Restaurantes en Galicia',
    heroSubtitle:
      'Deja de perder mesas cuando el equipo está en sala o en cocina. Tu restaurante confirma reservas, responde sobre carta, alérgenos y horarios 24/7 por WhatsApp y web, sin comisiones por comensal.',
    localPromise:
      'Implementación presencial en Santiago de Compostela, A Coruña, Vigo y toda Galicia, y en remoto para hostelería de toda España. Sin comisiones por cubierto: tarifa fija desde 97 €/mes.',
    seoTitle: 'Chatbot Reservas Restaurantes Galicia y WhatsApp IA | AgenciAlquimia',
    seoDescription:
      'Automatiza reservas de mesas, respuestas sobre carta, alérgenos y grupos por WhatsApp para restaurantes y hostelería en Santiago de Compostela, Galicia y España. Sin comisiones por reserva.',
    keywords: [
      'chatbot reservas restaurantes Galicia',
      'automatización WhatsApp restaurantes Santiago',
      'reservas mesas WhatsApp sin comisiones',
      'asistente IA hostelería Galicia',
      'bot reservas restaurante Google Calendar',
    ],
    serviceType: 'Chatbot de Reservas y Atención WhatsApp para Restaurantes',
    useCases: [
      {
        title: 'Reservas de Mesas sin Interrumpir el Servicio',
        problem: 'En pleno servicio de comidas o cenas nadie puede coger el teléfono y se pierden mesas para el fin de semana.',
        solution: 'El asistente atiende WhatsApp y web al instante, valida aforo por turno (comida/cena, interior/terraza) y confirma la reserva.',
        impact: 'Más mesas llenas en viernes, sábados y festivos sin distraer al personal de sala.',
      },
      {
        title: 'Respuestas Instantáneas sobre Carta y Alérgenos',
        problem: 'Decenas de mensajes preguntando por menú del día, opciones sin gluten, vegetarianas o si admitís mascotas.',
        solution: 'RAG entrenado con tu carta actualizada, menú semanal y normas del local.',
        impact: 'Clientes informados al segundo y menos mensajes repetitivos para el encargado.',
      },
      {
        title: 'Confirmación Anti No-Show en Reservas de Grupo',
        problem: 'Mesas grandes de 8 o 12 personas que no se presentan y bloquean media sala.',
        solution: 'Recordatorio automático por WhatsApp 3 horas antes pidiendo confirmación rápida o ajuste de comensales.',
        impact: 'Reducción drástica de mesas vacías de última hora y mejor previsión de cocina.',
      },
      {
        title: 'Gestión de Grupos, Eventos y Pedidos para Recoger',
        problem: 'Consultas de menús cerrados para cenas de empresa o encargos de comida para llevar mal anotados.',
        solution: 'Recoge número de personas, fecha, preferencias y alergias de forma estructurada y envía resumen directo al responsable.',
        impact: 'Cero errores en comandas o reservas especiales y respuesta profesional inmediata.',
      },
    ],
    conversationFlow: {
      channelLabel: 'WhatsApp Business · Restaurante / Tapería',
      syncLabel: 'Sincronizado con Turnos de Sala y Aforo',
      messages: [
        {
          sender: 'client',
          text: 'Buenas, ¿tenéis mesa para 4 este sábado a las 21:30 en terraza? Una persona es celíaca.',
          meta: '14:22',
        },
        {
          sender: 'agent',
          text: '¡Hola! Sí, este sábado tenemos mesa disponible para 4 personas en terraza a las 21:30. Contamos con opciones sin gluten en carta y cocina controlada para celíacos. ¿A qué nombre y teléfono confirmo la reserva?',
          meta: '14:22 · Verificación de turno y carta',
        },
        {
          sender: 'client',
          text: 'A nombre de Carlos Pérez.',
          meta: '14:23',
        },
        {
          sender: 'agent',
          text: 'Mesa confirmada para el sábado a las 21:30 (4 personas · terraza · nota: 1 comensal celíaco) a nombre de Carlos Pérez. Te enviaremos un recordatorio 2 horas antes por WhatsApp.',
          meta: '14:23 · Reserva guardada con nota de alérgenos',
        },
      ],
    },
    metrics: [
      {
        value: '0 €',
        label: 'Comisión por cubierto',
        detail: 'Olvídate de pagar por cada comensal a portales externos; tarifa fija mensual.',
      },
      {
        value: '24/7',
        label: 'Reservas en sala llena',
        detail: 'Capta reservas a medianoche o en pleno servicio sin descolgar el teléfono.',
      },
      {
        value: 'ES / GL',
        label: 'Castellano y Gallego',
        detail: 'Atención natural en el idioma en que escriba tu cliente.',
      },
    ],
    objections: [
      {
        objection: '¿Me cobraréis comisión por cada reserva como las plataformas de reservas?',
        answer: 'Nunca. El canal de reservas es 100% tuyo (tu WhatsApp y tu web) con una cuota fija desde 97 €/mes, sin pagar un euro por comensal.',
      },
      {
        objection: '¿Qué pasa si cambio el menú del día o cierro un festivo?',
        answer: 'Puedes actualizar días cerrados, horarios especiales o el menú directamente desde el panel de administración o avisándonos, y el agente lo refleja al instante.',
      },
      {
        objection: '¿Y si alguien quiere reservar para 20 personas o un evento privado?',
        answer: 'Fijamos un límite automático (por ejemplo, reservas directas hasta 8 personas). Para grupos grandes, el agente recopila fecha, pax y presupuesto y te pasa el aviso por WhatsApp para cerrarlo tú personalmente.',
      },
    ],
    demo: {
      title: 'Demo Hostelería & Restauración',
      description: 'Flujo completo de reserva de mesas por turno, recordatorio 2h antes y resolución automática de dudas de carta y alérgenos.',
      url: 'https://agencialquimia.com/#showcase',
      badge: 'Caso Hostelería',
    },
    relatedServiceSlugs: ['sistemas-reservas-recordatorios', 'centralita-whatsapp-ia'],
    faqs: [
      {
        question: '¿Funciona si ya usamos CoverManager, ElTenedor o un libro de reservas propio?',
        answer: 'Sí. Podemos gestionar el flujo completo en un panel propio sincronizado con Google Calendar o integrarnos vía webhook/API si tu software actual lo permite. Lo revisamos en el diagnóstico gratuito.',
      },
      {
        question: '¿Controla turnos dobles de comidas y cenas sin overbooking?',
        answer: 'Sí. Configuramos franjas horarias de comida y cena, duración media de mesa, aforo máximo y límite de reservas simultáneas para evitar cualquier solapamiento.',
      },
      {
        question: '¿Puede responder en gallego, castellano o inglés para turistas en Santiago?',
        answer: 'Sí. El agente detecta automáticamente el idioma del cliente (gallego, castellano o inglés) y responde con total naturalidad.',
      },
      {
        question: '¿Cuánto cuesta implantar el chatbot de reservas para mi restaurante?',
        answer: 'El diagnóstico inicial es gratuito (0 €). Después trabajamos con un setup único de puesta en marcha y mensualidad fija desde 97 €/mes (Base) o 197 €/mes (Crecimiento con recordatorios y calendario avanzado).',
      },
    ],
  },
  {
    slug: 'comercios',
    shortName: 'Comercios y Tiendas',
    badge: 'Comercio Local & E-Commerce · Galicia y España',
    h1: 'Automatización WhatsApp y Venta Directa IA para Comercios en Galicia',
    heroSubtitle:
      'Convierte las consultas de WhatsApp y tu web en pedidos pagados. Tu comercio responde sobre stock y precios reales al instante, arma la cesta y envía enlaces de pago seguro con Stripe 24/7.',
    localPromise:
      'Asesoramiento presencial en Santiago de Compostela y Galicia para comercio de proximidad, y desarrollo remoto para tiendas online de toda España. Planes desde 97 €/mes.',
    seoTitle: 'Automatización WhatsApp Comercios y Tiendas IA Galicia | AgenciAlquimia',
    seoDescription:
      'Asistente comercial IA por WhatsApp y tienda online para comercios locales y e-commerce en Santiago de Compostela, Galicia y España. Stock en tiempo real y cobro seguro con Stripe.',
    keywords: [
      'automatización WhatsApp comercios Galicia',
      'chatbot ventas WhatsApp tienda local Santiago',
      'tienda online con asistente IA España',
      'cobro Stripe por WhatsApp pymes',
      'digitalización comercio local Santiago de Compostela',
    ],
    serviceType: 'Asistente Comercial IA y Venta Directa por WhatsApp para Comercios',
    useCases: [
      {
        title: 'Consulta de Stock y Precios Reales 24/7',
        problem: 'Clientes que preguntan por WhatsApp si queda talla, unidad o producto fresco y pierden interés si tardas horas en contestar.',
        solution: 'El agente consulta tu catálogo real en tiempo real y responde al segundo con disponibilidad y precio verificado en servidor.',
        impact: 'Más ventas cerradas en el momento de mayor intención de compra.',
      },
      {
        title: 'Armado de Pedido y Enlace de Pago Stripe en el Chat',
        problem: 'Pedidos por WhatsApp que requieren múltiples mensajes, transferencias manuales o confirmación de cobro.',
        solution: 'El asistente arma la cesta, calcula el total exacto en servidor y genera un enlace de pago idempotente con Stripe.',
        impact: 'Cobro automático antes de preparar el pedido o envío, sin errores de importe.',
      },
      {
        title: 'Pedidos Recurrentes y Recogida en Tienda (Click & Collect)',
        problem: 'Clientes habituales de alimentación, farmacia o tienda especializada que repiten compra cada semana.',
        solution: 'Flujo ágil para repetir pedido habitual y elegir franja de recogida en tienda o entrega local.',
        impact: 'Mayor recurrencia y ticket medio sin cargar al personal de mostrador.',
      },
      {
        title: 'Sincronización Web + WhatsApp + Facturación/ERP',
        problem: 'Stock desactualizado entre la tienda física, el e-commerce y los pedidos que llegan por mensajería.',
        solution: 'Base de datos unificada (Supabase/PostgreSQL + webhooks) que descuenta stock al confirmar cada pago.',
        impact: 'Adiós a vender productos agotados y control total de márgenes.',
      },
    ],
    conversationFlow: {
      channelLabel: 'WhatsApp Business · Comercio Local / Alimentación',
      syncLabel: 'Sincronizado con Catálogo Real + Stripe',
      messages: [
        {
          sender: 'client',
          text: 'Hola, ¿tenéis disponible la Caja Ensalada Real para recoger hoy?',
          meta: '17:05',
        },
        {
          sender: 'agent',
          text: '¡Hola! Sí, nos quedan 12 unidades en stock de la Caja Ensalada Real (24,90 €). ¿Quieres que te prepare una y te envíe el enlace de pago para recoger hoy?',
          meta: '17:05 · Verificación real de stock y precio',
        },
        {
          sender: 'client',
          text: 'Sí, perfecto, paso a recogerla a las 19:00.',
          meta: '17:06',
        },
        {
          sender: 'agent',
          text: '¡Listo! Aquí tienes tu enlace seguro de pago por Stripe (24,90 €). En cuanto se confirme, reservamos tu caja para las 19:00 en tienda.',
          meta: '17:06 · Checkout Stripe generado + Stock bloqueado',
        },
      ],
    },
    metrics: [
      {
        value: '100%',
        label: 'Precios verificados en servidor',
        detail: 'Verificador determinista post-LLM que impide inventar precios o descuentos.',
      },
      {
        value: '24/7',
        label: 'Venta fuera de horario comercial',
        detail: 'Recibe pedidos y pagos confirmados incluso con la persiana bajada.',
      },
      {
        value: '< 1 min',
        label: 'De consulta a pago Stripe',
        detail: 'Flujo directo sin registros largos ni fricción en móvil.',
      },
    ],
    objections: [
      {
        objection: '¿Puede el chatbot inventar un precio o aplicar un descuento que no existe?',
        answer: 'Imposible. Usamos verificación determinista en servidor después de la respuesta del modelo: los importes y el enlace de Stripe siempre se calculan directamente desde tu base de datos de precios oficial.',
      },
      {
        objection: '¿Sirve si todavía no tengo tienda online y solo vendo en tienda física?',
        answer: 'Sí. Podemos arrancar cargando tu catálogo en un panel sencillo conectado a WhatsApp y Stripe, o construir tu storefront Next.js a medida cuando quieras dar el salto completo.',
      },
      {
        objection: '¿Qué pasa si un cliente pregunta algo muy específico de un producto?',
        answer: 'El agente busca en las fichas técnicas reales de tu catálogo (RAG en Qdrant) y, si falta algún dato o pide un encargo especial, escala la conversación a tu WhatsApp personal con todo el contexto.',
      },
    ],
    demo: {
      title: 'Demos en Vivo: Frutería Nexus & kinekids.store',
      description: 'Agente comercial conectado a catálogo y WhatsApp con Stripe idempotente, junto con arquitectura e-commerce headless en producción.',
      url: 'https://fruterianexus.vercel.app/',
      badge: 'Venta Directa en Producción',
    },
    relatedServiceSlugs: ['centralita-whatsapp-ia', 'webs-ecommerce-campus-lms-ia'],
    faqs: [
      {
        question: '¿Cómo se conecta con mi catálogo de productos y precios?',
        answer: 'Podemos sincronizarlo con tu CSV/Google Sheets, con WooCommerce/Shopify o con una base de datos propia en Supabase/PostgreSQL para que el stock esté siempre al día.',
      },
      {
        question: '¿Los pagos llegan directamente a mi cuenta bancaria?',
        answer: 'Sí. Configuramos tu propia cuenta de Stripe con webhooks idempotentes: cada venta va directa a tu comercio sin intermediarios.',
      },
      {
        question: '¿Sirve para comercios pequeños en Santiago o Galicia con pocos productos o cientos de referencias?',
        answer: 'Sí. Desde tiendas de barrio con 30–50 productos estrella hasta catálogos de cientos de referencias mediante búsqueda semántica en Qdrant.',
      },
      {
        question: '¿Cuánto cuesta y cómo empezamos?',
        answer: 'Hacemos un diagnóstico gratuito de 30 minutos (presencial en Santiago/Galicia o remoto en España). Después cuentas con setup único a medida y planes mensuales desde 97 €/mes (Base), 197 €/mes (Crecimiento) o 397 €/mes (Pro Multi-Agente).',
      },
    ],
  },
];

export function getVerticalBySlug(slug: string): VerticalDetail | undefined {
  return VERTICALS_CATALOG.find((vertical) => vertical.slug === slug);
}
