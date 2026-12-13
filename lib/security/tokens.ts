/**
 * ==============================================================================
 * Archivo: lib/security/tokens.ts
 * ==============================================================================
 * Descripción:
 *  Emisión y verificación criptográfica de tokens firmados (HMAC-SHA256 estilo
 *  JWT OAuth 2.1 / RFC 8725) con separación de claves por dominio, entropía
 *  mínima de 32 caracteres, expiración (`exp`), `iat` y permisos (`scopes`).
 * ==============================================================================
 */

import crypto from 'crypto';

export interface ScopedTokenPayload {
  sub: string;
  scopes: string[];
  iat: number;
  exp: number;
  iss: 'agencialquimia';
}

const MIN_SECRET_LENGTH = 32;
const MIN_TTL_SECONDS = 60;
const MAX_TTL_SECONDS = 86400;
const CLOCK_SKEW_SECONDS = 60;

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLength), 'base64').toString('utf8');
}

function normalizeSecret(raw: string | undefined): string | undefined {
  const trimmed = raw?.trim() || '';
  return trimmed.length >= MIN_SECRET_LENGTH ? trimmed : undefined;
}

function deriveDomainKey(baseSecret: string, domain: string): string {
  return crypto.createHmac('sha256', baseSecret).update(domain).digest('hex');
}

function isExplicitLocalDevBypass(): boolean {
  return (
    process.env.ALLOW_LOCAL_DEV_AUTH_BYPASS === 'true' &&
    process.env.NODE_ENV === 'development'
  );
}

export function safeTimingEqual(provided: string | undefined, expected: string): boolean {
  if (!provided || !expected) return false;
  const bufA = Buffer.from(provided, 'utf8');
  const bufB = Buffer.from(expected, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getChatSigningSecret(): string {
  const dedicated = normalizeSecret(process.env.CHAT_SESSION_SECRET);
  if (dedicated) {
    return deriveDomainKey(dedicated, 'agencialquimia:chat:v1');
  }

  const shared =
    normalizeSecret(process.env.ADMIN_JWT_SECRET) ||
    normalizeSecret(process.env.ADMIN_ACCESS_TOKEN);
  if (shared) {
    return deriveDomainKey(shared, 'agencialquimia:chat:v1');
  }

  if (isExplicitLocalDevBypass()) {
    return deriveDomainKey('local-dev-bypass-agencialquimia-32chars', 'agencialquimia:chat:v1');
  }

  return '';
}

export function getAdminSigningSecret(): string {
  const base =
    normalizeSecret(process.env.ADMIN_JWT_SECRET) ||
    normalizeSecret(process.env.ADMIN_ACCESS_TOKEN);
  if (base) {
    return deriveDomainKey(base, 'agencialquimia:admin:v1');
  }

  if (isExplicitLocalDevBypass()) {
    return deriveDomainKey('local-dev-bypass-agencialquimia-32chars', 'agencialquimia:admin:v1');
  }

  return '';
}

export function signScopedToken(params: {
  sub: string;
  scopes: string[];
  ttlSeconds: number;
  secret: string;
}): string {
  if (!params.secret || params.secret.length < MIN_SECRET_LENGTH) {
    throw new Error('El secreto de firma debe tener al menos 32 caracteres.');
  }
  if (
    !Number.isFinite(params.ttlSeconds) ||
    params.ttlSeconds < MIN_TTL_SECONDS ||
    params.ttlSeconds > MAX_TTL_SECONDS
  ) {
    throw new Error('ttlSeconds debe estar acotado entre 60 y 86400 segundos.');
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: params.sub,
      scopes: params.scopes,
      iat: now,
      exp: now + Math.floor(params.ttlSeconds),
      iss: 'agencialquimia',
    } satisfies ScopedTokenPayload)
  );

  const signingInput = `${header}.${payload}`;
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', params.secret).update(signingInput).digest()
  );

  return `${signingInput}.${signature}`;
}

export function verifyScopedToken(
  token: string | undefined,
  secret: string,
  requiredScopes: string[] = []
): ScopedTokenPayload | null {
  if (!token || !secret || secret.length < MIN_SECRET_LENGTH) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  const signingInput = `${headerB64}.${payloadB64}`;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(signingInput).digest()
  );

  if (!safeTimingEqual(sigB64, expectedSig)) {
    return null;
  }

  try {
    const header = JSON.parse(base64UrlDecode(headerB64)) as { alg?: unknown; typ?: unknown };
    if (!header || header.alg !== 'HS256' || header.typ !== 'JWT') {
      return null;
    }

    const parsed = JSON.parse(base64UrlDecode(payloadB64)) as ScopedTokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (
      !parsed ||
      typeof parsed.sub !== 'string' ||
      !Array.isArray(parsed.scopes) ||
      typeof parsed.iat !== 'number' ||
      !Number.isFinite(parsed.iat) ||
      parsed.iat > now + CLOCK_SKEW_SECONDS ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp) ||
      parsed.exp <= now ||
      parsed.iss !== 'agencialquimia'
    ) {
      return null;
    }

    const hasAllScopes = requiredScopes.every(
      (reqScope) => parsed.scopes.includes(reqScope) || parsed.scopes.includes('admin:all')
    );
    if (!hasAllScopes) return null;

    return parsed;
  } catch {
    return null;
  }
}
