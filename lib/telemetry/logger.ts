/**
 * ==============================================================================
 * Archivo: lib/telemetry/logger.ts
 * ==============================================================================
 * Descripción:
 *  Registrador centralizado de telemetría (Zero Silent Failures) para auditar
 *  rastreos en el mapa de Santiago, llamadas LLM, Qdrant RAG y errores de API
 *  desde la sección Telemetría de `/admin`.
 * ==============================================================================
 */

import crypto from 'crypto';
import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import { TelemetryLevel, TelemetryLogRecord, TelemetrySource } from '@/types/admin';

export interface LogTelemetryInput {
  level: TelemetryLevel;
  source: TelemetrySource;
  event: string;
  message: string;
  durationMs?: number;
  meta?: Record<string, unknown>;
}

/**
 * Registra un evento de telemetría en MongoDB (`telemetry_logs`) o memoria local.
 * Nunca propaga excepciones para no interrumpir la operación principal.
 */
export async function recordTelemetry(input: LogTelemetryInput): Promise<void> {
  const entry: TelemetryLogRecord = {
    id: crypto.randomUUID(),
    level: input.level,
    source: input.source,
    event: input.event,
    message: input.message,
    ...(typeof input.durationMs === 'number' ? { duration_ms: input.durationMs } : {}),
    ...(input.meta ? { meta: input.meta } : {}),
    created_at: new Date().toISOString(),
  };

  try {
    if (isMongoConfigured()) {
      const db = await getMongoDb();
      await db.collection<TelemetryLogRecord>('telemetry_logs').insertOne({ ...entry });
    } else {
      const store = getLocalStore();
      store.telemetryLogs.unshift(entry);
      if (store.telemetryLogs.length > 200) {
        store.telemetryLogs = store.telemetryLogs.slice(0, 200);
      }
    }
  } catch (err: unknown) {
    console.error('[Telemetry Logger Error]:', err);
  }
}
