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
