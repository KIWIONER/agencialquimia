/**
 * ==============================================================================
 * Archivo: app/api/admin/auth/route.ts
 * ==============================================================================
 * Descripción:
 *  Endpoint de autenticación para el panel `/admin`. Valida `ADMIN_ACCESS_TOKEN`
 *  en servidor mediante comparación en tiempo constante (`timingSafeEqual`) y
 *  emite una cookie `HttpOnly` segura.
 * ==============================================================================
 */

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';

const COOKIE_NAME = 'agencialquimia_admin_token';

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * GET /api/admin/auth -> Comprueba si la sesión actual está autenticada.
 */
export async function GET(req: NextRequest) {
  return NextResponse.json({ authenticated: isAdminAuthorized(req) });
}

/**
 * POST /api/admin/auth -> Valida la clave de acceso y guarda cookie HttpOnly.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`admin-login:${ip}`, 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Demasiados intentos de acceso. Espera un minuto.' },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as { token?: string };
    const providedToken = body.token?.trim() || '';
    const expectedToken = process.env.ADMIN_ACCESS_TOKEN;

    if (!expectedToken) {
      return NextResponse.json(
        { error: 'ADMIN_ACCESS_TOKEN no está configurado en el servidor.' },
        { status: 503 }
      );
    }

    if (!providedToken || !safeCompare(providedToken, expectedToken)) {
      return NextResponse.json({ error: 'Clave de acceso incorrecta.' }, { status: 401 });
    }

    const res = NextResponse.json({ authenticated: true });
    res.cookies.set(COOKIE_NAME, expectedToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 días
    });

    return res;
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }
}

/**
 * DELETE /api/admin/auth -> Cierra la sesión administrativa eliminando la cookie.
 */
export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
