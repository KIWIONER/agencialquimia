/**
 * ==============================================================================
 * Imagen Open Graph Global: app/opengraph-image.tsx
 * ==============================================================================
 * Descripción:
 *  Genera dinámicamente la tarjeta Open Graph (1200x630) de AgenciAlquimia
 *  en runtime Node.js cargando la fuente local Inter desde public/assets/fonts/.
 * ==============================================================================
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'AgenciAlquimia — Automatización e Inteligencia Artificial para Pymes';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const fontData = await readFile(
    path.join(process.cwd(), 'public', 'assets', 'fonts', 'inter-v20-700.ttf')
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #0b0d10 0%, #111827 65%, #064e3b 100%)',
          color: '#ffffff',
          fontFamily: 'Inter',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 22px',
              borderRadius: '9999px',
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(16, 185, 129, 0.45)',
              color: '#34d399',
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            SANTIAGO DE COMPOSTELA · GALICIA · ESPAÑA
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: '#10b981',
            }}
          >
            agencialquimia.com
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '980px' }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: '-0.02em',
              color: '#ffffff',
            }}
          >
            Agentes de IA en WhatsApp, Web y Procesos Internos
          </div>
          <div
            style={{
              fontSize: 28,
              color: '#d1d5db',
              lineHeight: 1.35,
            }}
          >
            Atención 24/7, reservas sin solapamientos y sistemas a medida en producción.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '24px',
            fontSize: 22,
            color: '#a7f3d0',
            fontWeight: 700,
          }}
        >
          <span>Diagnóstico 0 €</span>
          <span>·</span>
          <span>Planes 97 € / 197 € / 397 €</span>
          <span>·</span>
          <span>Next.js · Qdrant RAG · WhatsApp API</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: 'Inter',
          data: fontData,
          style: 'normal',
          weight: 700,
        },
      ],
    }
  );
}
