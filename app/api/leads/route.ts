/**
 * ==============================================================================
 * Archivo: app/api/leads/route.ts
 * ==============================================================================
 * Descripción:
 *  API Route para capturar prospectos desde el formulario público (`Contact.tsx`),
 *  consultar el Pipeline Comercial en `/admin`, actualizar etapas/notas y
 *  eliminar registros.
 * ==============================================================================
 */

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { normalizePhoneNumber, sendWhatsAppText } from '@/lib/whatsapp';
import { LeadRecord } from '@/types/admin';
import { LeadPayloadSchema } from '@/lib/security/schemas';

const LeadUpdateSchema = z
  .object({
    id: z.string().trim().min(1).max(120),
    pipeline_stage: z
      .enum([
        'nuevo_lead',
        'consultoria_agendada',
        'diagnostico_hecho',
        'propuesta_enviada',
        'cliente_activo',
        'descartado',
      ])
      .optional(),
    estimated_setup: z.number().finite().min(0).max(1_000_000).optional(),
    estimated_mrr: z.number().finite().min(0).max(1_000_000).optional(),
    pain_point: z.string().trim().max(1000).optional(),
    current_stack: z.string().trim().max(1000).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .strict();

function normalizeLeadDoc(raw: Partial<LeadRecord> & { id: string; name: string; whatsapp: string; email: string; sector: string; created_at: string }): LeadRecord {
  return {
    id: raw.id,
    name: raw.name,
    whatsapp: raw.whatsapp,
    email: raw.email,
    sector: raw.sector,
    status: raw.status || 'Pendiente',
    pipeline_stage: raw.pipeline_stage || 'nuevo_lead',
    estimated_setup: typeof raw.estimated_setup === 'number' ? raw.estimated_setup : 1800,
    estimated_mrr: typeof raw.estimated_mrr === 'number' ? raw.estimated_mrr : 197,
    pain_point: raw.pain_point || '',
    current_stack: raw.current_stack || '',
    notes: raw.notes || '',
    utm_source: raw.utm_source || 'web_direct',
    created_at: raw.created_at,
    updated_at: raw.updated_at || raw.created_at,
  };
}

/**
 * GET /api/leads -> Lista los prospectos captados (requiere autorización admin).
 */
export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    if (!isMongoConfigured()) {
      return NextResponse.json({ leads: getLocalStore().leads.map(normalizeLeadDoc) });
    }

    const db = await getMongoDb();
    const rawLeads = await db
      .collection<LeadRecord>('leads')
      .find({}, { projection: { _id: 0 } })
      .sort({ created_at: -1 })
      .limit(200)
      .toArray();

    return NextResponse.json({ leads: rawLeads.map(normalizeLeadDoc) });
  } catch (error: unknown) {
    console.error('[API Leads GET Error]:', error);
    return NextResponse.json({ error: 'Error al consultar leads.' }, { status: 500 });
  }
}

