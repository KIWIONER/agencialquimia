/**
 * ==============================================================================
 * Archivo: app/api/admin/prospecting/search/route.ts
 * ==============================================================================
 * Descripción:
 *  Endpoint protegido de prospección inteligente en Santiago de Compostela
 *  (42.8782, -8.5448). Prioriza Google Places API (New) cuando
 *  `GOOGLE_PLACES_API_KEY` está configurado en servidor para obtener datos
 *  reales de Google Maps / Business (teléfono, web, valoración y reseñas),
 *  con fallback a OpenStreetMap Overpass API.
 * ==============================================================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdminAuthorized } from '@/lib/auth/admin';
import { buildOllamaHeaders } from '@/lib/llm/headers';
import { recordTelemetry } from '@/lib/telemetry/logger';
import { ProspectBusiness, ProspectSector } from '@/types/admin';

const ProspectSearchSchema = z
  .object({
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
    radiusKm: z.number().finite().min(0.5).max(15).optional(),
    prompt: z.string().trim().max(300).optional(),
  })
  .strict();

const PROSPECT_RATE_WINDOW_MS = 60_000;
const PROSPECT_RATE_MAX = 15;
const prospectRateStore = new Map<string, number[]>();

function checkProspectRateLimit(req: NextRequest): boolean {
  const forwarded = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  const identifier =
    (forwarded ? forwarded.split(',')[0].trim() : '') ||
    (realIp ? realIp.trim() : '') ||
    'admin-local';

  const now = Date.now();
  const windowStart = now - PROSPECT_RATE_WINDOW_MS;
  const timestamps = (prospectRateStore.get(identifier) ?? []).filter((ts) => ts > windowStart);

  if (timestamps.length >= PROSPECT_RATE_MAX) {
    prospectRateStore.set(identifier, timestamps);
    return false;
  }

  timestamps.push(now);
  prospectRateStore.set(identifier, timestamps);
  return true;
}

function enforceSantiagoGoogleQuery(rawQuery: string): string {
  const cleaned = rawQuery.replace(/[\r\n\t]+/g, ' ').trim();
  const suffix = ' en Santiago de Compostela';
  if (/santiago de compostela/i.test(cleaned)) {
    return cleaned.slice(0, 120);
  }
  const maxPrefixLen = 120 - suffix.length;
  const prefix = cleaned.slice(0, Math.max(0, maxPrefixLen)).trim();
  return prefix ? `${prefix}${suffix}` : 'negocios en Santiago de Compostela';
}

const SANTIAGO_LAT = 42.8782;
const SANTIAGO_LON = -8.5448;

const SECTOR_GOOGLE_QUERIES: Record<ProspectSector, string> = {
  restauracion: 'restaurantes y cafeterías en Santiago de Compostela',
  salud_clinicas: 'clínicas médicas, dentistas y fisioterapia en Santiago de Compostela',
  wellness_estetica: 'centros de estética, peluquerías y gimnasios en Santiago de Compostela',
  inmobiliaria: 'inmobiliarias en Santiago de Compostela',
  retail_comercio: 'tiendas y comercios locales en Santiago de Compostela',
  fruteria: 'fruterías y tiendas de fruta y verdura en Santiago de Compostela',
  formacion_academias: 'academias y centros de formación en Santiago de Compostela',
  talleres_servicios: 'talleres mecánicos, asesorías y despachos en Santiago de Compostela',
};

const SECTOR_OSM_QUERIES: Record<ProspectSector, string[]> = {
  restauracion: ['["amenity"~"restaurant|cafe|bar|pub"]'],
  salud_clinicas: ['["amenity"~"clinic|dentist|doctors|pharmacy|veterinary"]'],
  wellness_estetica: [
    '["shop"~"beauty|hairdresser|massage"]',
    '["leisure"~"fitness_centre|sports_centre"]',
  ],
  inmobiliaria: ['["office"="estate_agent"]'],
  retail_comercio: ['["shop"~"clothes|supermarket|bakery|florist|electronics|furniture|optician"]'],
  fruteria: ['["shop"~"greengrocer|farm"]'],
  formacion_academias: ['["amenity"~"school|language_school|driving_school|music_school"]'],
  talleres_servicios: ['["shop"~"car_repair|tyres"]', '["office"~"accountant|lawyer|consulting"]'],
};

interface GooglePlaceItem {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  primaryTypeDisplayName?: { text?: string };
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface InterpretedIntent {
  sector: ProspectSector;
  onlyNoWebsite: boolean;
  keyword: string;
  googleQuery: string;
  explanation: string;
  usedLlm: boolean;
}

function deterministicIntentFromPrompt(
  prompt: string,
  fallbackSector: ProspectSector,
  radiusKm: number
): InterpretedIntent {
  const q = prompt.toLowerCase();
  let sector: ProspectSector = fallbackSector;

  if (/restaur|bar|caf[eé]|hostel|comida|pizza|tapas/.test(q)) sector = 'restauracion';
  else if (/cl[ií]nica|dent|m[eé]dic|salud|fisio|farmacia|veterin/.test(q)) sector = 'salud_clinicas';
  else if (/peluquer|est[eé]tica|gimnasio|wellness|spa|masaje/.test(q)) sector = 'wellness_estetica';
  else if (/inmobiliaria|piso|alquiler|propiedad/.test(q)) sector = 'inmobiliaria';
  else if (/fruter|fruta|verdura|hortaliza/.test(q)) sector = 'fruteria';
  else if (/tienda|ropa|panader|florister|comercio|retail|mueble/.test(q)) sector = 'retail_comercio';
  else if (/academia|formaci|escuela|autoescuela|idioma/.test(q)) sector = 'formacion_academias';
  else if (/taller|coche|abogado|gestor|asesor|contab/.test(q)) sector = 'talleres_servicios';

  const onlyNoWebsite = /sin web|no tengan web|sin p[aá]gina/.test(q);
  const baseQuery = prompt.trim()
    ? `${prompt.trim()} en Santiago de Compostela`
    : SECTOR_GOOGLE_QUERIES[sector];
  const googleQuery = enforceSantiagoGoogleQuery(baseQuery);

  return {
    sector,
    onlyNoWebsite,
    keyword: '',
    googleQuery,
    explanation: `Rastreo en Google Places para "${googleQuery}" en un radio de ${radiusKm} km alrededor de Santiago de Compostela${onlyNoWebsite ? ' (filtrando negocios sin web propia)' : ''}.`,
    usedLlm: false,
  };
}

async function interpretPromptWithLlm(
  prompt: string,
  fallbackSector: ProspectSector,
  radiusKm: number
): Promise<InterpretedIntent> {
  const cleanPrompt = prompt.trim();
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  const apiKey = process.env.LLM_API_KEY || '';

  if (provider === 'ollama') {
    const baseUrl = (process.env.LLM_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
    const model = process.env.LLM_MODEL || 'qwen2.5:14b';
    const systemMsg =
      'Eres el motor de prospección comercial de AgenciAlquimia en Santiago de Compostela. ' +
      'Recibes: sector seleccionado, radio en km y orden opcional del usuario. ' +
      'Responde SOLO un JSON válido con: ' +
      '{"sector":"restauracion|salud_clinicas|wellness_estetica|inmobiliaria|retail_comercio|fruteria|formacion_academias|talleres_servicios","onlyNoWebsite":boolean,"keyword":string,"googleQuery":string,"explanation":string}. ' +
      'googleQuery debe ser una búsqueda óptima en español para Google Places en Santiago de Compostela. ' +
      'explanation debe explicar brevemente en 1-2 frases qué estás buscando y el enfoque comercial.';

    const userContext = JSON.stringify({
      sectorSeleccionado: fallbackSector,
      radioKm: radiusKm,
      ordenUsuario: cleanPrompt || `Buscar oportunidades en el sector ${fallbackSector}`,
    });

    try {
      const headers = buildOllamaHeaders(apiKey);

      const res = await fetch(`${baseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          temperature: 0.1,
          max_tokens: 220,
          messages: [
            { role: 'system', content: systemMsg },
            { role: 'user', content: userContext },
          ],
        }),
        signal: AbortSignal.timeout(9000),
      });

      if (res.ok) {
        const data = await res.json();
        const rawText = String(data.choices?.[0]?.message?.content || '');
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]) as Partial<InterpretedIntent>;
          if (parsed.sector && parsed.sector in SECTOR_OSM_QUERIES) {
            return {
              sector: parsed.sector,
              onlyNoWebsite: Boolean(parsed.onlyNoWebsite),
              keyword: typeof parsed.keyword === 'string' ? parsed.keyword.trim() : '',
              googleQuery: enforceSantiagoGoogleQuery(
                typeof parsed.googleQuery === 'string' && parsed.googleQuery.trim()
                  ? parsed.googleQuery.trim()
                  : SECTOR_GOOGLE_QUERIES[parsed.sector]
              ),
              explanation:
                typeof parsed.explanation === 'string' && parsed.explanation.trim()
                  ? parsed.explanation.trim()
                  : `Rastreo inteligente ejecutado en ${radiusKm} km para ${parsed.sector}.`,
              usedLlm: true,
            };
          }
        }
      }
    } catch {
      // Caer limpiamente al clasificador determinista si Ollama no está conectado
    }
  }

  return deterministicIntentFromPrompt(cleanPrompt, fallbackSector, radiusKm);
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function scoreOpportunity(phone: string, website: string, rating?: number): string {
  if (!website && phone) return 'Alta: Sin web y con teléfono directo';
  if (!website) return 'Media-Alta: Sin presencia web registrada';
  if (phone && rating && rating >= 4.2) return 'Top Lead: Alta valoración + Teléfono + Web';
  if (phone) return 'Cualificado: Web + Teléfono (Ideal Agente IA)';
  return 'Explorar: Presencia básica en mapa';
}

async function searchGooglePlaces(
  queryText: string,
  sector: ProspectSector,
  radiusMeters: number,
  onlyNoWebsite: boolean,
  apiKey: string
): Promise<ProspectBusiness[]> {
  const fieldMask = [
    'places.id',
    'places.displayName',
    'places.formattedAddress',
    'places.nationalPhoneNumber',
    'places.internationalPhoneNumber',
    'places.websiteUri',
    'places.location',
    'places.rating',
    'places.userRatingCount',
    'places.googleMapsUri',
    'places.primaryTypeDisplayName',
  ].join(',');

  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': fieldMask,
    },
    body: JSON.stringify({
      textQuery: queryText,
      languageCode: 'es',
      maxResultCount: 20,
      locationBias: {
        circle: {
          center: { latitude: SANTIAGO_LAT, longitude: SANTIAGO_LON },
          radius: radiusMeters,
        },
      },
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Places HTTP ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as { places?: GooglePlaceItem[] };
  const now = new Date().toISOString();
  const businesses: ProspectBusiness[] = [];

  for (const p of data.places ?? []) {
    const name = p.displayName?.text?.trim();
    const lat = p.location?.latitude;
    const lon = p.location?.longitude;
    if (!name || typeof lat !== 'number' || typeof lon !== 'number') continue;

    const phone = p.internationalPhoneNumber || p.nationalPhoneNumber || '';
    const website = p.websiteUri || '';
    if (onlyNoWebsite && website) continue;

    const distMeters = haversineMeters(SANTIAGO_LAT, SANTIAGO_LON, lat, lon);
    if (distMeters > radiusMeters) continue;

    businesses.push({
      osm_id: `gplace_${p.id}`,
      name,
      sector,
      category_label: p.primaryTypeDisplayName?.text || sector,
      address: p.formattedAddress || 'Santiago de Compostela',
      phone,
      website,
      lat,
      lon,
      marked: false,
      sent_to_crm: false,
      notes: '',
      rating: p.rating,
      reviews_count: p.userRatingCount,
      distance_km: Number((distMeters / 1000).toFixed(2)),
      google_maps_url: p.googleMapsUri,
      data_source: 'google_places',
      ai_opportunity: scoreOpportunity(phone, website, p.rating),
      updated_at: now,
    });
  }

  return businesses;
}

async function searchOpenStreetMap(
  interpreted: InterpretedIntent,
  radiusMeters: number
): Promise<ProspectBusiness[]> {
  const filters = SECTOR_OSM_QUERIES[interpreted.sector]
    .map(
      (f) =>
        `node${f}(around:${radiusMeters},${SANTIAGO_LAT},${SANTIAGO_LON});way${f}(around:${radiusMeters},${SANTIAGO_LAT},${SANTIAGO_LON});`
    )
    .join('');

  const overpassQuery = `[out:json][timeout:12];(${filters});out center 90;`;
  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];

  let data: { elements?: OverpassElement[] } | null = null;
  let lastError: Error | null = null;

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: `data=${encodeURIComponent(overpassQuery)}`,
        signal: AbortSignal.timeout(14000),
      });
      if (res.ok) {
        data = (await res.json()) as { elements?: OverpassElement[] };
        break;
      }
      lastError = new Error(`Overpass (${url}) HTTP ${res.status}`);
    } catch (err: unknown) {
      lastError = err instanceof Error ? err : new Error('Error Overpass');
    }
  }

  if (!data) {
    throw lastError ?? new Error('No se pudo consultar Overpass API.');
  }

  const now = new Date().toISOString();
  const businesses: ProspectBusiness[] = [];
  const seen = new Set<string>();
  const kw = interpreted.keyword.toLowerCase();

  for (const el of data.elements ?? []) {
    const tags = el.tags ?? {};
    const name = tags.name?.trim();
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;

    if (!name || typeof lat !== 'number' || typeof lon !== 'number') continue;

    const osmId = `${el.type}_${el.id}`;
    if (seen.has(osmId)) continue;
    seen.add(osmId);

    const street = tags['addr:street'] || '';
    const house = tags['addr:housenumber'] || '';
    const address = [street, house].filter(Boolean).join(' ') || 'Santiago de Compostela';
    const phone = tags.phone || tags['contact:phone'] || tags['contact:mobile'] || '';
    const website = tags.website || tags['contact:website'] || '';
    const categoryLabel =
      tags.amenity || tags.shop || tags.office || tags.leisure || interpreted.sector;

    if (interpreted.onlyNoWebsite && website) continue;
    if (kw && !name.toLowerCase().includes(kw) && !categoryLabel.toLowerCase().includes(kw)) {
      continue;
    }

    const distMeters = haversineMeters(SANTIAGO_LAT, SANTIAGO_LON, lat, lon);
    if (distMeters > radiusMeters) continue;

    businesses.push({
      osm_id: osmId,
      name,
      sector: interpreted.sector,
      category_label: categoryLabel,
      address,
      phone,
      website,
      lat,
      lon,
      marked: false,
      sent_to_crm: false,
      notes: '',
      distance_km: Number((distMeters / 1000).toFixed(2)),
      data_source: 'openstreetmap',
      ai_opportunity: scoreOpportunity(phone, website),
      updated_at: now,
    });
  }

  return businesses;
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  if (!checkProspectRateLimit(req)) {
    return NextResponse.json(
      { error: 'Demasiadas búsquedas en poco tiempo. Espera un minuto.' },
      { status: 429, headers: { 'Retry-After': '60' } }
    );
  }

  const startedAt = Date.now();
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON malformado.' }, { status: 400 });
  }

  const parsed = ProspectSearchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Parámetros de búsqueda inválidos.' }, { status: 400 });
  }

  const body = parsed.data;
  const sanitizedPrompt = (body.prompt || '').replace(/[\r\n\t]+/g, ' ').trim();

  try {
    const fallbackSector: ProspectSector =
      body.sector && body.sector in SECTOR_OSM_QUERIES ? body.sector : 'restauracion';
    const radiusKm = body.radiusKm ?? 4;
    const interpreted = await interpretPromptWithLlm(sanitizedPrompt, fallbackSector, radiusKm);

    if (!interpreted.usedLlm) {
      await recordTelemetry({
        level: 'warn',
        source: 'prospector',
        event: 'llm_fallback',
        message: 'LLM no disponible para interpretar rastreo; usado clasificador local.',
        meta: { prompt: sanitizedPrompt, sector: interpreted.sector, radiusKm },
      });
    }

    const radiusMeters = Math.round(radiusKm * 1000);
    const googleApiKey = process.env.GOOGLE_PLACES_API_KEY;

    let businesses: ProspectBusiness[];
    let dataSource: 'google_places' | 'openstreetmap' = 'openstreetmap';

    if (googleApiKey) {
      businesses = await searchGooglePlaces(
        interpreted.googleQuery,
        interpreted.sector,
        radiusMeters,
        interpreted.onlyNoWebsite,
        googleApiKey
      );
      dataSource = 'google_places';
    } else {
      await recordTelemetry({
        level: 'warn',
        source: 'prospector',
        event: 'google_places_missing',
        message: 'Falta GOOGLE_PLACES_API_KEY; usando OpenStreetMap como respaldo.',
      });
      businesses = await searchOpenStreetMap(interpreted, radiusMeters);
    }

    await recordTelemetry({
      level: 'info',
      source: 'prospector',
      event: 'search_completed',
      message: `Rastreo Santiago (${dataSource} · ${interpreted.sector}): ${businesses.length} negocios encontrados.`,
      durationMs: Date.now() - startedAt,
      meta: {
        dataSource,
        sector: interpreted.sector,
        radiusKm: radiusMeters / 1000,
        usedLlm: interpreted.usedLlm,
        count: businesses.length,
      },
    });

    return NextResponse.json({ businesses, interpreted, dataSource });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Error desconocido en rastreo';
    await recordTelemetry({
      level: 'error',
      source: 'prospector',
      event: 'search_failed',
      message: `Fallo en rastreo Santiago: ${errMsg}`,
      durationMs: Date.now() - startedAt,
    });
    console.error('[API Prospecting Search Error]:', error);
    return NextResponse.json(
      { error: 'Error al consultar los proveedores externos de mapas.' },
      { status: 502 }
    );
  }
}
