/**
 * ==============================================================================
 * Archivo: lib/auth/admin.ts
 * ==============================================================================
 * Descripción:
 *  Verificación estricta (Fail-Closed / Default-Deny) de acceso administrativo
 *  y scopes para proteger `/api/appointments`, `/api/availability`, `/api/leads`
 *  y `/api/admin/*`.
 *
 * Capas de Defensa en Profundidad:
 *  1. Cookie `agencialquimia_admin_token` y `Authorization: Bearer` aceptan
 *     exclusivamente JWTs firmados verificados con `verifyScopedToken`.
 *  2. `ADMIN_ACCESS_TOKEN` exige entropía mínima de 32 caracteres y solo se
 *     acepta por cabecera `x-admin-token` (`safeTimingEqual`) como credencial
 *     break-glass de servidor a servidor (nunca en cookies).
 *  3. Sin bypass por cabecera `Host` falsificable: opera fail-closed en todos
 *     los entornos salvo `ALLOW_LOCAL_DEV_AUTH_BYPASS === 'true'` junto con
 *     `NODE_ENV === 'development'`.
 * ==============================================================================
 */

import { NextRequest } from 'next/server';
import {
  getAdminSigningSecret,
  safeTimingEqual,
  verifyScopedToken,
} from '@/lib/security/tokens';

/**
 * Valida si la petición está autorizada como administrador y verifica
 * los scopes requeridos cuando se autentica mediante JWT firmado.
 */
export function isAdminAuthorized(req: NextRequest, requiredScopes: string[] = []): boolean {
  const rawExpectedToken = process.env.ADMIN_ACCESS_TOKEN?.trim() || '';
  const expectedToken = rawExpectedToken.length >= 32 ? rawExpectedToken : undefined;
  const adminSigningSecret = getAdminSigningSecret();

  const bearerHeader = req.headers.get('authorization');
  const bearerToken = bearerHeader?.startsWith('Bearer ')
    ? bearerHeader.slice(7).trim()
    : undefined;
  const headerToken = req.headers.get('x-admin-token') || undefined;
  const cookieToken = req.cookies.get('agencialquimia_admin_token')?.value;

  // 1. Verificar JWT firmado con scopes (cookie HttpOnly reservada exclusivamente a JWTs)
  const candidateJwt = bearerToken || cookieToken;
  if (candidateJwt && adminSigningSecret) {
    const verified = verifyScopedToken(candidateJwt, adminSigningSecret, requiredScopes);
    if (verified) {
      return true;
    }
  }

  // 2. Sin credencial válida configurada: fail-closed estricto en cualquier entorno
  if (!expectedToken) {
    return (
      process.env.ALLOW_LOCAL_DEV_AUTH_BYPASS === 'true' &&
      process.env.NODE_ENV === 'development'
    );
  }

  // 3. Credencial break-glass servidor-a-servidor: únicamente vía cabecera x-admin-token
  return safeTimingEqual(headerToken, expectedToken);
}
