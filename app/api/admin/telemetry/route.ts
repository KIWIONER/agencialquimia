/**
 * ==============================================================================
 * Archivo: app/api/admin/telemetry/route.ts
 * ==============================================================================
 * Descripción:
 *  Endpoint protegido (`GET` / `DELETE`) para consultar los logs de telemetría
 *  del rastreo en Santiago, LLM, Qdrant y errores del sistema.
 * ==============================================================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import { TelemetryLogRecord } from '@/types/admin';

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const level = searchParams.get('level');
    const source = searchParams.get('source');

    let logs: TelemetryLogRecord[];

    if (isMongoConfigured()) {
      const db = await getMongoDb();
      const filter: Record<string, string> = {};
      if (level && level !== 'all') filter.level = level;
      if (source && source !== 'all') filter.source = source;

      logs = (await db
        .collection<TelemetryLogRecord>('telemetry_logs')
        .find(filter, { projection: { _id: 0 } })
        .sort({ created_at: -1 })
        .limit(150)
        .toArray()) as TelemetryLogRecord[];
    } else {
      logs = getLocalStore().telemetryLogs.filter((l) => {
        if (level && level !== 'all' && l.level !== level) return false;
        if (source && source !== 'all' && l.source !== source) return false;
        return true;
      });
    }

    return NextResponse.json({ logs });
  } catch (error: unknown) {
    console.error('[API Admin Telemetry GET Error]:', error);
    return NextResponse.json({ error: 'Error al consultar telemetría.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    if (isMongoConfigured()) {
      const db = await getMongoDb();
      await db.collection<TelemetryLogRecord>('telemetry_logs').deleteMany({});
    } else {
      getLocalStore().telemetryLogs = [];
    }

    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    console.error('[API Admin Telemetry DELETE Error]:', error);
    return NextResponse.json({ error: 'Error al limpiar logs.' }, { status: 500 });
  }
}
