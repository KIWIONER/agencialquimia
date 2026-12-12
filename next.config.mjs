/**
 * ==============================================================================
 * Archivo: next.config.mjs
 * ==============================================================================
 * Descripción:
 *  Configuración principal de Next.js App Router para AgenciAlquimia.
 * 
 * Optimización WPO & Producción:
 *  1. Compresión Brotli/Gzip activa (`compress: true`).
 *  2. Remoción automática de `console.log` en builds de producción.
 *  3. Modo estricto de React habilitado.
 * ==============================================================================
 */

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
        ],
      },
    ];
  },
};

export default nextConfig;