/**
 * POST /api/leads -> Registra un nuevo lead desde el formulario de diagnóstico.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`leads:${ip}`, 5, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes. Por favor, espera un minuto.' },
      { status: 429 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON malformado.' }, { status: 400 });
  }

  try {
    const parsed = LeadPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Todos los campos del formulario son obligatorios y deben tener formato válido.' },
        { status: 400 }
      );
    }

    const { name, whatsapp, email, sector, utm_source } = parsed.data;

    const now = new Date().toISOString();
    const lead: LeadRecord = {
      id: crypto.randomUUID(),
      name,
      whatsapp: normalizePhoneNumber(whatsapp),
      email,
      sector,
      status: 'Pendiente',
      pipeline_stage: 'nuevo_lead',
      estimated_setup: 1800,
      estimated_mrr: 197,
      pain_point: '',
      current_stack: '',
      notes: '',
      utm_source: utm_source?.trim() || 'web_direct',
      created_at: now,
      updated_at: now,
    };

    if (isMongoConfigured()) {
      const db = await getMongoDb();
      await db.collection<LeadRecord>('leads').insertOne({ ...lead });
    } else {
      getLocalStore().leads.unshift(lead);
    }

    const adminPhone = process.env.WHATSAPP_ADMIN_PHONE || '34604051111';
    const alertText = [
      `📥 *Nuevo Lead desde Formulario Web*`,
      `👤 *Nombre:* ${lead.name}`,
      `📱 *WhatsApp:* +${lead.whatsapp}`,
      `✉️ *Email:* ${lead.email}`,
      `🏢 *Sector:* ${lead.sector}`,
    ].join('\n');

    await sendWhatsAppText(adminPhone, alertText);

    return NextResponse.json({ ok: true, id: lead.id }, { status: 201 });
  } catch (error: unknown) {
    console.error('[API Leads POST Error]:', error);
    return NextResponse.json({ error: 'Error al registrar la solicitud.' }, { status: 500 });
  }
}

/**
 * PATCH /api/leads -> Actualiza etapa del pipeline, importes estimados o notas (requiere admin).
 */
export async function PATCH(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON malformado.' }, { status: 400 });
  }

  const parsed = LeadUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Datos de actualización inválidos o campos no permitidos.' },
      { status: 400 }
    );
  }

  const body = parsed.data;

  try {
    const now = new Date().toISOString();
    const updates: Partial<LeadRecord> = { updated_at: now };

    if (body.pipeline_stage) {
      updates.pipeline_stage = body.pipeline_stage;
      if (body.pipeline_stage === 'cliente_activo') updates.status = 'Agendado';
      else if (body.pipeline_stage === 'consultoria_agendada') updates.status = 'Contactado';
    }
    if (typeof body.estimated_setup === 'number') updates.estimated_setup = body.estimated_setup;
    if (typeof body.estimated_mrr === 'number') updates.estimated_mrr = body.estimated_mrr;
    if (body.pain_point !== undefined) updates.pain_point = body.pain_point;
    if (body.current_stack !== undefined) updates.current_stack = body.current_stack;
    if (body.notes !== undefined) updates.notes = body.notes;

    if (!isMongoConfigured()) {
      const store = getLocalStore();
      const idx = store.leads.findIndex((l) => l.id === body.id);
      if (idx === -1) {
        return NextResponse.json({ error: 'Lead no encontrado.' }, { status: 404 });
      }
      store.leads[idx] = { ...store.leads[idx], ...updates };
      return NextResponse.json({ lead: store.leads[idx] });
    }

    const db = await getMongoDb();
    const updated = await db
      .collection<LeadRecord>('leads')
      .findOneAndUpdate(
        { id: body.id },
        { $set: updates },
        { returnDocument: 'after', projection: { _id: 0 } }
      );

    if (!updated) {
      return NextResponse.json({ error: 'Lead no encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ lead: normalizeLeadDoc(updated) });
  } catch (error: unknown) {
    console.error('[API Leads PATCH Error]:', error);
    return NextResponse.json({ error: 'Error al actualizar el lead.' }, { status: 500 });
  }
}

/**
 * DELETE /api/leads?id=... -> Elimina un lead (requiere admin).
 */
export async function DELETE(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const rawId = new URL(req.url).searchParams.get('id');
    const idParsed = z.string().trim().min(1).max(120).safeParse(rawId);
    if (!idParsed.success) {
      return NextResponse.json({ error: 'Se requiere un id válido.' }, { status: 400 });
    }
    const id = idParsed.data;

    if (!isMongoConfigured()) {
      const store = getLocalStore();
      store.leads = store.leads.filter((l) => l.id !== id);
      return NextResponse.json({ ok: true });
    }

    const db = await getMongoDb();
    await db.collection<LeadRecord>('leads').deleteOne({ id });
    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    console.error('[API Leads DELETE Error]:', error);
    return NextResponse.json({ error: 'Error al eliminar el lead.' }, { status: 500 });
  }
}
