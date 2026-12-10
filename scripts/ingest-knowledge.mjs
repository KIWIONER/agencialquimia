/**
 * ==============================================================================
 * Script: scripts/ingest-knowledge.mjs
 * ==============================================================================
 * Uso: node scripts/ingest-knowledge.mjs
 * Descripción:
 *  Lee .env.local, genera embeddings con Ollama (nomic-embed-text) o el
 *  proveedor configurado y sube la base de conocimiento oficial de
 *  AgenciAlquimia a la colección configurada en Qdrant Cloud.
 * ==============================================================================
 */

import fs from 'fs';
import { QdrantClient } from '@qdrant/js-client-rest';

// Cargar variables de .env.local
if (fs.existsSync('.env.local')) {
  for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      process.env[match[1].trim()] = match[2].trim();
    }
  }
}

const CHUNKS = [
  {
    id: 'identidad-contacto',
    title: 'Identidad y Contacto Oficial',
    category: 'empresa',
    content:
      'AgenciAlquimia es una agencia especializada en automatización con Inteligencia Artificial para pymes y negocios locales, con sede en Santiago de Compostela (Galicia, España). Teléfono y WhatsApp oficial: +34 604 051 111. Email: hola@agencialquimia.com. Web: https://agencialquimia.com.',
  },
  {
    id: 'servicios-principales',
    title: 'Servicios de Automatización e IA',
    category: 'servicios',
    content:
      'Implantamos: 1) Agentes Comerciales IA 24/7 en Web y WhatsApp que cualifican leads y agendan citas sin intervención humana; 2) Sistemas de Reservas y Recordatorios automáticos que reducen el ausentismo hasta un 40%; 3) Procesamiento inteligente de documentos (facturas, albaranes y CRM); 4) Webs y E-Commerce de alta conversión con asesores IA integrados.',
  },
  {
    id: 'demos-en-vivo',
    title: 'Demos en Vivo por Sector',
    category: 'demos',
    content:
      'Demos públicas disponibles en nuestra web: Venta Directa (Frutería Nexus), Wellness y Salud (Centro Melros), Formación y Campus LMS con Tutor IA, y E-Commerce Pedagógico Pikler/Montessori (KineKids). También tenemos soluciones privadas para Hostelería e Inmobiliaria bajo llamada de diagnóstico.',
  },
  {
    id: 'consultoria-y-precios',
    title: 'Consultoría Estratégica y Precios',
    category: 'comercial',
    content:
      'Ofrecemos una consultoría estratégica gratuita de 30 minutos (videollamada o teléfono) para analizar los cuellos de botella del negocio y entregar un presupuesto a medida con retorno medible desde el primer mes. Horario habitual: Lunes a Jueves (09:30–13:30 y 16:00–19:00) y Viernes (09:30–14:00), hora de España.',
  },
];

async function embedWithOllama(text) {
  const baseUrl = (process.env.LLM_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
  const model = process.env.LLM_EMBEDDING_MODEL || 'nomic-embed-text';
  const res = await fetch(`${baseUrl}/v1/embeddings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, input: text }),
  });
  if (!res.ok) {
    throw new Error(`Ollama embeddings HTTP ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  return data.data[0].embedding;
}

async function main() {
  const url = process.env.QDRANT_URL;
  const apiKey = process.env.QDRANT_API_KEY;
  const collection = process.env.QDRANT_COLLECTION || 'qdrant-agencialquimia';

  if (!url) {
    throw new Error('Falta QDRANT_URL en .env.local');
  }

  const client = new QdrantClient({ url, apiKey: apiKey || undefined });

  console.log(`Generando embeddings con Ollama (${process.env.LLM_EMBEDDING_MODEL || 'nomic-embed-text'})...`);
  const points = [];
  for (let i = 0; i < CHUNKS.length; i++) {
    const vector = await embedWithOllama(CHUNKS[i].content);
    points.push({
      id: i + 1,
      vector,
      payload: {
        slug: CHUNKS[i].id,
        title: CHUNKS[i].title,
        category: CHUNKS[i].category,
        content: CHUNKS[i].content,
      },
    });
  }

  const collections = await client.getCollections();
  const exists = collections.collections.some((c) => c.name === collection);
  if (!exists) {
    console.log(`Creando colección "${collection}" (${points[0].vector.length} dims)...`);
    await client.createCollection(collection, {
      vectors: { size: points[0].vector.length, distance: 'Cosine' },
    });
  }

  await client.upsert(collection, { wait: true, points });
  console.log(`Ingesta completada: ${points.length} documentos indexados en "${collection}".`);
}

main().catch((err) => {
  console.error('Error en ingesta:', err.message);
  process.exit(1);
});
