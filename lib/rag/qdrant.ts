/**
 * ==============================================================================
 * Archivo: lib/rag/qdrant.ts
 * ==============================================================================
 * Descripción:
 *  Cliente RAG serverless para Qdrant Cloud. Genera embeddings vía API
 *  (Gemini `text-embedding-004` u OpenAI `text-embedding-3-small`) y consulta
 *  fragmentos relevantes de la base de conocimiento de AgenciAlquimia.
 * ==============================================================================
 */

import { QdrantClient } from '@qdrant/js-client-rest';

const COLLECTION_NAME = process.env.QDRANT_COLLECTION || 'qdrant-agencialquimia';

let cachedQdrantClient: QdrantClient | null = null;

export interface KnowledgeChunk {
  id: string;
  title: string;
  category: string;
  content: string;
}

/**
 * Indica si Qdrant Cloud está configurado en el entorno.
 */
export function isQdrantConfigured(): boolean {
  return Boolean(process.env.QDRANT_URL);
}

function getQdrantClient(): QdrantClient {
  if (cachedQdrantClient) return cachedQdrantClient;
  const url = process.env.QDRANT_URL;
  if (!url) {
    throw new Error('[Qdrant] Falta la variable de entorno QDRANT_URL.');
  }
  cachedQdrantClient = new QdrantClient({
    url,
    apiKey: process.env.QDRANT_API_KEY || undefined,
  });
  return cachedQdrantClient;
}

/**
 * Genera un vector de embedding usando el proveedor LLM configurado
 * (`ollama`, `openai` o `gemini`).
 */
export async function generateEmbedding(text: string): Promise<number[] | null> {
  const apiKey = process.env.LLM_API_KEY || '';
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();

  try {
    if (provider === 'ollama') {
      const baseUrl = (process.env.LLM_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
      const embeddingModel = process.env.LLM_EMBEDDING_MODEL || 'nomic-embed-text';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

      const res = await fetch(`${baseUrl}/v1/embeddings`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: embeddingModel,
          input: text,
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return (data.data?.[0]?.embedding as number[]) ?? null;
    }

    if (!apiKey) return null;

    if (provider === 'openai') {
      const baseUrl = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
      const res = await fetch(`${baseUrl}/embeddings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.LLM_EMBEDDING_MODEL || 'text-embedding-3-small',
          input: text,
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return (data.data?.[0]?.embedding as number[]) ?? null;
    }

    // Por defecto: Google Gemini text-embedding-004 (768 dimensiones)
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: { parts: [{ text }] },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return (data.embedding?.values as number[]) ?? null;
  } catch (error: unknown) {
    console.warn('[Qdrant Embedding Warning]:', error instanceof Error ? error.message : error);
    return null;
  }
}

/**
 * Busca los fragmentos más relevantes en Qdrant Cloud para una consulta del cliente.
 */
export async function searchKnowledgeChunks(query: string, limit = 4): Promise<KnowledgeChunk[]> {
  if (!isQdrantConfigured()) return [];

  const vector = await generateEmbedding(query);
  if (!vector) return [];

  try {
    const client = getQdrantClient();
    const response = await client.query(COLLECTION_NAME, {
      query: vector,
      limit,
      with_payload: true,
    });

    return (response.points ?? [])
      .filter((r) => r.payload && typeof r.payload.content === 'string')
      .map((r) => ({
        id: String(r.id),
        title: String(r.payload?.title ?? ''),
        category: String(r.payload?.category ?? 'general'),
        content: String(r.payload?.content ?? ''),
      }));
  } catch (error: unknown) {
    console.warn('[Qdrant Search Warning]:', error instanceof Error ? error.message : error);
    return [];
  }
}

/**
 * Crea la colección en Qdrant si no existe e indexa los documentos oficiales.
 */
export async function upsertKnowledgeChunks(chunks: KnowledgeChunk[]): Promise<number> {
  if (!isQdrantConfigured() || chunks.length === 0) return 0;

  const firstVec = await generateEmbedding(chunks[0].content);
  if (!firstVec) {
    throw new Error('[Qdrant Ingest] No se pudo generar embedding (verifica LLM_API_KEY).');
  }

  const client = getQdrantClient();
  const collections = await client.getCollections();
  const exists = collections.collections.some((c) => c.name === COLLECTION_NAME);

  if (!exists) {
    await client.createCollection(COLLECTION_NAME, {
      vectors: { size: firstVec.length, distance: 'Cosine' },
    });
  }

  const points: { id: number; vector: number[]; payload: Record<string, unknown> }[] = [];
  for (let i = 0; i < chunks.length; i++) {
    const vec = i === 0 ? firstVec : await generateEmbedding(chunks[i].content);
    if (vec) {
      points.push({
        id: i + 1,
        vector: vec,
        payload: {
          slug: chunks[i].id,
          title: chunks[i].title,
          category: chunks[i].category,
          content: chunks[i].content,
        },
      });
    }
  }

  if (points.length > 0) {
    await client.upsert(COLLECTION_NAME, { wait: true, points });
  }

  return points.length;
}
