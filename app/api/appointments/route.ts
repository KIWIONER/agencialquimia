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
import { z } from 'zod';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { isMongoConfigured } from '@/lib/db/mongodb';
import {
  createConsultancyBooking,
  listAppointments,
  markAppointmentNotifications,
  updateAppointment,
} from '@/lib/calendar/bookings';
import { sendBookingConfirmations } from '@/lib/whatsapp';
import { AppointmentCreateSchema } from '@/lib/security/schemas';

const DateQueryParamSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional();

const AppointmentUpdateSchema = z
  .object({
    id: z.string().trim().min(1).max(120),
    status: z.enum(['confirmed', 'completed', 'cancelled', 'no_show']).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .strict();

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
    const rawFrom = searchParams.get('from') ?? undefined;
    const rawTo = searchParams.get('to') ?? undefined;

    const fromParsed = DateQueryParamSchema.safeParse(rawFrom);
    const toParsed = DateQueryParamSchema.safeParse(rawTo);
    if (!fromParsed.success || !toParsed.success) {
      return NextResponse.json(
        { error: 'Formato de fecha inválido. Usa YYYY-MM-DD.' },
        { status: 400 }
      );
    }

    const appointments = await listAppointments(fromParsed.data, toParsed.data);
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
  if (!isAdminAuthorized(req, ['appointments:write'])) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON malformado.' }, { status: 400 });
  }

  try {
    const parsed = AppointmentCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos de cita inválidos o campos no permitidos.' },
        { status: 400 }
      );
    }
    const body = parsed.data;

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
  if (!isAdminAuthorized(req, ['appointments:write'])) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON malformado.' }, { status: 400 });
  }

  const parsed = AppointmentUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Datos de actualización inválidos o campos no permitidos.' },
      { status: 400 }
    );
  }

  const body = parsed.data;

  try {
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
