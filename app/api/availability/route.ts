/**
 * ==============================================================================
 * Archivo: app/api/availability/route.ts
 * ==============================================================================
 * Descripción:
 *  Endpoint REST para consultar huecos libres por fecha (`GET`) y gestionar días
 *  bloqueados desde el calendario administrativo (`POST` / `DELETE`) en MongoDB.
 * ==============================================================================
 */

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAvailableDates, getAvailableSlots, isValidIsoDate } from '@/lib/calendar/availability';
import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { BlockedDate } from '@/types/appointment';

const BlockDateSchema = z
  .object({
    blockedDate: z.string().trim().refine(isValidIsoDate, {
      message: 'Fecha inválida (use YYYY-MM-DD).',
    }),
    reason: z.string().trim().max(500).optional(),
    blockedSlots: z
      .array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/))
      .max(48)
      .nullable()
      .optional(),
  })
  .strict();

/**
 * GET /api/availability?date=YYYY-MM-DD  -> Devuelve los slots disponibles de ese día.
 * GET /api/availability?days=14          -> Devuelve los próximos días con huecos libres.
 */
export async function GET(req: NextRequest) {
  const rate = checkRateLimit(`availability:${getClientIp(req)}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Demasiadas consultas de disponibilidad. Espera un minuto.' },
      { status: 429 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const includeBlocked = searchParams.get('includeBlocked') === 'true';
    if (includeBlocked && !isAdminAuthorized(req)) {
      return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
    }

    const date = searchParams.get('date');

    if (date) {
      if (!isValidIsoDate(date)) {
        return NextResponse.json({ error: 'Formato de fecha inválido (use YYYY-MM-DD).' }, { status: 400 });
      }
      const slots = await getAvailableSlots(date);
      return NextResponse.json({ date, slots });
    }

    const daysParam = Number(searchParams.get('days') || '14');
    const days = Number.isFinite(daysParam) && daysParam > 0 && daysParam <= 60 ? daysParam : 14;
    const dates = await getAvailableDates(days);

    let blockedDates: BlockedDate[] = [];
    if (includeBlocked) {
      if (isMongoConfigured()) {
        const db = await getMongoDb();
        blockedDates = await db
          .collection<BlockedDate>('blocked_dates')
          .find({}, { projection: { _id: 0 } })
          .sort({ blocked_date: 1 })
          .toArray();
      } else {
        blockedDates = getLocalStore().blockedDates;
      }
    }

    return NextResponse.json({ dates, blockedDates });
  } catch (error: unknown) {
    console.error('[API Availability GET Error]:', error);
    return NextResponse.json({ error: 'Error consultando disponibilidad.' }, { status: 500 });
  }
}

/**
 * POST /api/availability -> Bloquea una fecha completa o franjas específicas (requiere admin).
 */
export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req, ['appointments:write'])) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON malformado.' }, { status: 400 });
  }

  const parsed = BlockDateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos de bloqueo inválidos.' }, { status: 400 });
  }

  const body = parsed.data;

  try {
    const entry: BlockedDate = {
      id: crypto.randomUUID(),
      blocked_date: body.blockedDate,
      reason: body.reason || 'Bloqueado desde el panel administrativo',
      blocked_slots: body.blockedSlots ?? null,
      created_at: new Date().toISOString(),
    };

    if (!isMongoConfigured()) {
      const store = getLocalStore();
      store.blockedDates = store.blockedDates.filter((b) => b.blocked_date !== body.blockedDate);
      store.blockedDates.push(entry);
      return NextResponse.json({ blocked: entry }, { status: 201 });
    }

    const db = await getMongoDb();
    await db.collection<BlockedDate>('blocked_dates').updateOne(
      { blocked_date: body.blockedDate },
      { $set: entry },
      { upsert: true }
    );

    return NextResponse.json({ blocked: entry }, { status: 201 });
  } catch (error: unknown) {
    console.error('[API Availability POST Error]:', error);
    return NextResponse.json({ error: 'Error al bloquear fecha.' }, { status: 500 });
  }
}

/**
 * DELETE /api/availability?date=YYYY-MM-DD -> Desbloquea una fecha (requiere admin).
 */
export async function DELETE(req: NextRequest) {
  if (!isAdminAuthorized(req, ['appointments:write'])) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');

    if (!date || !isValidIsoDate(date)) {
      return NextResponse.json({ error: 'Fecha inválida.' }, { status: 400 });
    }

    if (!isMongoConfigured()) {
      const store = getLocalStore();
      store.blockedDates = store.blockedDates.filter((b) => b.blocked_date !== date);
      return NextResponse.json({ ok: true });
    }

    const db = await getMongoDb();
    await db.collection<BlockedDate>('blocked_dates').deleteOne({ blocked_date: date });

    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    console.error('[API Availability DELETE Error]:', error);
    return NextResponse.json({ error: 'Error al desbloquear fecha.' }, { status: 500 });
  }
}
