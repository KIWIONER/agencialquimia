/**
 * ==============================================================================
 * Archivo: lib/db/localMemory.ts
 * ==============================================================================
 * Descripción:
 *  Almacén en memoria compartido (vía `globalThis`) utilizado exclusivamente en
 *  desarrollo local cuando `MONGODB_URI` aún no está configurado. Permite probar
 *  el flujo completo sin base de datos externa.
 * ==============================================================================
 */

import { Appointment, BlockedDate, ConversationSession } from '@/types/appointment';

export interface LeadRecord {
  id: string;
  name: string;
  whatsapp: string;
  email: string;
  sector: string;
  status: 'Pendiente' | 'Contactado' | 'Agendado';
  created_at: string;
}

interface LocalStore {
  appointments: Appointment[];
  blockedDates: BlockedDate[];
  sessions: Map<string, ConversationSession>;
  leads: LeadRecord[];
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
    };
  }
  return globalForLocal.__agencialquimiaLocalStore;
}
