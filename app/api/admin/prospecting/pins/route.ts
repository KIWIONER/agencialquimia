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
import { isAdminAuthorized } from '@/lib/auth/admin';
import { getMongoDb, isMongoConfigured } from '@/lib/db/mongodb';
import { getLocalStore } from '@/lib/db/localMemory';
import { ProspectBusiness } from '@/types/admin';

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

  try {
    const body = (await req.json()) as Partial<ProspectBusiness>;
    if (!body.osm_id || !body.name || typeof body.lat !== 'number' || typeof body.lon !== 'number') {
      return NextResponse.json({ error: 'Datos del negocio incompletos.' }, { status: 400 });
    }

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
