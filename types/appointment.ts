/**
 * ==============================================================================
 * Archivo: types/appointment.ts
 * ==============================================================================
 * Descripción:
 *  Contratos e interfaces TypeScript estrictas para el sistema determinista de
 *  consultorías, disponibilidad horaria, sesiones de chat y notificaciones WhatsApp.
 * ==============================================================================
 */

/** Estados posibles de una consultoría reservada */
export type AppointmentStatus = 'confirmed' | 'completed' | 'cancelled' | 'no_show';

/** Canal de origen desde el que se generó la reserva */
export type AppointmentSource = 'web_chat' | 'whatsapp' | 'admin_manual';

/** Estados de la máquina de estados determinista del asistente */
export type ConversationState =
  | 'idle'
  | 'selecting_date'
  | 'selecting_slot'
  | 'collecting_contact'
  | 'confirmed';

/** Canal de comunicación de la sesión */
export type ChatChannel = 'web' | 'whatsapp';

/** Registro completo de una cita en la tabla `appointments` */
export interface Appointment {
  id: string;
  client_name: string;
  client_phone: string;
  client_email: string | null;
  business_sector: string | null;
  notes: string | null;
  appointment_date: string; // YYYY-MM-DD
  start_time: string;       // HH:MM:SS o HH:MM
  end_time: string;         // HH:MM:SS o HH:MM
  timezone: string;
  status: AppointmentStatus;
  source: AppointmentSource;
  whatsapp_client_notified: boolean;
  whatsapp_admin_notified: boolean;
  created_at: string;
  updated_at: string;
}

/** Payload requerido para crear una nueva reserva de consultoría */
export interface CreateAppointmentInput {
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  businessSector?: string;
  notes?: string;
  appointmentDate: string; // YYYY-MM-DD
  startTime: string;       // HH:MM
  durationMinutes?: number;
  source: AppointmentSource;
}

/** Resultado tipado de la operación atómica de reserva */
export type CreateAppointmentResult =
  | { ok: true; appointment: Appointment }
  | { ok: false; reason: 'SLOT_TAKEN' | 'INVALID_DATE' | 'DB_ERROR'; message: string; alternatives?: TimeSlot[] };

/** Franja horaria calculada para mostrar disponibilidad al cliente */
export interface TimeSlot {
  startTime: string; // HH:MM
  endTime: string;   // HH:MM
  available: boolean;
}

/** Regla semanal de horario laboral */
export interface AvailabilityRule {
  id: string;
  day_of_week: number; // 0 (Dom) - 6 (Sáb)
  start_time: string;
  end_time: string;
  slot_duration_minutes: number;
  is_active: boolean;
}

/** Día o franjas bloqueadas manualmente */
export interface BlockedDate {
  id: string;
  blocked_date: string; // YYYY-MM-DD
  reason: string | null;
  blocked_slots: string[] | null;
  created_at: string;
}

/** Mensaje almacenado en el historial de `conversation_sessions` */
export interface SessionHistoryItem {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

/** Sesión persistida en Supabase para Web y WhatsApp */
export interface ConversationSession {
  session_key: string;
  channel: ChatChannel;
  state: ConversationState;
  draft_date: string | null;
  draft_time: string | null;
  draft_name: string | null;
  draft_phone: string | null;
  draft_sector: string | null;
  history: SessionHistoryItem[];
  updated_at: string;
}
