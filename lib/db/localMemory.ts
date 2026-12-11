/**
 * ==============================================================================
 * Archivo: lib/db/localMemory.ts
 * ==============================================================================
 * Descripción:
 *  Almacén en memoria compartido (vía `globalThis`) utilizado exclusivamente en
 *  desarrollo local cuando `MONGODB_URI` aún no está configurado. Soporta todas
 *  las colecciones del Panel Administrativo End-to-End.
 * ==============================================================================
 */

import { Appointment, BlockedDate, ConversationSession } from '@/types/appointment';
import {
  AvailabilitySettings,
  ClientRecord,
  KnowledgeDocRecord,
  LeadRecord,
  ProspectBusiness,
  SystemSettingsRecord,
  TelemetryLogRecord,
} from '@/types/admin';

export type { LeadRecord };

interface LocalStore {
  appointments: Appointment[];
  blockedDates: BlockedDate[];
  sessions: Map<string, ConversationSession>;
  leads: LeadRecord[];
  clients: ClientRecord[];
  knowledgeDocs: KnowledgeDocRecord[];
  prospectPins: ProspectBusiness[];
  telemetryLogs: TelemetryLogRecord[];
  availabilitySettings: AvailabilitySettings | null;
  systemSettings: SystemSettingsRecord;
}

const globalForLocal = globalThis as typeof globalThis & {
  __agencialquimiaLocalStore?: LocalStore;
};

export function getLocalStore(): LocalStore {
  if (!globalForLocal.__agencialquimiaLocalStore) {
    globalForLocal.__agencialquimiaLocalStore = {
      appointments: [],
      blockedDates: [],
      sessions: new Map<string, ConversationSession>(),
      leads: [],
      clients: [],
      knowledgeDocs: [],
      prospectPins: [],
      telemetryLogs: [],
      availabilitySettings: null,
      systemSettings: {
        id: 'global',
        chat_enabled: false,
        maintenance_message: 'Agente IA en mantenimiento (Próximamente)',
        updated_at: new Date().toISOString(),
      },
    };
  }
  return globalForLocal.__agencialquimiaLocalStore;
}
