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
import { isAdminAuthorized } from '@/lib/auth/admin';
import { getSystemSettings, saveSystemSettings } from '@/lib/settings/system';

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

  try {
    const body = (await req.json()) as {
      chat_enabled?: boolean;
      maintenance_message?: string;
    };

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
