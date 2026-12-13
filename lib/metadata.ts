/**
 * ==============================================================================
 * Archivo: lib/metadata.ts
 * ==============================================================================
 * Descripción:
 *  Generador centralizado de metadatos SEO para Next.js App Router (Metadata API).
 * 
 * Propósito:
 *  Asegurar que todas las páginas de AgenciAlquimia compartan una configuración SEO
 *  de grado empresarial, incluyendo OpenGraph para redes sociales, Twitter Cards,
 *  URL canónica e indexación correcta para motores de búsqueda (Google, Bing).
 * ==============================================================================
 */

import type { Metadata } from 'next';

/**
 * Genera el objeto de metadatos de Next.js combinando valores por defecto con sobrescrituras específicas.
 * 
 * @param title - Título personalizado de la página (opcional)
 * @param description - Meta descripción para resultados de búsqueda (opcional)
 * @param path - Ruta relativa de la página (ej. "/admin", "/aviso-legal")
 */
export function constructMetadata({
  title = 'Agencia de Automatización con IA en Santiago de Compostela | AgenciAlquimia',
  description = 'AgenciAlquimia automatiza la atención al cliente por WhatsApp, reservas y procesos internos para pymes en Santiago de Compostela, Galicia (presencial) y en remoto para toda España.',
  path = '/',
  image,
  keywords = [
    'Agencia IA Santiago de Compostela',
    'Automatización Pymes Galicia',
    'Automatización WhatsApp España',
    'Agentes comerciales IA',
    'Chatbot reservas restaurantes Galicia',
    'Automatización WhatsApp clínicas Santiago',
  ],
}: {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  keywords?: string[];
} = {}): Metadata {
  const baseUrl = 'https://agencialquimia.com';

  return {
    title,
    description,
    keywords,
    authors: [{ name: 'AgenciAlquimia' }],
    creator: 'AgenciAlquimia',
    publisher: 'AgenciAlquimia',
    metadataBase: new URL(baseUrl),
    alternates: {
      canonical: path,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}${path}`,
      siteName: 'AgenciAlquimia',
      ...(image
        ? {
            images: [
              {
                url: image,
                width: 1200,
                height: 630,
                alt: title,
              },
            ],
          }
        : {}),
      locale: 'es_ES',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(image ? { images: [image] } : {}),
      creator: '@agencialquimia',
    },
    icons: {
      icon: [
        { url: '/assets/images/favicon.png', sizes: '64x64', type: 'image/png' },
        { url: '/favicon.svg', type: 'image/svg+xml' },
      ],
      shortcut: '/favicon.ico',
      apple: '/apple-touch-icon.png',
    },
  };
}
