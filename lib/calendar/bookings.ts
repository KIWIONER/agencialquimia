/**
 * ==============================================================================
 * Archivo: lib/calendar/bookings.ts
 * ==============================================================================
 * Descripción:
 *  Operaciones transaccionales sobre la colección `appointments` de MongoDB
 *  Atlas. Garantiza que las reservas de consultoría nunca sobrescriban citas
 *  activas gracias al índice único parcial `idx_unique_active_slot` y manejo
 *  explícito de colisiones (`11000`). Incluye respaldo en memoria compartida
 *  para desarrollo local sin `MONGODB_URI`.
 * ==============================================================================
 */

import crypto from 'crypto';
import { MongoServerError } from 'mongodb';
import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import {
  getAvailableSlots,
  isValidIsoDate,
  minutesToTime,
  normalizeTime,
  timeToMinutes,
} from '@/lib/calendar/availability';
import {
  Appointment,
  AppointmentStatus,
  CreateAppointmentInput,
  CreateAppointmentResult,
} from '@/types/appointment';

/**
 * Crea una nueva consultoría de forma atómica verificando previamente la
 * disponibilidad y capturando colisiones concurrentes en MongoDB (`11000`).
 */
export async function createConsultancyBooking(
  input: CreateAppointmentInput
): Promise<CreateAppointmentResult> {
  if (!isValidIsoDate(input.appointmentDate)) {
    return {
      ok: false,
      reason: 'INVALID_DATE',
      message: 'La fecha seleccionada no es válida.',
    };
  }

  const normalizedStart = normalizeTime(input.startTime);
  const duration = input.durationMinutes ?? 30;
  const endTime = minutesToTime(timeToMinutes(normalizedStart) + duration);

  const availableSlots = await getAvailableSlots(input.appointmentDate);
  const isSlotFree = availableSlots.some((s) => s.startTime === normalizedStart);

  if (!isSlotFree) {
    return {
      ok: false,
      reason: 'SLOT_TAKEN',
      message: `La hora ${normalizedStart} del día ${input.appointmentDate} ya no está disponible.`,
      alternatives: availableSlots,
    };
  }

  const now = new Date().toISOString();
  const appointmentDoc: Appointment = {
    id: crypto.randomUUID(),
    client_name: input.clientName.trim(),
    client_phone: input.clientPhone.trim(),
    client_email: input.clientEmail?.trim() || null,
    business_sector: input.businessSector?.trim() || null,
    notes: input.notes?.trim() || null,
    appointment_date: input.appointmentDate,
    start_time: normalizedStart,
    end_time: endTime,
    timezone: 'Europe/Madrid',
    status: 'confirmed',
    source: input.source,
    whatsapp_client_notified: false,
    whatsapp_admin_notified: false,
    created_at: now,
    updated_at: now,
  };

  if (!isMongoConfigured()) {
    const store = getLocalStore();
    const conflict = store.appointments.some(
      (a) =>
        a.appointment_date === input.appointmentDate &&
        normalizeTime(a.start_time) === normalizedStart &&
        a.status !== 'cancelled'
    );

    if (conflict) {
      return {
        ok: false,
        reason: 'SLOT_TAKEN',
        message: 'Ese horario acaba de ser reservado. Elige otra franja disponible.',
        alternatives: availableSlots.filter((s) => s.startTime !== normalizedStart),
      };
    }

    store.appointments.push(appointmentDoc);
    console.warn('[Bookings] MONGODB_URI no configurado: cita guardada en memoria local.');
    return { ok: true, appointment: appointmentDoc };
  }

  try {
    const db = await getMongoDb();
    await db.collection<Appointment>('appointments').insertOne({ ...appointmentDoc });
    return { ok: true, appointment: appointmentDoc };
  } catch (error: unknown) {
    if (error instanceof MongoServerError && error.code === 11000) {
      const updatedAlternatives = await getAvailableSlots(input.appointmentDate);
      return {
        ok: false,
        reason: 'SLOT_TAKEN',
        message: 'Ese horario acaba de ser reservado hace unos segundos. Elige otra franja disponible.',
        alternatives: updatedAlternatives,
      };
    }

    console.error('[Bookings] Error al insertar cita en MongoDB:', error);
    return {
      ok: false,
      reason: 'DB_ERROR',
      message: 'No pudimos registrar la cita en este momento. Inténtalo de nuevo o contáctanos por WhatsApp.',
    };
  }
}

/**
 * Actualiza el estado de entrega de las notificaciones WhatsApp en una cita.
 */
export async function markAppointmentNotifications(
  appointmentId: string,
  clientNotified: boolean,
  adminNotified: boolean
): Promise<void> {
  const now = new Date().toISOString();

  if (!isMongoConfigured()) {
    const local = getLocalStore().appointments.find((a) => a.id === appointmentId);
    if (local) {
      local.whatsapp_client_notified = clientNotified;
      local.whatsapp_admin_notified = adminNotified;
      local.updated_at = now;
    }
    return;
  }

  try {
    const db = await getMongoDb();
    await db.collection<Appointment>('appointments').updateOne(
      { id: appointmentId },
      {
        $set: {
          whatsapp_client_notified: clientNotified,
          whatsapp_admin_notified: adminNotified,
          updated_at: now,
        },
      }
    );
  } catch (error: unknown) {
    console.error('[Bookings] Error actualizando flags de notificación WhatsApp:', error);
  }
}

/**
 * Lista las citas dentro de un rango de fechas para el calendario administrativo.
 */
export async function listAppointments(fromDate?: string, toDate?: string): Promise<Appointment[]> {
  if (!isMongoConfigured()) {
    return getLocalStore().appointments
      .filter((a) => {
        if (fromDate && a.appointment_date < fromDate) return false;
        if (toDate && a.appointment_date > toDate) return false;
        return true;
      })
      .sort((a, b) =>
        `${a.appointment_date}_${a.start_time}`.localeCompare(`${b.appointment_date}_${b.start_time}`)
      );
  }

  const db = await getMongoDb();
  const filter: Record<string, unknown> = {};
  if (fromDate || toDate) {
    const dateFilter: Record<string, string> = {};
    if (fromDate) dateFilter.$gte = fromDate;
    if (toDate) dateFilter.$lte = toDate;
    filter.appointment_date = dateFilter;
  }

  const docs = await db
    .collection<Appointment>('appointments')
    .find(filter, { projection: { _id: 0 } })
    .sort({ appointment_date: 1, start_time: 1 })
    .toArray();

  return docs;
}

/**
 * Actualiza el estado o las notas de seguimiento de una cita desde el panel `/admin`.
 */
export async function updateAppointment(
  id: string,
  updates: { status?: AppointmentStatus; notes?: string }
): Promise<Appointment> {
  const now = new Date().toISOString();

  if (!isMongoConfigured()) {
    const local = getLocalStore().appointments.find((a) => a.id === id);
    if (!local) {
      throw new Error(`Cita ${id} no encontrada en memoria local.`);
    }
    if (updates.status) local.status = updates.status;
    if (updates.notes !== undefined) local.notes = updates.notes;
    local.updated_at = now;
    return local;
  }

  const db = await getMongoDb();
  const result = await db.collection<Appointment>('appointments').findOneAndUpdate(
    { id },
    { $set: { ...updates, updated_at: now } },
    { returnDocument: 'after', projection: { _id: 0 } }
  );

  if (!result) {
    throw new Error(`Cita ${id} no encontrada en MongoDB.`);
  }

  return result;
}
