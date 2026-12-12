/**
 * ==============================================================================
 * Archivo: app/api/admin/health/route.ts
 * ==============================================================================
 * Descripción:
 *  Diagnóstico de salud en tiempo real para el panel `/admin`: verifica
 *  conectividad y latencia de MongoDB Atlas, Qdrant Cloud, LLM/Ollama y WhatsApp.
 * ==============================================================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { QdrantClient } from '@qdrant/js-client-rest';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { buildOllamaHeaders } from '@/lib/llm/headers';
import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { isQdrantConfigured } from '@/lib/rag/qdrant';

interface ServiceStatus {
  name: string;
  ok: boolean;
  detail: string;
  latencyMs?: number;
}

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  const services: ServiceStatus[] = [];

  // 1. MongoDB Atlas
  if (!isMongoConfigured()) {
    services.push({ name: 'MongoDB Atlas', ok: false, detail: 'MONGODB_URI no configurado' });
  } else {
    const t0 = Date.now();
    try {
      const db = await getMongoDb();
      await db.command({ ping: 1 });
      services.push({
        name: 'MongoDB Atlas',
        ok: true,
        detail: `Conectado (${db.databaseName})`,
        latencyMs: Date.now() - t0,
      });
    } catch (e: unknown) {
      services.push({
        name: 'MongoDB Atlas',
        ok: false,
        detail: e instanceof Error ? e.message : 'Error de conexión',
      });
    }
  }

  // 2. Qdrant Cloud
  if (!isQdrantConfigured()) {
    services.push({ name: 'Qdrant Cloud', ok: false, detail: 'QDRANT_URL no configurado' });
  } else {
    const t0 = Date.now();
    try {
      const client = new QdrantClient({
        url: process.env.QDRANT_URL!,
        apiKey: process.env.QDRANT_API_KEY || undefined,
      });
      const cols = await client.getCollections();
      services.push({
        name: 'Qdrant Cloud',
        ok: true,
        detail: `${cols.collections.length} colección(es) activas`,
        latencyMs: Date.now() - t0,
      });
    } catch (e: unknown) {
      services.push({
        name: 'Qdrant Cloud',
        ok: false,
        detail: e instanceof Error ? e.message : 'Error de conexión',
      });
    }
  }

  // 3. LLM / Ollama
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  if (provider === 'ollama') {
    const baseUrl = (process.env.LLM_BASE_URL || '').replace(/\/$/, '');
    if (!baseUrl) {
      services.push({
        name: 'LLM (Ollama GPU)',
        ok: false,
        detail: 'LLM_BASE_URL pendiente (usando fallback determinista)',
      });
    } else {
      const t0 = Date.now();
      try {
        const res = await fetch(`${baseUrl}/api/tags`, {
          headers: buildOllamaHeaders(process.env.LLM_API_KEY),
          signal: AbortSignal.timeout(4000),
        });
        services.push({
          name: 'LLM (Ollama GPU)',
          ok: res.ok,
          detail: res.ok ? `Modelo: ${process.env.LLM_MODEL || 'qwen2.5:14b'}` : `HTTP ${res.status}`,
          latencyMs: Date.now() - t0,
        });
      } catch {
        services.push({
          name: 'LLM (Ollama GPU)',
          ok: false,
          detail: 'Túnel/GPU no accesible ahora (fallback activo)',
        });
      }
    }
  } else {
    services.push({
      name: `LLM (${provider})`,
      ok: Boolean(process.env.LLM_API_KEY),
      detail: process.env.LLM_API_KEY ? 'API Key configurada' : 'Falta LLM_API_KEY',
    });
  }

  // 4. WhatsApp Meta Cloud API
  const waReady = Boolean(process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_ID);
  services.push({
    name: 'WhatsApp Cloud API',
    ok: waReady,
    detail: waReady ? 'Credenciales listas' : 'Pendiente de configurar',
  });

  return NextResponse.json({ services });
}
