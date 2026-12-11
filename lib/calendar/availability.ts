/**
 * ==============================================================================
 * Archivo: lib/calendar/availability.ts
 * ==============================================================================
 * Descripción:
 *  Motor determinista de cálculo de disponibilidad horaria en zona horaria
 *  `Europe/Madrid`. Soporta reglas semanales configurables, días bloqueados,
 *  margen de descanso entre citas (`buffer_minutes`) y tope diario máximo
 *  (`max_daily_appointments`), preservando Zero Double-Booking.
 * ==============================================================================
 */

import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import { AvailabilitySettings, WeeklyAvailabilityRule } from '@/types/admin';
import { BlockedDate, TimeSlot } from '@/types/appointment';

const MADRID_TZ = 'Europe/Madrid';

/** Horario comercial por defecto: Lunes a Jueves (09:30-13:30, 16:00-19:00) y Viernes (09:30-14:00) */
export const DEFAULT_WEEKLY_RULES: WeeklyAvailabilityRule[] = [
  { day_of_week: 1, start_time: '09:30', end_time: '13:30', slot_duration_minutes: 30, is_active: true },
  { day_of_week: 1, start_time: '16:00', end_time: '19:00', slot_duration_minutes: 30, is_active: true },
  { day_of_week: 2, start_time: '09:30', end_time: '13:30', slot_duration_minutes: 30, is_active: true },
  { day_of_week: 2, start_time: '16:00', end_time: '19:00', slot_duration_minutes: 30, is_active: true },
  { day_of_week: 3, start_time: '09:30', end_time: '13:30', slot_duration_minutes: 30, is_active: true },
  { day_of_week: 3, start_time: '16:00', end_time: '19:00', slot_duration_minutes: 30, is_active: true },
  { day_of_week: 4, start_time: '09:30', end_time: '13:30', slot_duration_minutes: 30, is_active: true },
  { day_of_week: 4, start_time: '16:00', end_time: '19:00', slot_duration_minutes: 30, is_active: true },
  { day_of_week: 5, start_time: '09:30', end_time: '14:00', slot_duration_minutes: 30, is_active: true },
];

export function getDefaultAvailabilitySettings(): AvailabilitySettings {
  return {
    id: 'default',
    rules: DEFAULT_WEEKLY_RULES,
    buffer_minutes: 0,
    max_daily_appointments: 6,
    updated_at: new Date().toISOString(),
  };
}

/**
 * Obtiene la configuración de horarios y buffers desde MongoDB o respaldo local.
 */
export async function getAvailabilitySettings(): Promise<AvailabilitySettings> {
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const doc = await db
      .collection<AvailabilitySettings>('availability_settings')
      .findOne({ id: 'default' }, { projection: { _id: 0 } });
    if (doc) return doc;
    return getDefaultAvailabilitySettings();
  }

  return getLocalStore().availabilitySettings ?? getDefaultAvailabilitySettings();
}

/**
 * Guarda la configuración de horarios, buffers y tope diario desde `/admin`.
 */
export async function saveAvailabilitySettings(
  input: Pick<AvailabilitySettings, 'rules' | 'buffer_minutes' | 'max_daily_appointments'>
): Promise<AvailabilitySettings> {
  const doc: AvailabilitySettings = {
    id: 'default',
    rules: input.rules,
    buffer_minutes: Math.max(0, Math.min(60, input.buffer_minutes)),
    max_daily_appointments: Math.max(1, Math.min(24, input.max_daily_appointments)),
    updated_at: new Date().toISOString(),
  };

  if (isMongoConfigured()) {
    const db = await getMongoDb();
    await db
      .collection<AvailabilitySettings>('availability_settings')
      .updateOne({ id: 'default' }, { $set: doc }, { upsert: true });
  } else {
    getLocalStore().availabilitySettings = doc;
  }

  return doc;
}

