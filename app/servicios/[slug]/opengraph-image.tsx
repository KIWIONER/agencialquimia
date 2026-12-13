/**
 * ==============================================================================
 * Imagen Open Graph Dinámica: app/servicios/[slug]/opengraph-image.tsx
 * ==============================================================================
 * Descripción:
 *  Genera tarjetas OG personalizadas (1200x630) para cada servicio y cada
 *  vertical sectorial (/servicios/clinicas, /restaurantes, /comercios).
 * ==============================================================================
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { getServiceBySlug } from '@/lib/content/servicios';
import { getVerticalBySlug } from '@/lib/content/sectores';

export const alt = 'Servicio de Automatización e IA — AgenciAlquimia';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function ServicioOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  const vertical = getVerticalBySlug(slug);

  const badge = vertical
    ? vertical.badge.toUpperCase()
    : service
      ? 'SERVICIO ESPECIALIZADO · AGENCIALQUIMIA'
      : 'AGENCIALQUIMIA · GALICIA Y ESPAÑA';

  const heading = vertical
    ? vertical.h1
    : service
      ? service.title
      : 'Automatización e Inteligencia Artificial para Pymes';

  const summary = vertical
    ? vertical.heroSubtitle
    : service
      ? service.summary
      : 'Sistemas autónomos en producción con diagnóstico gratuito.';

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
          padding: '60px 72px',
          background: 'linear-gradient(135deg, #0b0d10 0%, #12161f 60%, #064e3b 100%)',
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
              padding: '10px 20px',
              borderRadius: '9999px',
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(16, 185, 129, 0.45)',
              color: '#34d399',
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: '0.07em',
            }}
          >
            {badge}
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#10b981' }}>
            agencialquimia.com
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1020px' }}>
          <div
            style={{
              fontSize: 52,
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: '-0.02em',
              color: '#ffffff',
            }}
          >
            {heading}
          </div>
          <div
            style={{
              fontSize: 25,
              color: '#d1d5db',
              lineHeight: 1.38,
            }}
          >
            {summary.length > 155 ? `${summary.slice(0, 152)}...` : summary}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            fontSize: 20,
            color: '#a7f3d0',
            fontWeight: 700,
          }}
        >
          <span>AgenciAlquimia</span>
          <span>·</span>
          <span>Santiago de Compostela &amp; España</span>
          <span>·</span>
          <span>Desde 97 €/mes</span>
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
