/**
 * ==============================================================================
 * Archivo: app/api/chat/status/route.ts
 * ==============================================================================
 * Descripción:
 *  Endpoint público ligero que expone únicamente si el Chat Web está habilitado
 *  y su mensaje de estado, sin filtrar configuración interna.
 * ==============================================================================
 */

import { NextResponse } from 'next/server';
import { getSystemSettings } from '@/lib/settings/system';

export async function GET() {
  try {
    const settings = await getSystemSettings();
    return NextResponse.json({
      chatEnabled: settings.chat_enabled,
      maintenanceMessage: settings.maintenance_message,
    });
  } catch {
    return NextResponse.json({
      chatEnabled: false,
      maintenanceMessage: 'Agente IA en mantenimiento (Próximamente)',
    });
  }
}
