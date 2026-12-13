/**
 * ==============================================================================
 * Archivo: app/api/admin/prospecting/pins/route.ts
 * ==============================================================================
 * Descripción:
 *  Endpoint protegido para persistir los negocios marcados en el mapa de
 *  Santiago de Compostela (`prospect_pins` en MongoDB o respaldo local).
 * ==============================================================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import { ProspectBusiness } from '@/types/admin';

const ProspectPinSchema = z
  .object({
    osm_id: z.string().trim().min(1).max(120),
    name: z.string().trim().min(1).max(200),
    sector: z
      .enum([
        'restauracion',
        'salud_clinicas',
        'wellness_estetica',
        'inmobiliaria',
        'retail_comercio',
        'fruteria',
        'formacion_academias',
        'talleres_servicios',
      ])
      .optional(),
    category_label: z.string().trim().max(120).optional(),
    address: z.string().trim().max(300).optional(),
    phone: z.string().trim().max(50).optional(),
    website: z.string().trim().max(300).optional(),
    lat: z.number().finite().min(-90).max(90),
    lon: z.number().finite().min(-180).max(180),
    marked: z.boolean().optional(),
    sent_to_crm: z.boolean().optional(),
    notes: z.string().trim().max(2000).optional(),
    ai_opportunity: z.string().trim().max(300).optional(),
    rating: z.number().finite().min(0).max(5).optional(),
    reviews_count: z.number().int().min(0).optional(),
    distance_km: z.number().finite().min(0).optional(),
    google_maps_url: z.string().trim().max(500).optional(),
    data_source: z.enum(['google_places', 'openstreetmap']).optional(),
    updated_at: z.string().max(60).optional(),
  })
  .strict();

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const pins = isMongoConfigured()
      ? await (await getMongoDb())
          .collection<ProspectBusiness>('prospect_pins')
          .find({}, { projection: { _id: 0 } })
          .sort({ updated_at: -1 })
          .toArray()
      : getLocalStore().prospectPins;

    return NextResponse.json({ pins });
  } catch (error: unknown) {
    console.error('[API Prospecting Pins GET Error]:', error);
    return NextResponse.json({ error: 'Error al consultar pines guardados.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON malformado.' }, { status: 400 });
  }

  const parsed = ProspectPinSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos del negocio inválidos.' }, { status: 400 });
  }

  const body = parsed.data;

  try {

    const pin: ProspectBusiness = {
      osm_id: body.osm_id,
      name: body.name,
      sector: body.sector || 'retail_comercio',
      category_label: body.category_label || 'negocio',
      address: body.address || 'Santiago de Compostela',
      phone: body.phone || '',
      website: body.website || '',
      lat: body.lat,
      lon: body.lon,
      marked: true,
      sent_to_crm: Boolean(body.sent_to_crm),
      notes: body.notes || '',
      updated_at: new Date().toISOString(),
    };

    if (!isMongoConfigured()) {
      const store = getLocalStore();
      const idx = store.prospectPins.findIndex((p) => p.osm_id === pin.osm_id);
      if (idx >= 0) store.prospectPins[idx] = pin;
      else store.prospectPins.unshift(pin);
      return NextResponse.json({ pin }, { status: 201 });
    }

    const db = await getMongoDb();
    await db
      .collection<ProspectBusiness>('prospect_pins')
      .updateOne({ osm_id: pin.osm_id }, { $set: pin }, { upsert: true });

    return NextResponse.json({ pin }, { status: 201 });
  } catch (error: unknown) {
    console.error('[API Prospecting Pins POST Error]:', error);
    return NextResponse.json({ error: 'Error al guardar pin en el mapa.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  try {
    const osmId = new URL(req.url).searchParams.get('osm_id');
    if (!osmId) {
      return NextResponse.json({ error: 'Se requiere osm_id.' }, { status: 400 });
    }

    if (!isMongoConfigured()) {
      const store = getLocalStore();
      store.prospectPins = store.prospectPins.filter((p) => p.osm_id !== osmId);
      return NextResponse.json({ ok: true });
    }

    const db = await getMongoDb();
    await db.collection<ProspectBusiness>('prospect_pins').deleteOne({ osm_id: osmId });
    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    console.error('[API Prospecting Pins DELETE Error]:', error);
    return NextResponse.json({ error: 'Error al eliminar pin.' }, { status: 500 });
  }
}
