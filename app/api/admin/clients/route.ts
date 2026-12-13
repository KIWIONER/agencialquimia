/**
 * ==============================================================================
 * Archivo: app/api/admin/clients/route.ts
 * ==============================================================================
 * Descripción:
 *  API REST protegida para la cartera de Clientes Activos, Checklist de
 *  Onboarding por cliente y métricas financieras (MRR, ARR proyectado y Setups).
 * ==============================================================================
 */

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import { ClientRecord, OnboardingStep } from '@/types/admin';
import { ClientCreateSchema, ClientPatchSchema } from '@/lib/security/schemas';

function getDefaultOnboardingSteps(): OnboardingStep[] {
  return [
    { key: 'domain_dns', label: 'Dominio y DNS conectados en Vercel', done: false },
    { key: 'database_ready', label: 'Base de datos aislada configurada', done: false },
    { key: 'rag_ingested', label: 'Base de conocimiento RAG indexada', done: false },
    { key: 'whatsapp_verified', label: 'WhatsApp API verificado en producción', done: false },
    { key: 'billing_active', label: 'Suscripción mensual / cobro activo', done: false },
  ];
}

function computeFinancialSummary(clients: ClientRecord[]) {
  const activeClients = clients.filter((c) => c.status === 'activo');
  const totalMrr = activeClients.reduce((sum, c) => sum + (c.mrr_amount || 0), 0);
  const totalSetupPaid = clients.reduce((sum, c) => sum + (c.setup_paid || 0), 0);
  return {
    activeCount: activeClients.length,
    totalMrr,
    projectedArr: totalMrr * 12,
    totalSetupPaid,
  };
}

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const clients = isMongoConfigured()
      ? await (await getMongoDb())
          .collection<ClientRecord>('clients')
          .find({}, { projection: { _id: 0 } })
          .sort({ created_at: -1 })
          .toArray()
      : getLocalStore().clients;

    return NextResponse.json({
      clients,
      summary: computeFinancialSummary(clients),
    });
  } catch (error: unknown) {
    console.error('[API Admin Clients GET Error]:', error);
    return NextResponse.json({ error: 'Error al consultar clientes.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req, ['clients:write'])) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const rawBody: unknown = await req.json();
    const parsed = ClientCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos de cliente inválidos o campos no permitidos.' },
        { status: 400 }
      );
    }
    const body = parsed.data;

    const now = new Date().toISOString();
    const client: ClientRecord = {
      id: crypto.randomUUID(),
      lead_id: body.lead_id ?? null,
      company_name: body.company_name.trim(),
      contact_name: body.contact_name.trim(),
      whatsapp: body.whatsapp?.trim() || '',
      email: body.email?.trim() || '',
      sector: body.sector?.trim() || 'General',
      plan: body.plan || 'Operacional',
      setup_paid: Number(body.setup_paid ?? 1800),
      mrr_amount: Number(body.mrr_amount ?? 197),
      billing_day: Math.min(28, Math.max(1, Number(body.billing_day ?? 1))),
      domain: body.domain?.trim() || '',
      github_repo: body.github_repo?.trim() || '',
      active_services: Array.isArray(body.active_services) ? body.active_services : [],
      action_lines: Array.isArray(body.action_lines) ? body.action_lines : [],
      status: 'activo',
      onboarding_steps: getDefaultOnboardingSteps(),
      notes: body.notes?.trim() || '',
      created_at: now,
      updated_at: now,
    };

    if (isMongoConfigured()) {
      const db = await getMongoDb();
      await db.collection<ClientRecord>('clients').insertOne({ ...client });
    } else {
      getLocalStore().clients.unshift(client);
    }

    return NextResponse.json({ client }, { status: 201 });
  } catch (error: unknown) {
    console.error('[API Admin Clients POST Error]:', error);
    return NextResponse.json({ error: 'Error al crear cliente.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAdminAuthorized(req, ['clients:write'])) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const rawBody: unknown = await req.json();
    const parsed = ClientPatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos de actualización inválidos o campos no permitidos.' },
        { status: 400 }
      );
    }
    const body = parsed.data;

    const updates: Partial<ClientRecord> = { updated_at: new Date().toISOString() };
    if (body.status) updates.status = body.status;
    if (body.plan) updates.plan = body.plan;
    if (typeof body.mrr_amount === 'number') updates.mrr_amount = body.mrr_amount;
    if (body.domain !== undefined) updates.domain = body.domain;
    if (body.github_repo !== undefined) updates.github_repo = body.github_repo;
    if (Array.isArray(body.active_services)) updates.active_services = body.active_services;
    if (Array.isArray(body.action_lines)) updates.action_lines = body.action_lines;
    if (Array.isArray(body.onboarding_steps)) updates.onboarding_steps = body.onboarding_steps;
    if (body.notes !== undefined) updates.notes = body.notes;

    if (!isMongoConfigured()) {
      const store = getLocalStore();
      const idx = store.clients.findIndex((c) => c.id === body.id);
      if (idx === -1) return NextResponse.json({ error: 'Cliente no encontrado.' }, { status: 404 });
      store.clients[idx] = { ...store.clients[idx], ...updates };
      return NextResponse.json({ client: store.clients[idx] });
    }

    const db = await getMongoDb();
    const updated = await db
      .collection<ClientRecord>('clients')
      .findOneAndUpdate(
        { id: body.id },
        { $set: updates },
        { returnDocument: 'after', projection: { _id: 0 } }
      );

    if (!updated) return NextResponse.json({ error: 'Cliente no encontrado.' }, { status: 404 });
    return NextResponse.json({ client: updated });
  } catch (error: unknown) {
    console.error('[API Admin Clients PATCH Error]:', error);
    return NextResponse.json({ error: 'Error al actualizar cliente.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const id = new URL(req.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Se requiere id.' }, { status: 400 });

    if (!isMongoConfigured()) {
      const store = getLocalStore();
      store.clients = store.clients.filter((c) => c.id !== id);
      return NextResponse.json({ ok: true });
    }

    const db = await getMongoDb();
    await db.collection<ClientRecord>('clients').deleteOne({ id });
    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    console.error('[API Admin Clients DELETE Error]:', error);
    return NextResponse.json({ error: 'Error al eliminar cliente.' }, { status: 500 });
  }
}
