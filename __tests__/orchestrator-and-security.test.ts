/**
 * ==============================================================================
 * Archivo: __tests__/orchestrator-and-security.test.ts
 * ==============================================================================
 * Descripción:
 *  Suite de verificación Nivel 4 (Code Refinement Suite) para validar:
 *   1. Cero solapamientos en reservas concurrentes (Zero Double-Booking).
 *   2. Clasificador Default-Deny de mensaje completo.
 *   3. Verificación criptográfica HMAC del webhook de WhatsApp.
 *   4. Bloqueo por defecto de rutas admin en producción.
 * ==============================================================================
 */

import crypto from 'crypto';
import { describe, expect, it, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { getAvailableDates, getAvailableSlots } from '@/lib/calendar/availability';
import { createConsultancyBooking } from '@/lib/calendar/bookings';
import { isBookingIntent } from '@/lib/agent/orchestrator';
import { verifyMetaSignature } from '@/app/api/webhooks/whatsapp/route';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { getLocalStore } from '@/lib/db/localMemory';

describe('Motor Determinista & Seguridad AgenciAlquimia', () => {
  beforeEach(() => {
    const store = getLocalStore();
    store.appointments = [];
    store.blockedDates = [];
    store.sessions.clear();
    store.leads = [];
  });

  it('impide double-booking ante dos reservas simultáneas en el mismo horario', async () => {
    const dates = await getAvailableDates(14);
    expect(dates.length).toBeGreaterThan(0);

    const targetDate = dates[0].date;
    const slots = await getAvailableSlots(targetDate);
    expect(slots.length).toBeGreaterThan(0);

    const targetTime = slots[0].startTime;

    const [res1, res2] = await Promise.all([
      createConsultancyBooking({
        clientName: 'Cliente Uno',
        clientPhone: '604051111',
        appointmentDate: targetDate,
        startTime: targetTime,
        source: 'web_chat',
      }),
      createConsultancyBooking({
        clientName: 'Cliente Dos',
        clientPhone: '600112233',
        appointmentDate: targetDate,
        startTime: targetTime,
        source: 'whatsapp',
      }),
    ]);

    const okCount = [res1.ok, res2.ok].filter(Boolean).length;
    expect(okCount).toBe(1);

    const failed = res1.ok ? res2 : res1;
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.reason).toBe('SLOT_TAKEN');
    }

    // Verificar que la hora ocupada desaparece de disponibilidad
    const remainingSlots = await getAvailableSlots(targetDate);
    expect(remainingSlots.some((s) => s.startTime === targetTime)).toBe(false);
  });

  it('aplica regla Default-Deny evaluando el mensaje completo en isBookingIntent', () => {
    expect(isBookingIntent('Quiero reservar una consultoría')).toBe(true);
    expect(isBookingIntent('Quiero reservar. Pero no, primero dime el precio')).toBe(false);
    expect(isBookingIntent('Todavía no quiero cita, solo saber qué hacéis')).toBe(false);
    expect(isBookingIntent('¿Qué servicios ofrecéis en Santiago?')).toBe(false);
  });

  it('valida correctamente la firma HMAC SHA-256 de Meta Cloud API', () => {
    const secret = 'test_app_secret_123';
    const payload = JSON.stringify({ entry: [{ id: '123' }] });
    const validHex = crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');

    expect(verifyMetaSignature(payload, `sha256=${validHex}`, secret)).toBe(true);
    expect(verifyMetaSignature(payload, `sha256=${'0'.repeat(64)}`, secret)).toBe(false);
    expect(verifyMetaSignature(payload, null, secret)).toBe(false);
  });

  it('deniega acceso admin en producción si no hay ADMIN_ACCESS_TOKEN configurado', () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevToken = process.env.ADMIN_ACCESS_TOKEN;

    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      delete process.env.ADMIN_ACCESS_TOKEN;

      const req = new NextRequest('http://localhost:3000/api/appointments', {
        headers: { host: 'localhost:3000' },
      });

      expect(isAdminAuthorized(req)).toBe(false);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
      if (prevToken !== undefined) process.env.ADMIN_ACCESS_TOKEN = prevToken;
    }
  });
});
