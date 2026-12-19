/**
 * ==============================================================================
 * Archivo: lib/security/rateLimit.ts
 * ==============================================================================
 * Descripción:
 *  Limitador de tasa (Rate Limiter) por IP/clave para proteger los endpoints
 *  públicos (`/api/chat`, `/api/leads`, `/api/availability`) frente a abuso o
 *  saturación de cuota LLM en Vercel Serverless.
 * ==============================================================================
 */

import { NextRequest } from 'next/server';

interface Bucket {
  count: number;
  resetAt: number;
}

const globalForRate = globalThis as typeof globalThis & {
  __agencialquimiaRateLimit?: Map<string, Bucket>;
};

function getBuckets(): Map<string, Bucket> {
  if (!globalForRate.__agencialquimiaRateLimit) {
    globalForRate.__agencialquimiaRateLimit = new Map<string, Bucket>();
  }
  return globalForRate.__agencialquimiaRateLimit;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers.get('x-real-ip') || 'unknown';
}

export function checkRateLimit(
  key: string,
  maxRequests = 20,
  windowMs = 60_000
): { allowed: boolean; remaining: number } {
  const buckets = getBuckets();
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1 };
  }

  if (current.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  current.count += 1;
  return { allowed: true, remaining: maxRequests - current.count };
}

/**
 * Rate limiter distribuido respaldado por Upstash Redis REST con pipeline
 * atómico único (`INCR` + `EXPIRE key ttl NX`) para evitar claves sin TTL.
 * Si Upstash no está configurado o falla la red, cae al bucket en memoria.
 */
export async function checkDistributedRateLimit(
  key: string,
  maxRequests = 20,
  windowMs = 60_000
): Promise<{ allowed: boolean; remaining: number; backend: 'upstash' | 'memory' }> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/$/, '');
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (redisUrl && redisToken) {
    try {
      const ttlSeconds = Math.max(1, Math.ceil(windowMs / 1000));
      const namespacedKey = `rl:${key}`;

      const res = await fetch(`${redisUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redisToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', namespacedKey],
          ['EXPIRE', namespacedKey, ttlSeconds, 'NX'],
        ]),
        signal: AbortSignal.timeout(1500),
      });

      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: number }>;
        const count = Number(data?.[0]?.result);
        if (Number.isFinite(count) && count >= 1) {
          return {
            allowed: count <= maxRequests,
            remaining: Math.max(0, maxRequests - count),
            backend: 'upstash',
          };
        }
      }
    } catch (err) {
      console.warn(
        '[RateLimit Upstash Fallback]:',
        err instanceof Error ? err.message : 'Error consultando Redis'
      );
    }
  }

  const fallback = checkRateLimit(key, maxRequests, windowMs);
  return { ...fallback, backend: 'memory' };
}
