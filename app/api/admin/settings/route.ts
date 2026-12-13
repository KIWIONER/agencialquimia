/**
 * ==============================================================================
 * Archivo: app/api/admin/settings/route.ts
 * ==============================================================================
 * Descripción:
 *  Endpoint protegido para leer y modificar la configuración global del sistema
 *  (ej. activar o bloquear el Chat Web desde `/admin`).
 * ==============================================================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { getSystemSettings, saveSystemSettings } from '@/lib/settings/system';

const SystemSettingsUpdateSchema = z
  .object({
    chat_enabled: z.boolean().optional(),
    maintenance_message: z.string().trim().max(500).optional(),
  })
  .strict();

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const settings = await getSystemSettings();
    return NextResponse.json({ settings });
  } catch (error: unknown) {
    console.error('[API Admin Settings GET Error]:', error);
    return NextResponse.json({ error: 'Error al leer configuración.' }, { status: 500 });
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

  const parsed = SystemSettingsUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Configuración inválida.' }, { status: 400 });
  }

  const body = parsed.data;

  try {
    const settings = await saveSystemSettings({
      ...(typeof body.chat_enabled === 'boolean' ? { chat_enabled: body.chat_enabled } : {}),
      ...(typeof body.maintenance_message === 'string'
        ? { maintenance_message: body.maintenance_message }
        : {}),
    });

    return NextResponse.json({ settings });
  } catch (error: unknown) {
    console.error('[API Admin Settings PUT Error]:', error);
    return NextResponse.json({ error: 'Error al guardar configuración.' }, { status: 500 });
  }
}
