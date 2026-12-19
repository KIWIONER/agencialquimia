/**
 * ==============================================================================
 * Archivo: app/api/admin/rag/route.ts
 * ==============================================================================
 * Descripción:
 *  API protegida para el módulo IA Trainer: gestiona los documentos maestros
 *  de conocimiento en MongoDB (`knowledge_docs`), permite re-indexar hacia
 *  Qdrant Cloud y consulta las últimas sesiones conversacionales.
 * ==============================================================================
 */

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import { AGENCIALQUIMIA_CHUNKS } from '@/lib/knowledge/agencialquimia';
import { isQdrantConfigured, upsertKnowledgeChunks } from '@/lib/rag/qdrant';
import { evaluatePromptSecurity } from '@/lib/security/promptGuard';
import { KnowledgeDocRecord } from '@/types/admin';
import { ConversationSession } from '@/types/appointment';

function getSeedDocs(): KnowledgeDocRecord[] {
  const now = new Date().toISOString();
  return AGENCIALQUIMIA_CHUNKS.map((c) => ({
    id: crypto.randomUUID(),
    slug: c.id,
    title: c.title,
    category: c.category,
    content: c.content,
    active: true,
    updated_at: now,
  }));
}

async function listDocs(): Promise<KnowledgeDocRecord[]> {
  if (!isMongoConfigured()) {
    const store = getLocalStore();
    if (store.knowledgeDocs.length === 0) {
      store.knowledgeDocs = getSeedDocs();
    }
    return store.knowledgeDocs;
  }

  const db = await getMongoDb();
  const docs = (await db
    .collection<KnowledgeDocRecord>('knowledge_docs')
    .find({}, { projection: { _id: 0 } })
    .sort({ updated_at: -1 })
    .toArray()) as KnowledgeDocRecord[];

  if (docs.length === 0) {
    const seeded = getSeedDocs();
    await db.collection<KnowledgeDocRecord>('knowledge_docs').insertMany(seeded.map((d) => ({ ...d })));
    return seeded;
  }

  return docs;
}

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const docs = await listDocs();
    let sessions: ConversationSession[] = [];

    if (isMongoConfigured()) {
      const db = await getMongoDb();
      sessions = await db
        .collection<ConversationSession>('conversation_sessions')
        .find({}, { projection: { _id: 0 } })
        .sort({ updated_at: -1 })
        .limit(15)
        .toArray();
    } else {
      sessions = Array.from(getLocalStore().sessions.values()).slice(0, 15);
    }

    return NextResponse.json({
      docs,
      sessions,
      qdrantConfigured: isQdrantConfigured(),
    });
  } catch (error: unknown) {
    console.error('[API Admin RAG GET Error]:', error);
    return NextResponse.json({ error: 'Error al consultar IA Trainer.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  const RagPostSchema = z
    .object({
      action: z.enum(['reindex', 'upsert']).optional(),
      id: z.string().trim().min(1).max(120).optional(),
      title: z.string().trim().max(200).optional(),
      category: z.string().trim().max(80).optional(),
      content: z.string().trim().max(4000).optional(),
      active: z.boolean().optional(),
    })
    .strict();

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON malformado.' }, { status: 400 });
  }

  const parsed = RagPostSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos de conocimiento inválidos.' }, { status: 400 });
  }

  const body = parsed.data;

  try {

    if (body.action === 'reindex') {
      if (!isQdrantConfigured()) {
        return NextResponse.json(
          { error: 'QDRANT_URL no está configurado en el servidor.' },
          { status: 400 }
        );
      }
      const docs = (await listDocs()).filter((d) => d.active);
      const count = await upsertKnowledgeChunks(
        docs.map((d) => ({
          id: d.slug,
          title: d.title,
          category: d.category,
          content: d.content,
        }))
      );
      return NextResponse.json({ ok: true, indexedCount: count });
    }

    const title = body.title?.trim() || '';
    const content = (body.content?.trim() || '').replace(/[\u200B-\u200F\uFEFF]/g, '');
    if (!title || content.length < 10 || content.length > 4000) {
      return NextResponse.json(
        { error: 'Título obligatorio y contenido entre 10 y 4000 caracteres.' },
        { status: 400 }
      );
    }

    // Escaneo anti-inyección indirecta antes de persistir/indexar en Qdrant
    const docSecurity = evaluatePromptSecurity(`${title}\n${content}`);
    if (!docSecurity.safe) {
      return NextResponse.json(
        { error: 'El documento contiene patrones de instrucción no permitidos para RAG.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const docId = body.id || crypto.randomUUID();
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);

    const record: KnowledgeDocRecord = {
      id: docId,
      slug: `${slug || 'doc'}-${docId.slice(0, 4)}`,
      title,
      category: body.category?.trim() || 'general',
      content,
      active: body.active ?? true,
      updated_at: now,
    };

    if (!isMongoConfigured()) {
      const store = getLocalStore();
      const idx = store.knowledgeDocs.findIndex((d) => d.id === docId);
      if (idx >= 0) store.knowledgeDocs[idx] = record;
      else store.knowledgeDocs.unshift(record);
      return NextResponse.json({ doc: record }, { status: 201 });
    }

    const db = await getMongoDb();
    await db
      .collection<KnowledgeDocRecord>('knowledge_docs')
      .updateOne({ id: docId }, { $set: record }, { upsert: true });

    return NextResponse.json({ doc: record }, { status: 201 });
  } catch (error: unknown) {
    console.error('[API Admin RAG POST Error]:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error en IA Trainer.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const id = new URL(req.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Se requiere id.' }, { status: 400 });

    if (!isMongoConfigured()) {
      const store = getLocalStore();
      store.knowledgeDocs = store.knowledgeDocs.filter((d) => d.id !== id);
      return NextResponse.json({ ok: true });
    }

    const db = await getMongoDb();
    await db.collection<KnowledgeDocRecord>('knowledge_docs').deleteOne({ id });
    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    console.error('[API Admin RAG DELETE Error]:', error);
    return NextResponse.json({ error: 'Error al eliminar documento.' }, { status: 500 });
  }
}
