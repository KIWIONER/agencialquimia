/**
 * ==============================================================================
 * Archivo: lib/settings/system.ts
 * ==============================================================================
 * Descripción:
 *  Gestión de configuración operativa global (`system_settings`) persistida en
 *  MongoDB Atlas (o memoria local). Controla la activación del Chat Web sin
 *  necesidad de redeploy.
 * ==============================================================================
 */

import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import { SystemSettingsRecord } from '@/types/admin';

const DEFAULT_SETTINGS: SystemSettingsRecord = {
  id: 'global',
  chat_enabled: false,
  maintenance_message: 'Agente IA en mantenimiento (Próximamente)',
  updated_at: new Date().toISOString(),
};

export async function getSystemSettings(): Promise<SystemSettingsRecord> {
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const doc = await db
      .collection<SystemSettingsRecord>('system_settings')
      .findOne({ id: 'global' }, { projection: { _id: 0 } });
    return doc ?? DEFAULT_SETTINGS;
  }

  return getLocalStore().systemSettings;
}

export async function saveSystemSettings(
  updates: Partial<Pick<SystemSettingsRecord, 'chat_enabled' | 'maintenance_message'>>
): Promise<SystemSettingsRecord> {
  const current = await getSystemSettings();
  const next: SystemSettingsRecord = {
    id: 'global',
    chat_enabled: updates.chat_enabled ?? current.chat_enabled,
    maintenance_message:
      updates.maintenance_message?.trim() || current.maintenance_message,
    updated_at: new Date().toISOString(),
  };

  if (isMongoConfigured()) {
    const db = await getMongoDb();
    await db
      .collection<SystemSettingsRecord>('system_settings')
      .updateOne({ id: 'global' }, { $set: next }, { upsert: true });
  } else {
    getLocalStore().systemSettings = next;
  }

  return next;
}
