/**
 * ==============================================================================
 * Archivo: app/api/leads/route.ts
 * ==============================================================================
 * Descripción:
 *  API Route para capturar prospectos desde el formulario público (`Contact.tsx`)
 *  en MongoDB Atlas (o memoria local), notificar al equipo por WhatsApp y
 *  consultar leads desde el panel `/admin`.
 * ==============================================================================
 */

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore, LeadRecord } from '@/lib/db/localMemory';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { normalizePhoneNumber, sendWhatsAppText } from '@/lib/whatsapp';

/**
 * GET /api/leads -> Lista los prospectos captados (requiere autorización admin).
 */
export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    if (!isMongoConfigured()) {
      return NextResponse.json({ leads: getLocalStore().leads });
    }

    const db = await getMongoDb();
    const leads = await db
      .collection<LeadRecord>('leads')
      .find({}, { projection: { _id: 0 } })
      .sort({ created_at: -1 })
      .limit(100)
      .toArray();

    return NextResponse.json({ leads });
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

  try {
    const body = (await req.json()) as {
      name?: string;
      whatsapp?: string;
      email?: string;
      sector?: string;
    };

    const name = body.name?.trim() || '';
    const whatsapp = body.whatsapp?.trim() || '';
    const email = body.email?.trim() || '';
    const sector = body.sector?.trim() || '';

    if (!name || !whatsapp || !email.includes('@') || !sector) {
      return NextResponse.json(
        { error: 'Todos los campos del formulario son obligatorios.' },
        { status: 400 }
      );
    }

    const lead: LeadRecord = {
      id: crypto.randomUUID(),
      name,
      whatsapp: normalizePhoneNumber(whatsapp),
      email,
      sector,
      status: 'Pendiente',
      created_at: new Date().toISOString(),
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
