/**
 * ==============================================================================
 * Archivo: lib/agent/orchestrator.ts
 * ==============================================================================
 * Descripción:
 *  Orquestador conversacional 100% determinista que reemplaza a n8n.
 *  Gestiona de forma unificada el Chat Web (`web`) y WhatsApp (`whatsapp`)
 *  mediante una máquina de estados persistida en Supabase (`conversation_sessions`).
 * 
 * Flujo Garantizado:
 *  1. Preguntas de negocio -> Base de conocimiento oficial (+ LLM acotado).
 *  2. Solicitud de consultoría -> Días libres reales -> Horas libres reales
 *     (sin solapamiento) -> Datos de contacto -> INSERT atómico en Supabase ->
 *     Doble confirmación por WhatsApp (Cliente + AgenciAlquimia).
 * ==============================================================================
 */

import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import {
  getAvailableDates,
  getAvailableSlots,
  getNowInMadrid,
  isValidIsoDate,
} from '@/lib/calendar/availability';
import { createConsultancyBooking, markAppointmentNotifications } from '@/lib/calendar/bookings';
import { formatSpanishDate, normalizePhoneNumber, sendBookingConfirmations } from '@/lib/whatsapp';
import {
  answerBusinessQuestionWithMeta,
  answerQuickButtonDeterministically,
  KnowledgeAnswerMode,
} from '@/lib/knowledge/agencialquimia';
import { recordTelemetry } from '@/lib/telemetry/logger';
import {
  ChatChannel,
  ConversationSession,
  ConversationState,
  SessionHistoryItem,
} from '@/types/appointment';
import { QuickReply } from '@/types/chat';

export interface IncomingMessageParams {
  channel: ChatChannel;
  sessionKey: string;
  message: string;
  clientPhone?: string;
}

export interface OrchestratorReply {
  text: string;
  state: ConversationState;
  quickReplies?: QuickReply[];
  answerMode?: KnowledgeAnswerMode;
}

/**
 * Obtiene el historial real persistido en servidor para una sesión firmada,
 * evitando confiar en el array `history` enviado por el cliente.
 */
export async function getSessionHistory(sessionKey: string): Promise<SessionHistoryItem[]> {
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const existing = await db
      .collection<ConversationSession>('conversation_sessions')
      .findOne({ session_key: sessionKey }, { projection: { _id: 0, history: 1 } });
    return existing?.history ?? [];
  }

  return getLocalStore().sessions.get(sessionKey)?.history ?? [];
}

function isMidFlowQuestion(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    text.includes('?') ||
    /\b(precio|cuesta|coste|tarifa|presupuesto|servicio|servicios|demo|demos|donde|horario|como funciona|cómo funciona)\b/i.test(
      lower
    )
  );
}

async function loadSession(
  sessionKey: string,
  channel: ChatChannel,
  clientPhone?: string
): Promise<ConversationSession> {
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const existing = await db
      .collection<ConversationSession>('conversation_sessions')
      .findOne({ session_key: sessionKey }, { projection: { _id: 0 } });

    if (existing) {
      return existing;
    }

    const created: ConversationSession = {
      session_key: sessionKey,
      channel,
      state: 'idle',
      draft_date: null,
      draft_time: null,
      draft_name: null,
      draft_phone: clientPhone ? normalizePhoneNumber(clientPhone) : null,
      draft_sector: null,
      history: [],
      updated_at: new Date().toISOString(),
    };

    await db.collection<ConversationSession>('conversation_sessions').insertOne({ ...created });
    return created;
  }

  const localSessions = getLocalStore().sessions;
  const existing = localSessions.get(sessionKey);
  if (existing) return existing;

  const fresh: ConversationSession = {
    session_key: sessionKey,
    channel,
    state: 'idle',
    draft_date: null,
    draft_time: null,
    draft_name: null,
    draft_phone: clientPhone ? normalizePhoneNumber(clientPhone) : null,
    draft_sector: null,
    history: [],
    updated_at: new Date().toISOString(),
  };
  localSessions.set(sessionKey, fresh);
  return fresh;
}

