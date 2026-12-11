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
import { isAdminAuthorized } from '@/lib/auth/admin';
import { getAvailabilitySettings, saveAvailabilitySettings } from '@/lib/calendar/availability';
import { WeeklyAvailabilityRule } from '@/types/admin';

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

  try {
    const body = (await req.json()) as {
      rules?: WeeklyAvailabilityRule[];
      buffer_minutes?: number;
      max_daily_appointments?: number;
    };

    if (!Array.isArray(body.rules)) {
      return NextResponse.json({ error: 'Se requiere el array de reglas semanales.' }, { status: 400 });
    }

    const updated = await saveAvailabilitySettings({
      rules: body.rules,
      buffer_minutes: Number(body.buffer_minutes ?? 0),
      max_daily_appointments: Number(body.max_daily_appointments ?? 6),
    });

    return NextResponse.json({ settings: updated });
  } catch (error: unknown) {
    console.error('[API Availability Rules PUT Error]:', error);
    return NextResponse.json({ error: 'Error al guardar reglas de agenda.' }, { status: 500 });
  }
}
