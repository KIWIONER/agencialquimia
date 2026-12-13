/**
 * ==============================================================================
 * Archivo: app/sitemap.ts
 * ==============================================================================
 * Descripción:
 *  Generador dinámico del mapa del sitio (sitemap.xml) para AgenciAlquimia.
 * 
 * Funcionalidades Clave:
 *  1. Indexa todas las rutas públicas activas (Landing Page, Aviso Legal, Política de Privacidad).
 *  2. Especifica prioridades y frecuencias de actualización para motores de búsqueda.
 * ==============================================================================
 */

import type { MetadataRoute } from 'next';
import { SERVICES_CATALOG } from '@/lib/content/servicios';
import { VERTICALS_CATALOG } from '@/lib/content/sectores';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://agencialquimia.com';
  const currentDate = new Date();

  return [
    {
      url: `${baseUrl}/`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/servicios`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...SERVICES_CATALOG.map((service) => ({
      url: `${baseUrl}/servicios/${service.slug}`,
      lastModified: currentDate,
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    })),
    ...VERTICALS_CATALOG.map((vertical) => ({
      url: `${baseUrl}/servicios/${vertical.slug}`,
      lastModified: currentDate,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
    {
      url: `${baseUrl}/aviso-legal`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/politica-de-privacidad`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
  ];
}