export function getNowInMadrid(): { date: string; time: string } {
  const now = new Date();
  const datePart = new Intl.DateTimeFormat('en-CA', {
    timeZone: MADRID_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  const timePart = new Intl.DateTimeFormat('en-GB', {
    timeZone: MADRID_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);

  return { date: datePart, time: timePart };
}

export function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.slice(0, 5).split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function normalizeTime(timeStr: string): string {
  return timeStr.slice(0, 5);
}

export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const parsed = new Date(`${dateStr}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(dateStr);
}

function getDayOfWeek(dateStr: string): number {
  return new Date(`${dateStr}T12:00:00Z`).getUTCDay();
}

/**
 * Calcula los huecos horarios disponibles para una fecha concreta (`YYYY-MM-DD`).
 */
export async function getAvailableSlots(dateStr: string): Promise<TimeSlot[]> {
  if (!isValidIsoDate(dateStr)) {
    return [];
  }

  const nowMadrid = getNowInMadrid();
  if (dateStr < nowMadrid.date) {
    return [];
  }

  const settings = await getAvailabilitySettings();
  const dayOfWeek = getDayOfWeek(dateStr);
  const rules = settings.rules.filter((r) => r.day_of_week === dayOfWeek && r.is_active);

  if (rules.length === 0) {
    return [];
  }

  let blockedEntry: BlockedDate | null = null;
  const activeAppointments: { startMin: number; endMin: number; startStr: string }[] = [];

  if (isMongoConfigured()) {
    const db = await getMongoDb();

    const [dbBlocked, dbAppointments] = await Promise.all([
      db.collection<BlockedDate>('blocked_dates').findOne({ blocked_date: dateStr }),
      db
        .collection<{ start_time: string; end_time?: string }>('appointments')
        .find(
          { appointment_date: dateStr, status: { $ne: 'cancelled' } },
          { projection: { start_time: 1, end_time: 1 } }
        )
        .toArray(),
    ]);

    if (dbBlocked) {
      blockedEntry = dbBlocked;
    }
    for (const appt of dbAppointments) {
      const startStr = normalizeTime(appt.start_time);
      const startMin = timeToMinutes(startStr);
      const endMin = appt.end_time ? timeToMinutes(appt.end_time) : startMin + 30;
      activeAppointments.push({ startMin, endMin, startStr });
    }
  } else {
    const store = getLocalStore();
    blockedEntry = store.blockedDates.find((b) => b.blocked_date === dateStr) ?? null;
    for (const appt of store.appointments) {
      if (appt.appointment_date === dateStr && appt.status !== 'cancelled') {
        const startStr = normalizeTime(appt.start_time);
        const startMin = timeToMinutes(startStr);
        const endMin = appt.end_time ? timeToMinutes(appt.end_time) : startMin + 30;
        activeAppointments.push({ startMin, endMin, startStr });
      }
    }
  }

  // Respetar límite máximo diario de reuniones
  if (
    settings.max_daily_appointments > 0 &&
    activeAppointments.length >= settings.max_daily_appointments
  ) {
    return [];
  }

  if (blockedEntry && (!blockedEntry.blocked_slots || blockedEntry.blocked_slots.length === 0)) {
    return [];
  }

  const blockedSlotSet = new Set(
    (blockedEntry?.blocked_slots ?? []).map((t) => normalizeTime(t))
  );

  const buffer = settings.buffer_minutes || 0;
  const minMinutesToday = dateStr === nowMadrid.date ? timeToMinutes(nowMadrid.time) + 30 : -1;
  const slots: TimeSlot[] = [];

  for (const rule of rules) {
    const startMin = timeToMinutes(rule.start_time);
    const endMin = timeToMinutes(rule.end_time);
    const duration = rule.slot_duration_minutes || 30;

    for (let cursor = startMin; cursor + duration <= endMin; cursor += duration) {
      const slotStart = minutesToTime(cursor);
      const slotEnd = minutesToTime(cursor + duration);
      const slotEndMin = cursor + duration;

      const overlapsWithBuffer = activeAppointments.some((appt) => {
        const busyStart = appt.startMin - buffer;
        const busyEnd = appt.endMin + buffer;
        return cursor < busyEnd && slotEndMin > busyStart;
      });

      if (cursor >= minMinutesToday && !overlapsWithBuffer && !blockedSlotSet.has(slotStart)) {
        slots.push({
          startTime: slotStart,
          endTime: slotEnd,
          available: true,
        });
      }
    }
  }

  const uniqueMap = new Map<string, TimeSlot>();
  for (const slot of slots) {
    if (!uniqueMap.has(slot.startTime)) {
      uniqueMap.set(slot.startTime, slot);
    }
  }

  return Array.from(uniqueMap.values()).sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
  );
}

/**
 * Devuelve los próximos días (hasta `daysAhead`) con al menos un hueco libre.
 */
export async function getAvailableDates(
  daysAhead = 14
): Promise<{ date: string; label: string; slotsCount: number }[]> {
  const { date: todayStr } = getNowInMadrid();
  const baseDate = new Date(`${todayStr}T12:00:00Z`);
  const results: { date: string; label: string; slotsCount: number }[] = [];

  const formatter = new Intl.DateTimeFormat('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

  for (let offset = 0; offset < daysAhead; offset++) {
    const candidate = new Date(baseDate);
    candidate.setUTCDate(baseDate.getUTCDate() + offset);
    const iso = candidate.toISOString().slice(0, 10);

    const slots = await getAvailableSlots(iso);
    if (slots.length > 0) {
      results.push({
        date: iso,
        label: formatter.format(candidate),
        slotsCount: slots.length,
      });
    }
  }

  return results;
}
