/**
 * ==============================================================================
 * Archivo: app/api/appointments/route.ts
 * ==============================================================================
 * Descripción:
 *  API REST administrativa para el calendario profesional de consultorías en `/admin`.
 *  Permite listar citas por rango de fechas, crear reservas manuales y actualizar
 *  estados/notas de seguimiento.
 * ==============================================================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { isMongoConfigured } from '@/lib/db/mongodb';
import {
  createConsultancyBooking,
  listAppointments,
  markAppointmentNotifications,
  updateAppointment,
} from '@/lib/calendar/bookings';
import { sendBookingConfirmations } from '@/lib/whatsapp';
import { AppointmentStatus } from '@/types/appointment';

/**
 * GET /api/appointments?from=YYYY-MM-DD&to=YYYY-MM-DD
 */
export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  const warning = !isMongoConfigured() ? 'MONGODB_NOT_CONFIGURED' : undefined;

  try {
    const { searchParams } = new URL(req.url);
    const from = searchParams.get('from') || undefined;
    const to = searchParams.get('to') || undefined;
    const appointments = await listAppointments(from, to);
    return NextResponse.json({ appointments, ...(warning ? { warning } : {}) });
  } catch (error: unknown) {
    console.error('[API Appointments GET Error]:', error);
    return NextResponse.json({ error: 'Error al obtener consultorías.' }, { status: 500 });
  }
}

/**
 * POST /api/appointments -> Crea una cita manual desde el calendario admin y envía WhatsApps.
 */
export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      clientName?: string;
      clientPhone?: string;
      clientEmail?: string;
      businessSector?: string;
      notes?: string;
      appointmentDate?: string;
      startTime?: string;
      notifyWhatsApp?: boolean;
    };

    if (!body.clientName || !body.clientPhone || !body.appointmentDate || !body.startTime) {
      return NextResponse.json(
        { error: 'Faltan campos obligatorios (nombre, teléfono, fecha, hora).' },
        { status: 400 }
      );
    }

    const result = await createConsultancyBooking({
      clientName: body.clientName,
      clientPhone: body.clientPhone,
      clientEmail: body.clientEmail,
      businessSector: body.businessSector,
      notes: body.notes,
      appointmentDate: body.appointmentDate,
      startTime: body.startTime,
      source: 'admin_manual',
    });

    if (!result.ok) {
      const status = result.reason === 'SLOT_TAKEN' ? 409 : 400;
      return NextResponse.json(result, { status });
    }

    if (body.notifyWhatsApp !== false) {
      const notif = await sendBookingConfirmations(result.appointment);
      await markAppointmentNotifications(
        result.appointment.id,
        notif.clientNotified,
        notif.adminNotified
      );
    }

    return NextResponse.json({ appointment: result.appointment }, { status: 201 });
  } catch (error: unknown) {
    console.error('[API Appointments POST Error]:', error);
    return NextResponse.json({ error: 'Error al crear la cita.' }, { status: 500 });
  }
}

/**
 * PATCH /api/appointments -> Actualiza estado o notas de seguimiento de una consultoría.
 */
export async function PATCH(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      id?: string;
      status?: AppointmentStatus;
      notes?: string;
    };

    if (!body.id) {
      return NextResponse.json({ error: 'Se requiere el id de la cita.' }, { status: 400 });
    }

    const updated = await updateAppointment(body.id, {
      ...(body.status ? { status: body.status } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
    });

    return NextResponse.json({ appointment: updated });
  } catch (error: unknown) {
    console.error('[API Appointments PATCH Error]:', error);
    return NextResponse.json({ error: 'Error al actualizar la cita.' }, { status: 500 });
  }
}