async function saveSession(session: ConversationSession): Promise<void> {
  session.updated_at = new Date().toISOString();
  if (session.history.length > 16) {
    session.history = session.history.slice(-16);
  }

  if (isMongoConfigured()) {
    const db = await getMongoDb();
    await db
      .collection<ConversationSession>('conversation_sessions')
      .updateOne({ session_key: session.session_key }, { $set: session }, { upsert: true });
  } else {
    getLocalStore().sessions.set(session.session_key, session);
  }
}

/**
 * Detecta si el mensaje solicita iniciar una reserva aplicando regla Default-Deny
 * sobre el mensaje completo (rechaza si contiene negación, duda o aplazamiento).
 */
export function isBookingIntent(text: string): boolean {
  const normalized = text.toLowerCase();
  const hasBookingKeyword =
    /\b(reserv|cita|consultor[ií]a|agend|reuni[oó]n|llamada|hueco|disponibil|horario)\b/.test(
      normalized
    );

  if (!hasBookingKeyword) return false;

  const hasNegationOrHesitation =
    /\b(no quiero|todav[ií]a no|a[uú]n no|pero no|mejor no|no estoy seguro|solo quiero saber|primero dime|antes dime)\b/.test(
      normalized
    );

  return !hasNegationOrHesitation;
}

/** Detecta si el usuario quiere cancelar el flujo actual */
function isCancelIntent(text: string): boolean {
  return /\b(cancelar|salir|reiniciar|otra consulta|volver)\b/i.test(text);
}

