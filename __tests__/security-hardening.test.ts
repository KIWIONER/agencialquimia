/**
 * ==============================================================================
 * Archivo: __tests__/security-hardening.test.ts
 * ==============================================================================
 * Descripción:
 *  Suite de verificación OWASP Top 10 & OWASP LLM Top 10:
 *   1. Timing-safe auth + Default-Deny en `isAdminAuthorized`.
 *   2. Bloqueo server-side (`403 CHAT_DISABLED`) de `POST /api/chat` cuando el chat está pausado.
 *   3. Validación de longitud máxima (800 chars) en `POST /api/chat`.
 *   4. Inyección controlada de `X-Alquimia-Gateway-Key` en `buildOllamaHeaders`.
 * ==============================================================================
 */

import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { buildOllamaHeaders } from '@/lib/llm/headers';
import { POST as chatPost } from '@/app/api/chat/route';
import { getLocalStore } from '@/lib/db/localMemory';
import { saveSystemSettings } from '@/lib/settings/system';

describe('Endurecimiento OWASP & LLM Top 10', () => {
  const originalEnv = { ...process.env };

  beforeEach(async () => {
    const store = getLocalStore();
    store.systemSettings = {
      id: 'global',
      chat_enabled: false,
      maintenance_message: 'Agente IA en mantenimiento (Próximamente)',
      updated_at: new Date().toISOString(),
    };
    await saveSystemSettings({ chat_enabled: false });
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('valida tokens admin en tiempo constante y deniega longitudes distintas o producción sin token', () => {
    process.env.ADMIN_ACCESS_TOKEN = 'super-secret-token-123456';

    const badLengthReq = new NextRequest('https://agencialquimia.com/api/admin/health', {
      headers: { 'x-admin-token': 'super-secret' },
    });
    expect(isAdminAuthorized(badLengthReq)).toBe(false);

    const wrongTokenReq = new NextRequest('https://agencialquimia.com/api/admin/health', {
      headers: { 'x-admin-token': 'super-secret-token-000000' },
    });
    expect(isAdminAuthorized(wrongTokenReq)).toBe(false);

    const validHeaderReq = new NextRequest('https://agencialquimia.com/api/admin/health', {
      headers: { 'x-admin-token': 'super-secret-token-123456' },
    });
    expect(isAdminAuthorized(validHeaderReq)).toBe(true);

    const validCookieReq = new NextRequest('https://agencialquimia.com/api/admin/health', {
      headers: { cookie: 'agencialquimia_admin_token=super-secret-token-123456' },
    });
    expect(isAdminAuthorized(validCookieReq)).toBe(true);

    delete process.env.ADMIN_ACCESS_TOKEN;
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    const prodLocalReq = new NextRequest('http://localhost:3000/api/admin/health', {
      headers: { host: 'localhost:3000' },
    });
    expect(isAdminAuthorized(prodLocalReq)).toBe(false);
  });

  it('bloquea POST /api/chat en servidor (403 CHAT_DISABLED) cuando chat_enabled es false', async () => {
    const req = new NextRequest('https://agencialquimia.com/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '203.0.113.10',
      },
      body: JSON.stringify({ message: 'Hola', sessionId: 'test_disabled' }),
    });

    const res = await chatPost(req);
    const data = (await res.json()) as { error?: string; fallbackUrl?: string };

    expect(res.status).toBe(403);
    expect(data.error).toBe('CHAT_DISABLED');
    expect(data.fallbackUrl).toContain('wa.me');
  });

  it('rechaza mensajes mayores a 800 caracteres cuando el chat está habilitado', async () => {
    await saveSystemSettings({ chat_enabled: true });

    const req = new NextRequest('https://agencialquimia.com/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '203.0.113.11',
      },
      body: JSON.stringify({ message: 'a'.repeat(801), sessionId: 'test_long' }),
    });

    const res = await chatPost(req);
    const data = (await res.json()) as { error?: string };

    expect(res.status).toBe(400);
    expect(data.error).toBe('MESSAGE_TOO_LONG');
  });

  it('inyecta X-Alquimia-Gateway-Key únicamente cuando LLM_GATEWAY_SECRET está configurado', () => {
    delete process.env.LLM_GATEWAY_SECRET;
    const withoutSecret = buildOllamaHeaders();
    expect(withoutSecret['Content-Type']).toBe('application/json');
    expect(withoutSecret['X-Alquimia-Gateway-Key']).toBeUndefined();

    process.env.LLM_GATEWAY_SECRET = 'gw-secret-999';
    const withSecret = buildOllamaHeaders('api-key-123');
    expect(withSecret.Authorization).toBe('Bearer api-key-123');
    expect(withSecret['X-Alquimia-Gateway-Key']).toBe('gw-secret-999');
  });
});
