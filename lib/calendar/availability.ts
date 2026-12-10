/**
 * ==============================================================================
 * Archivo: lib/calendar/availability.ts
 * ==============================================================================
 * Descripción:
 *  Motor determinista de cálculo de disponibilidad horaria en zona horaria
 *  `Europe/Madrid`. Cruza las reglas semanales (`availability_rules`), los días
 *  bloqueados (`blocked_dates`) y las citas activas (`appointments`) en MongoDB
 *  Atlas (o memoria local si `MONGODB_URI` no está definido).
 * ==============================================================================
 */

import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import { AvailabilityRule, BlockedDate, TimeSlot } from '@/types/appointment';

const MADRID_TZ = 'Europe/Madrid';

/** Horario comercial por defecto: Lunes a Jueves (09:30-13:30, 16:00-19:00) y Viernes (09:30-14:00) */
const DEFAULT_RULES: Omit<AvailabilityRule, 'id'>[] = [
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

  const dayOfWeek = getDayOfWeek(dateStr);
  let rules: Omit<AvailabilityRule, 'id'>[] = DEFAULT_RULES.filter(
    (r) => r.day_of_week === dayOfWeek && r.is_active
  );
  let blockedEntry: BlockedDate | null = null;
  const occupiedStartTimes = new Set<string>();

  if (isMongoConfigured()) {
    const db = await getMongoDb();

    const [dbRules, dbBlocked, dbAppointments] = await Promise.all([
      db
        .collection<Omit<AvailabilityRule, 'id'>>('availability_rules')
        .find({ day_of_week: dayOfWeek, is_active: true })
        .toArray(),
      db.collection<BlockedDate>('blocked_dates').findOne({ blocked_date: dateStr }),
      db
        .collection<{ start_time: string }>('appointments')
        .find(
          { appointment_date: dateStr, status: { $ne: 'cancelled' } },
          { projection: { start_time: 1 } }
        )
        .toArray(),
    ]);

    if (dbRules.length > 0) {
      rules = dbRules;
    }
    if (dbBlocked) {
      blockedEntry = dbBlocked;
    }
    for (const appt of dbAppointments) {
      occupiedStartTimes.add(normalizeTime(appt.start_time));
    }
  } else {
    const store = getLocalStore();
    blockedEntry = store.blockedDates.find((b) => b.blocked_date === dateStr) ?? null;
    for (const appt of store.appointments) {
      if (appt.appointment_date === dateStr && appt.status !== 'cancelled') {
        occupiedStartTimes.add(normalizeTime(appt.start_time));
      }
    }
  }

  if (blockedEntry && (!blockedEntry.blocked_slots || blockedEntry.blocked_slots.length === 0)) {
    return [];
  }

  const blockedSlotSet = new Set(
    (blockedEntry?.blocked_slots ?? []).map((t) => normalizeTime(t))
  );

  const minMinutesToday = dateStr === nowMadrid.date ? timeToMinutes(nowMadrid.time) + 30 : -1;
  const slots: TimeSlot[] = [];

  for (const rule of rules) {
    const startMin = timeToMinutes(rule.start_time);
    const endMin = timeToMinutes(rule.end_time);
    const duration = rule.slot_duration_minutes || 30;

    for (let cursor = startMin; cursor + duration <= endMin; cursor += duration) {
      const slotStart = minutesToTime(cursor);
      const slotEnd = minutesToTime(cursor + duration);

      if (
        cursor >= minMinutesToday &&
        !occupiedStartTimes.has(slotStart) &&
        !blockedSlotSet.has(slotStart)
      ) {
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