/** Intenta extraer una fecha YYYY-MM-DD o palabras clave ('hoy', 'mañana') */
function extractDateFromText(text: string): string | null {
  const isoMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch && isValidIsoDate(isoMatch[1])) {
    return isoMatch[1];
  }

  const slashMatch = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(20\d{2}))?\b/);
  if (slashMatch) {
    const { date: today } = getNowInMadrid();
    const year = slashMatch[3] || today.slice(0, 4);
    const month = slashMatch[2].padStart(2, '0');
    const day = slashMatch[1].padStart(2, '0');
    const candidate = `${year}-${month}-${day}`;
    if (isValidIsoDate(candidate)) return candidate;
  }

  const lower = text.toLowerCase();
  if (/\bhoy\b/.test(lower)) {
    return getNowInMadrid().date;
  }
  if (/\bma[nñ]ana\b/.test(lower)) {
    const { date: today } = getNowInMadrid();
    const d = new Date(`${today}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  }

  return null;
}

/** Intenta extraer una hora HH:MM del mensaje (ej. "10:30", "a las 16:00", "11h") */
function extractTimeFromText(text: string): string | null {
  const hhmm = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (hhmm) {
    return `${hhmm[1].padStart(2, '0')}:${hhmm[2]}`;
  }
  const hourOnly = text.match(/\b(?:a las\s+)?([01]?\d|2[0-3])\s*h\b/i);
  if (hourOnly) {
    return `${hourOnly[1].padStart(2, '0')}:00`;
  }
  return null;
}

/** Extrae nombre y teléfono de un texto como "Carlos Ruiz, 604051111" */
function extractContactDetails(text: string, fallbackPhone?: string | null): { name: string | null; phone: string | null } {
  const phoneMatch = text.match(/(?:\+?\d[\d\s-]{7,15}\d)/);
  const extractedPhone = phoneMatch ? normalizePhoneNumber(phoneMatch[0]) : fallbackPhone || null;

  const cleanedName = text
    .replace(/(?:\+?\d[\d\s-]{7,15}\d)/g, '')
    .replace(/[,;|]/g, ' ')
    .replace(/\b(mi nombre es|soy|me llamo|tel[eé]fono|whatsapp)\b/gi, '')
    .trim();

  return {
    name: cleanedName.length >= 2 ? cleanedName : null,
    phone: extractedPhone && extractedPhone.length >= 9 ? extractedPhone : null,
  };
}

/**
 * Procesa cualquier mensaje entrante (Web o WhatsApp) de forma determinista.
 */
export async function handleIncomingMessage(
  params: IncomingMessageParams
): Promise<OrchestratorReply> {
  const message = params.message.trim();
  const session = await loadSession(params.sessionKey, params.channel, params.clientPhone);

  const nowIso = new Date().toISOString();
  const appendHistory = (role: 'user' | 'assistant', content: string) => {
    const item: SessionHistoryItem = { role, content, timestamp: nowIso };
    session.history.push(item);
  };

  appendHistory('user', message);

  // Permitir cancelar o reiniciar en cualquier momento
  if (session.state !== 'idle' && isCancelIntent(message)) {
    session.state = 'idle';
    session.draft_date = null;
    session.draft_time = null;
    const replyText = 'De acuerdo, he cancelado la reserva en curso. ¿En qué más puedo ayudarte sobre AgenciAlquimia?';
    appendHistory('assistant', replyText);
    await saveSession(session);
    return {
      text: replyText,
      state: session.state,
      quickReplies: [{ label: 'Reservar consultoría', value: 'Quiero reservar una consultoría' }],
    };
  }

  // 1. Estado IDLE o CONFIRMED -> Detectar si quiere reservar o preguntar sobre el negocio
  if (session.state === 'idle' || session.state === 'confirmed') {
    const directDate = extractDateFromText(message);

    if (isBookingIntent(message) || directDate) {
      if (directDate) {
        return await handleDateSelection(session, directDate, appendHistory);
      }

      const availableDates = await getAvailableDates(10);
      if (availableDates.length === 0) {
        const noDatesText =
          'Ahora mismo no quedan huecos libres en los próximos 10 días. Escríbenos por WhatsApp al +34 604 051 111 para buscar un hueco prioritario.';
        appendHistory('assistant', noDatesText);
        await saveSession(session);
        return { text: noDatesText, state: 'idle' };
      }

      session.state = 'selecting_date';
      const topDates = availableDates.slice(0, 5);
      const datesList = topDates.map((d) => `• ${d.label} (${d.date})`).join('\n');
      const replyText =
        params.channel === 'whatsapp'
          ? `¡Perfecto! Vamos a agendar tu consultoría gratuita de 30 min.\n\nEstos son los próximos días disponibles:\n${datesList}\n\nResponde con la fecha que prefieras (ej. ${topDates[0].date} o "mañana").`
          : `¡Genial! Vamos a reservar tu consultoría gratuita de 30 minutos. Elige uno de los próximos días disponibles o escribe una fecha:`;

      appendHistory('assistant', replyText);
      await saveSession(session);

      return {
        text: replyText,
        state: session.state,
        quickReplies: topDates.map((d) => ({ label: d.label, value: d.date })),
      };
    }

    // Botones rápidos informativos -> respuesta determinista instantánea;
    // Conversación libre -> LLM natural (con Modo Guardia Qdrant si el PC está apagado)
    const quickAnswer = answerQuickButtonDeterministically(message);
    const answerResult =
      quickAnswer ?? (await answerBusinessQuestionWithMeta(message, session.history));
    appendHistory('assistant', answerResult.text);
    await saveSession(session);

    if (!quickAnswer && answerResult.mode !== 'llm') {
      await recordTelemetry({
        level: 'warn',
        source: 'chat',
        event: 'chat_guard_mode',
        message: `Web-Chat atendido en modo ${answerResult.mode}${answerResult.matchedTitle ? ` (${answerResult.matchedTitle})` : ''}.`,
      }).catch(() => {});
    }

    return {
      text: answerResult.text,
      state: session.state,
      answerMode: answerResult.mode,
      quickReplies: [
        { label: '📅 Reservar consultoría', value: 'Quiero reservar una consultoría' },
        { label: '⚙️ Servicios', value: '¿Qué servicios ofrecéis?' },
        { label: '🚀 Demos', value: '¿Qué demos tenéis?' },
      ],
    };
  }

  // 2. Estado SELECTING_DATE -> Validar fecha elegida y mostrar solo horas libres
  if (session.state === 'selecting_date') {
    const pickedDate = extractDateFromText(message);
    if (!pickedDate) {
      if (isMidFlowQuestion(message)) {
        const sideAnswer = await answerBusinessQuestionWithMeta(message, session.history, {
          includeBookingCta: false,
        });
        const availableDates = await getAvailableDates(7);
        const topDates = availableDates.slice(0, 4);
        const replyText = `${sideAnswer.text}\n\nSeguimos con tu reserva cuando quieras: elige un día o escribe "cancelar".`;
        appendHistory('assistant', replyText);
        await saveSession(session);
        return {
          text: replyText,
          state: session.state,
          answerMode: sideAnswer.mode,
          quickReplies: topDates.map((d) => ({ label: d.label, value: d.date })),
        };
      }
      const availableDates = await getAvailableDates(7);
      const topDates = availableDates.slice(0, 4);
      const replyText =
        'No pude identificar la fecha. Por favor indícamela en formato YYYY-MM-DD (por ejemplo, ' +
        (topDates[0]?.date || getNowInMadrid().date) +
        ') o selecciona una de las opciones:';
      appendHistory('assistant', replyText);
      await saveSession(session);
      return {
        text: replyText,
        state: session.state,
        quickReplies: topDates.map((d) => ({ label: d.label, value: d.date })),
      };
    }

    return await handleDateSelection(session, pickedDate, appendHistory);
  }

  // 3. Estado SELECTING_SLOT -> Validar hora libre y pedir datos de contacto
  if (session.state === 'selecting_slot') {
    // Si el usuario cambió de opinión y escribió otra fecha
    const maybeAnotherDate = extractDateFromText(message);
    if (maybeAnotherDate && maybeAnotherDate !== session.draft_date) {
      return await handleDateSelection(session, maybeAnotherDate, appendHistory);
    }

    const pickedTime = extractTimeFromText(message);
    if (!pickedTime || !session.draft_date) {
      const slots = session.draft_date ? await getAvailableSlots(session.draft_date) : [];
      const replyText = 'Por favor, indica una de las horas disponibles (por ejemplo, 10:30):';
      appendHistory('assistant', replyText);
      await saveSession(session);
      return {
        text: replyText,
        state: session.state,
        quickReplies: slots.slice(0, 6).map((s) => ({ label: s.startTime, value: s.startTime })),
      };
    }

    const slots = await getAvailableSlots(session.draft_date);
    const isFree = slots.some((s) => s.startTime === pickedTime);

    if (!isFree) {
      const replyText =
        slots.length > 0
          ? `La hora ${pickedTime} ya está ocupada o fuera de horario. Elige una de las horas libres:`
          : `Ya no quedan horas libres el ${formatSpanishDate(session.draft_date)}. Elige otro día:`;

      if (slots.length === 0) {
        session.state = 'selecting_date';
        session.draft_date = null;
      }

      appendHistory('assistant', replyText);
      await saveSession(session);
      return {
        text: replyText,
        state: session.state,
        quickReplies: slots.slice(0, 6).map((s) => ({ label: s.startTime, value: s.startTime })),
      };
    }

    session.draft_time = pickedTime;
    session.state = 'collecting_contact';

    const askContactText =
      params.channel === 'whatsapp' && session.draft_phone
        ? `Perfecto, reservamos el *${formatSpanishDate(session.draft_date)}* a las *${pickedTime}*. ¿Cuál es tu nombre completo para confirmar la cita?`
        : `Has elegido el ${formatSpanishDate(session.draft_date)} a las ${pickedTime}. Para confirmar y enviarte la verificación por WhatsApp, indícame tu **nombre y número de WhatsApp** (ej. "Laura Gómez, 604112233"):`;

    appendHistory('assistant', askContactText);
    await saveSession(session);
    return { text: askContactText, state: session.state };
  }

  // 4. Estado COLLECTING_CONTACT -> Insertar en Supabase + Enviar doble WhatsApp
  if (session.state === 'collecting_contact') {
    const { name, phone } = extractContactDetails(message, session.draft_phone);

    if (!name || !phone) {
      const missingText = !phone
        ? 'Necesito un número de WhatsApp válido (9 dígitos o con prefijo +34) junto con tu nombre para enviarte la confirmación.'
        : 'Por favor, dime también tu nombre completo para registrar la consultoría.';
      if (name) session.draft_name = name;
      if (phone) session.draft_phone = phone;
      appendHistory('assistant', missingText);
      await saveSession(session);
      return { text: missingText, state: session.state };
    }

    if (!session.draft_date || !session.draft_time) {
      session.state = 'selecting_date';
      const resetText = 'Se perdió la fecha seleccionada. Por favor, elige de nuevo el día que prefieras.';
      appendHistory('assistant', resetText);
      await saveSession(session);
      return { text: resetText, state: session.state };
    }

    const bookingResult = await createConsultancyBooking({
      clientName: name,
      clientPhone: phone,
      appointmentDate: session.draft_date,
      startTime: session.draft_time,
      source: params.channel === 'whatsapp' ? 'whatsapp' : 'web_chat',
    });

    if (!bookingResult.ok) {
      if (bookingResult.reason === 'SLOT_TAKEN') {
        session.state = 'selecting_slot';
        session.draft_time = null;
        session.draft_name = name;
        session.draft_phone = phone;
        const alternatives = bookingResult.alternatives ?? [];
        const altText =
          alternatives.length > 0
            ? `${bookingResult.message} Estas horas siguen libres para el ${formatSpanishDate(session.draft_date)}:`
            : `${bookingResult.message} Ese día ya no tiene huecos. Por favor elige otra fecha.`;

        if (alternatives.length === 0) {
          session.state = 'selecting_date';
          session.draft_date = null;
        }

        appendHistory('assistant', altText);
        await saveSession(session);
        return {
          text: altText,
          state: session.state,
          quickReplies: alternatives.slice(0, 6).map((s) => ({ label: s.startTime, value: s.startTime })),
        };
      }

      appendHistory('assistant', bookingResult.message);
      await saveSession(session);
      return { text: bookingResult.message, state: session.state };
    }

    // Enviar doble confirmación por WhatsApp (Cliente + AgenciAlquimia)
    const notif = await sendBookingConfirmations(bookingResult.appointment);
    await markAppointmentNotifications(
      bookingResult.appointment.id,
      notif.clientNotified,
      notif.adminNotified
    );

    session.state = 'confirmed';
    session.draft_name = name;
    session.draft_phone = phone;

    const readableDate = formatSpanishDate(bookingResult.appointment.appointment_date);
    const confirmText = [
      `¡Consultoría confirmada, ${name}!`,
      `📅 Día: ${readableDate}`,
      `⏰ Hora: ${bookingResult.appointment.start_time.slice(0, 5)} (hora de España)`,
      notif.clientNotified
        ? `📱 Te hemos enviado un WhatsApp al +${normalizePhoneNumber(phone)} verificando el día y la hora.`
        : `📱 Tu cita ha quedado guardada en nuestro calendario oficial.`,
    ].join('\n');

    appendHistory('assistant', confirmText);
    await saveSession(session);

    return {
      text: confirmText,
      state: session.state,
    };
  }

  return {
    text: '¿En qué puedo ayudarte hoy?',
    state: 'idle',
  };
}

/**
 * Helper compartido para validar una fecha seleccionada y devolver solo sus horas disponibles.
 */
async function handleDateSelection(
  session: ConversationSession,
  dateStr: string,
  appendHistory: (role: 'user' | 'assistant', content: string) => void
): Promise<OrchestratorReply> {
  const slots = await getAvailableSlots(dateStr);

  if (slots.length === 0) {
    const nextDates = (await getAvailableDates(7)).slice(0, 4);
    session.state = 'selecting_date';
    session.draft_date = null;
    const replyText =
      `El ${formatSpanishDate(dateStr)} no tiene huecos disponibles. ` +
      (nextDates.length > 0
        ? 'Estos días sí tienen disponibilidad:'
        : 'Contáctanos por WhatsApp al +34 604 051 111 para buscar un hueco.');

    appendHistory('assistant', replyText);
    await saveSession(session);
    return {
      text: replyText,
      state: session.state,
      quickReplies: nextDates.map((d) => ({ label: d.label, value: d.date })),
    };
  }

  session.state = 'selecting_slot';
  session.draft_date = dateStr;
  session.draft_time = null;

  const replyText =
    session.channel === 'whatsapp'
      ? `Para el *${formatSpanishDate(dateStr)}* tenemos estas horas libres:\n${slots.map((s) => `• ${s.startTime}`).join('\n')}\n\nResponde con la hora que prefieras.`
      : `Para el ${formatSpanishDate(dateStr)} tengo estas horas libres (elige una):`;

  appendHistory('assistant', replyText);
  await saveSession(session);

  return {
    text: replyText,
    state: session.state,
    quickReplies: slots.map((s) => ({ label: s.startTime, value: s.startTime })),
  };
}
