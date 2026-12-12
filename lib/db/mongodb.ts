/**
 * ==============================================================================
 * Archivo: lib/db/mongodb.ts
 * ==============================================================================
 * Descripción:
 *  Cliente MongoDB Atlas optimizado para Vercel Serverless con caché en
 *  `globalThis` e inicialización idempotente de índices críticos, incluyendo
 *  el índice único parcial anti-solapamiento de citas (`idx_unique_active_slot`).
 * ==============================================================================
 */

import { Db, MongoClient } from 'mongodb';

interface GlobalMongoCache {
  clientPromise?: Promise<MongoClient>;
  indexesReady?: boolean;
}

const globalForMongo = globalThis as typeof globalThis & {
  __agencialquimiaMongo?: GlobalMongoCache;
};

const DB_NAME = process.env.MONGODB_DB_NAME || 'agencialquimia';

/**
 * Indica si MongoDB Atlas está configurado en el entorno actual.
 */
export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI);
}

/**
 * Inicializa los índices necesarios en MongoDB de forma idempotente.
 */
async function ensureIndexes(db: Db): Promise<void> {
  const cache = globalForMongo.__agencialquimiaMongo;
  if (cache?.indexesReady) return;

  await Promise.all([
    // INVARIANTE CRÍTICA: Impide dos citas activas en el mismo día y hora
    db.collection('appointments').createIndex(
      { appointment_date: 1, start_time: 1 },
      {
        name: 'idx_unique_active_slot',
        unique: true,
        partialFilterExpression: { status: { $in: ['confirmed', 'completed', 'no_show'] } },
      }
    ),
    db.collection('blocked_dates').createIndex(
      { blocked_date: 1 },
      { name: 'idx_unique_blocked_date', unique: true }
    ),
    db.collection('conversation_sessions').createIndex(
      { session_key: 1 },
      { name: 'idx_unique_session_key', unique: true }
    ),
    db.collection('leads').createIndex(
      { created_at: -1 },
      { name: 'idx_leads_created_desc' }
    ),
    db.collection('clients').createIndex(
      { created_at: -1 },
      { name: 'idx_clients_created_desc' }
    ),
    db.collection('knowledge_docs').createIndex(
      { slug: 1 },
      { name: 'idx_knowledge_slug_unique', unique: true }
    ),
    db.collection('prospect_pins').createIndex(
      { osm_id: 1 },
      { name: 'idx_prospect_osm_unique', unique: true }
    ),
    db.collection('telemetry_logs').createIndex(
      { created_at: -1 },
      { name: 'idx_telemetry_created_desc' }
    ),
  ]);

  if (globalForMongo.__agencialquimiaMongo) {
    globalForMongo.__agencialquimiaMongo.indexesReady = true;
  }
}

/**
 * Devuelve la instancia de base de datos MongoDB lista para operar.
 */
export async function getMongoDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('[MongoDB] Falta la variable de entorno MONGODB_URI.');
  }

  if (!globalForMongo.__agencialquimiaMongo) {
    globalForMongo.__agencialquimiaMongo = {};
  }

  if (!globalForMongo.__agencialquimiaMongo.clientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
    globalForMongo.__agencialquimiaMongo.clientPromise = client.connect();
  }

  const client = await globalForMongo.__agencialquimiaMongo.clientPromise;
  const db = client.db(DB_NAME);
  await ensureIndexes(db);
  return db;
}
