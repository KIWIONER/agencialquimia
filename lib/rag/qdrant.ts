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
        signal: AbortSignal.timeout(4000),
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

const SPANISH_STOPWORDS = new Set([
  'que', 'como', 'cual', 'cuales', 'donde', 'cuando', 'quien', 'para', 'por',
  'con', 'sin', 'sobre', 'entre', 'hacia', 'desde', 'hasta', 'una', 'uno',
  'unos', 'unas', 'los', 'las', 'del', 'al', 'este', 'esta', 'estos', 'estas',
  'eso', 'esa', 'esos', 'esas', 'teneis', 'tienen', 'tiene', 'hacer', 'haceis',
  'hola', 'buenas', 'quiero', 'quisiera', 'puedo', 'puede', 'pueden', 'sobre',
  'mas', 'muy', 'todo', 'toda', 'todos', 'todas', 'hay', 'son', 'soy', 'esta',
]);

export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const KEYWORD_SYNONYMS: Record<string, string[]> = {
  cuesta: ['precios', 'presupuesto'],
  coste: ['precios', 'presupuesto'],
  costo: ['precios', 'presupuesto'],
  cuanto: ['precios', 'presupuesto'],
  tarifa: ['precios', 'presupuesto'],
  tarifas: ['precios', 'presupuesto'],
  cobrais: ['precios', 'presupuesto'],
  vale: ['precios', 'presupuesto'],
  precio: ['precios', 'presupuesto'],
  ubicación: ['santiago', 'galicia'],
  ubicacion: ['santiago', 'galicia'],
  donde: ['santiago', 'galicia'],
};

export function extractSearchTokens(query: string): string[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];
  const baseTokens = normalized
    .split(' ')
    .filter((token) => token.length >= 3 && !SPANISH_STOPWORDS.has(token));

  const expanded: string[] = [];
  for (const token of baseTokens) {
    expanded.push(token);
    const syns = KEYWORD_SYNONYMS[token];
    if (syns) expanded.push(...syns);
  }
  return Array.from(new Set(expanded));
}

export function scoreChunkByKeywords(
  chunk: KnowledgeChunk,
  tokens: string[],
  normalizedQuery: string
): number {
  if (tokens.length === 0 && !normalizedQuery) return 0;

  const title = normalizeSearchText(chunk.title);
  const category = normalizeSearchText(chunk.category);
  const content = normalizeSearchText(chunk.content);

  let score = 0;
  for (const token of tokens) {
    if (title.includes(token)) score += 3;
    if (category.includes(token)) score += 2;
    if (content.includes(token)) score += 1;
  }

  if (normalizedQuery.length >= 5 && content.includes(normalizedQuery)) {
    score += 4;
  }

  return score;
}

/**
 * Búsqueda léxica en Qdrant Cloud (sin necesidad de GPU/embeddings).
 * Sirve como respaldo 24/7 cuando Ollama está apagado o no responde.
 */
export async function searchKnowledgeByKeywords(
  query: string,
  limit = 3
): Promise<KnowledgeChunk[]> {
  if (!isQdrantConfigured()) return [];

  const normalizedQuery = normalizeSearchText(query);
  const tokens = extractSearchTokens(query);
  if (tokens.length === 0 && normalizedQuery.length < 3) return [];

  try {
    const client = getQdrantClient();
    const response = await client.scroll(COLLECTION_NAME, {
      limit: 100,
      with_payload: true,
      with_vector: false,
    });

    const scored = (response.points ?? [])
      .filter((r) => r.payload && typeof r.payload.content === 'string')
      .map((r) => {
        const chunk: KnowledgeChunk = {
          id: String(r.id),
          title: String(r.payload?.title ?? ''),
          category: String(r.payload?.category ?? 'general'),
          content: String(r.payload?.content ?? ''),
        };
        return {
          chunk,
          score: scoreChunkByKeywords(chunk, tokens, normalizedQuery),
        };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, limit).map((item) => item.chunk);
  } catch (error: unknown) {
    console.warn('[Qdrant Keyword Search Warning]:', error instanceof Error ? error.message : error);
    return [];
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
