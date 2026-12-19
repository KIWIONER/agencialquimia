/**
 * ==============================================================================
 * Archivo: app/api/admin/auth/route.ts
 * ==============================================================================
 * Descripción:
 *  Endpoint de autenticación para el panel `/admin`. Valida `ADMIN_ACCESS_TOKEN`
 *  (entropía mínima de 32 caracteres) en servidor mediante comparación en tiempo
 *  constante (`safeTimingEqual`) y emite una cookie `HttpOnly` (`sameSite: strict`)
 *  con un JWT firmado de 8 horas con scopes administrativos.
 * ==============================================================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { checkDistributedRateLimit, getClientIp } from '@/lib/security/rateLimit';
import {
  getAdminSigningSecret,
  safeTimingEqual,
  signScopedToken,
} from '@/lib/security/tokens';
import { recordTelemetry } from '@/lib/telemetry/logger';

const COOKIE_NAME = 'agencialquimia_admin_token';

const AdminLoginSchema = z
  .object({
    token: z.string().trim().min(1).max(512),
  })
  .strict();

/**
 * GET /api/admin/auth -> Comprueba si la sesión actual está autenticada.
 */
export async function GET(req: NextRequest) {
  return NextResponse.json({ authenticated: isAdminAuthorized(req) });
}

/**
 * POST /api/admin/auth -> Valida la clave de acceso y guarda cookie HttpOnly con JWT firmado.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = await checkDistributedRateLimit(`admin-login:${ip}`, 8, 60_000);
  if (!rate.allowed) {
    await recordTelemetry({
      level: 'warn',
      source: 'auth',
      event: 'admin_login_rate_limited',
      message: `Límite de intentos excedido en /api/admin/auth desde IP ${ip}`,
      meta: { ip },
    });
    return NextResponse.json(
      { error: 'Demasiados intentos de acceso. Espera un minuto.' },
      { status: 429 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const parsed = AdminLoginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const providedToken = parsed.data.token;
  const rawExpectedToken = process.env.ADMIN_ACCESS_TOKEN?.trim() || '';
  const expectedToken = rawExpectedToken.length >= 32 ? rawExpectedToken : undefined;
  const signingSecret = getAdminSigningSecret();

  if (!expectedToken || !signingSecret) {
    return NextResponse.json(
      { error: 'Servicio de autenticación no disponible.' },
      { status: 503 }
    );
  }

  if (!safeTimingEqual(providedToken, expectedToken)) {
    await recordTelemetry({
      level: 'warn',
      source: 'auth',
      event: 'admin_login_failed',
      message: `Intento de acceso administrativo fallido desde IP ${ip}`,
      meta: { ip },
    });
    return NextResponse.json({ error: 'Clave de acceso incorrecta.' }, { status: 401 });
  }

  const jwtToken = signScopedToken({
    sub: 'admin',
    scopes: ['admin:all', 'clients:write', 'rag:admin', 'settings:write', 'appointments:write'],
    ttlSeconds: 60 * 60 * 8, // 8 horas
    secret: signingSecret,
  });

  const res = NextResponse.json({ authenticated: true });
  res.cookies.set(COOKIE_NAME, jwtToken, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  });

  return res;
}

/**
 * DELETE /api/admin/auth -> Cierra la sesión administrativa eliminando la cookie.
 */
export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
