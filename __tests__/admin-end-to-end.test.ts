/**
 * ==============================================================================
 * Archivo: __tests__/admin-end-to-end.test.ts
 * ==============================================================================
 * Descripción:
 *  Suite de verificación Nivel 4 para el Panel Administrativo End-to-End:
 *   1. Buffers de descanso entre citas y límite diario máximo en availability.ts.
 *   2. Bloqueo Default-Deny (401) en todas las rutas /api/admin/*.
 *   3. Persistencia de feature flags en system_settings.
 * ==============================================================================
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import {
  getAvailableDates,
  getAvailableSlots,
  getDefaultAvailabilitySettings,
  saveAvailabilitySettings,
} from '@/lib/calendar/availability';
import { createConsultancyBooking } from '@/lib/calendar/bookings';
import { getLocalStore } from '@/lib/db/localMemory';
import { getSystemSettings, saveSystemSettings } from '@/lib/settings/system';
import { GET as getClients } from '@/app/api/admin/clients/route';
import { GET as getRag } from '@/app/api/admin/rag/route';
import { GET as getSettings } from '@/app/api/admin/settings/route';
import { GET as getHealth } from '@/app/api/admin/health/route';
import { GET as getRules } from '@/app/api/admin/availability-rules/route';

describe('Panel Administrativo End-to-End & Guardrails', () => {
  beforeEach(() => {
    const store = getLocalStore();
    store.appointments = [];
    store.blockedDates = [];
    store.clients = [];
    store.leads = [];
    store.availabilitySettings = getDefaultAvailabilitySettings();
    store.systemSettings = {
      id: 'global',
      chat_enabled: false,
      maintenance_message: 'Mantenimiento',
      updated_at: new Date().toISOString(),
    };
  });

  it('aplica buffer_minutes entre citas y respeta max_daily_appointments', async () => {
    const dates = await getAvailableDates(14);
    expect(dates.length).toBeGreaterThan(1);
    const targetDate = dates[1].date; // día futuro completo

    await saveAvailabilitySettings({
      rules: getDefaultAvailabilitySettings().rules,
      buffer_minutes: 30,
      max_daily_appointments: 5,
    });

    const beforeSlots = await getAvailableSlots(targetDate);
    expect(beforeSlots.some((s) => s.startTime === '10:00')).toBe(true);
    expect(beforeSlots.some((s) => s.startTime === '10:30')).toBe(true);
    expect(beforeSlots.some((s) => s.startTime === '11:00')).toBe(true);

    const booking = await createConsultancyBooking({
      clientName: 'Empresa Test',
      clientPhone: '604051111',
      appointmentDate: targetDate,
      startTime: '10:00',
      source: 'admin_manual',
    });
    expect(booking.ok).toBe(true);

    const afterBufferSlots = await getAvailableSlots(targetDate);
    // 09:30, 10:00 y 10:30 quedan bloqueados por el buffer de 30m alrededor de 10:00-10:30
    expect(afterBufferSlots.some((s) => s.startTime === '09:30')).toBe(false);
    expect(afterBufferSlots.some((s) => s.startTime === '10:00')).toBe(false);
    expect(afterBufferSlots.some((s) => s.startTime === '10:30')).toBe(false);
    expect(afterBufferSlots.some((s) => s.startTime === '11:00')).toBe(true);

    // Ahora probar tope diario = 1
    await saveAvailabilitySettings({
      rules: getDefaultAvailabilitySettings().rules,
      buffer_minutes: 0,
      max_daily_appointments: 1,
    });
    const cappedSlots = await getAvailableSlots(targetDate);
    expect(cappedSlots).toEqual([]);
  });

  it('responde 401 Default-Deny en todas las rutas /api/admin/* sin autenticación en producción', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevToken = process.env.ADMIN_ACCESS_TOKEN;

    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      process.env.ADMIN_ACCESS_TOKEN = 'secret_test_token';

      const req = (path: string) => new NextRequest(`https://agencialquimia.com${path}`);

      const responses = await Promise.all([
        getClients(req('/api/admin/clients')),
        getRag(req('/api/admin/rag')),
        getSettings(req('/api/admin/settings')),
        getHealth(req('/api/admin/health')),
        getRules(req('/api/admin/availability-rules')),
      ]);

      for (const res of responses) {
        expect(res.status).toBe(401);
      }
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
      if (prevToken !== undefined) process.env.ADMIN_ACCESS_TOKEN = prevToken;
      else delete process.env.ADMIN_ACCESS_TOKEN;
    }
  });

  it('persiste y devuelve el estado de chat_enabled en system_settings', async () => {
    expect((await getSystemSettings()).chat_enabled).toBe(false);
    await saveSystemSettings({ chat_enabled: true, maintenance_message: 'Activo' });
    const updated = await getSystemSettings();
    expect(updated.chat_enabled).toBe(true);
    expect(updated.maintenance_message).toBe('Activo');
  });
});
