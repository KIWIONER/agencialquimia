/**
 * ==============================================================================
 * Archivo: lib/auth/admin.ts
 * ==============================================================================
 * Descripción:
 *  Verificación estricta (Default-Deny) de acceso administrativo para proteger
 *  las rutas `/api/appointments`, `/api/availability` y `/api/leads`.
 * ==============================================================================
 */

import crypto from 'crypto';
import { NextRequest } from 'next/server';

function safeTokenEquals(provided: string | undefined, expected: string): boolean {
  if (!provided) return false;
  const bufA = Buffer.from(provided, 'utf8');
  const bufB = Buffer.from(expected, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Valida que la petición incluya el `ADMIN_ACCESS_TOKEN` configurado.
 * En producción (`NODE_ENV === 'production'`), si no hay token configurado,
 * deniega por defecto cualquier petición.
 */
export function isAdminAuthorized(req: NextRequest): boolean {
  const expectedToken = process.env.ADMIN_ACCESS_TOKEN;

  if (!expectedToken) {
    if (process.env.NODE_ENV === 'production') {
      return false;
    }
    const host = req.headers.get('host') || '';
    return host.startsWith('localhost:') || host.startsWith('127.0.0.1:');
  }

  const headerToken = req.headers.get('x-admin-token') || undefined;
  const cookieToken = req.cookies.get('agencialquimia_admin_token')?.value;

  return safeTokenEquals(headerToken, expectedToken) || safeTokenEquals(cookieToken, expectedToken);
}
