/**
 * ==============================================================================
 * Archivo: app/api/admin/availability-rules/route.ts
 * ==============================================================================
 * Descripción:
 *  Endpoint administrativo (`GET` / `PUT`) para configurar horarios semanales,
 *  márgenes de descanso entre citas (`buffer_minutes`) y tope diario de reuniones.
 * ==============================================================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { getAvailabilitySettings, saveAvailabilitySettings } from '@/lib/calendar/availability';

const WeeklyRuleSchema = z
  .object({
    day_of_week: z.number().int().min(0).max(6),
    start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    end_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    slot_duration_minutes: z.number().int().min(10).max(240),
    is_active: z.boolean(),
  })
  .strict();

const AvailabilityRulesSchema = z
  .object({
    rules: z.array(WeeklyRuleSchema).max(21),
    buffer_minutes: z.number().int().min(0).max(120).optional(),
    max_daily_appointments: z.number().int().min(1).max(100).optional(),
  })
  .strict();

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const settings = await getAvailabilitySettings();
    return NextResponse.json({ settings });
  } catch (error: unknown) {
    console.error('[API Availability Rules GET Error]:', error);
    return NextResponse.json({ error: 'Error al leer reglas de agenda.' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON malformado.' }, { status: 400 });
  }

  const parsed = AvailabilityRulesSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Reglas de disponibilidad inválidas.' }, { status: 400 });
  }

  const body = parsed.data;

  try {
    const updated = await saveAvailabilitySettings({
      rules: body.rules,
      buffer_minutes: body.buffer_minutes ?? 0,
      max_daily_appointments: body.max_daily_appointments ?? 6,
    });

    return NextResponse.json({ settings: updated });
  } catch (error: unknown) {
    console.error('[API Availability Rules PUT Error]:', error);
    return NextResponse.json({ error: 'Error al guardar reglas de agenda.' }, { status: 500 });
  }
}
