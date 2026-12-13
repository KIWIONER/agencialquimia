/**
 * ==============================================================================
 * Test Suite: __tests__/seo-architecture.test.ts
 * ==============================================================================
 * Descripción:
 *  Validación automatizada de arquitectura SEO, privacidad en JSON-LD,
 *  presupuesto de metadatos, rutas dinámicas cerradas (dynamicParams = false)
 *  y cobertura de sitemap.ts + llms.txt.
 * ==============================================================================
 */

import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';
import { SERVICES_CATALOG } from '@/lib/content/servicios';
import { VERTICALS_CATALOG } from '@/lib/content/sectores';
import { CASE_STUDIES_CATALOG } from '@/lib/content/casos-exito';
import { ARTICLES_CATALOG } from '@/lib/content/articulos';

const ROOT = process.cwd();

describe('Arquitectura SEO, Privacidad JSON-LD y Topic Clusters', () => {
  it('incluye todas las rutas públicas esperadas en sitemap.ts sin duplicados', () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);
    const uniqueUrls = new Set(urls);

    expect(uniqueUrls.size).toBe(urls.length);
    expect(urls).toContain('https://agencialquimia.com/');
    expect(urls).toContain('https://agencialquimia.com/servicios');
    expect(urls).toContain('https://agencialquimia.com/servicios/clinicas');
    expect(urls).toContain('https://agencialquimia.com/servicios/restaurantes');
    expect(urls).toContain('https://agencialquimia.com/servicios/comercios');
    expect(urls).toContain('https://agencialquimia.com/casos-de-exito');
    expect(urls).toContain('https://agencialquimia.com/blog');

    for (const item of CASE_STUDIES_CATALOG) {
      expect(urls).toContain(`https://agencialquimia.com/casos-de-exito/${item.slug}`);
    }
    for (const article of ARTICLES_CATALOG) {
      expect(urls).toContain(`https://agencialquimia.com/blog/${article.slug}`);
    }
  });

  it('mantiene títulos (<= 75 chars) y descripciones (120-175 chars) únicos en todos los catálogos', () => {
    const allItems = [
      ...SERVICES_CATALOG.map((s) => ({ slug: s.slug, title: s.seoTitle, desc: s.seoDescription })),
      ...VERTICALS_CATALOG.map((v) => ({ slug: v.slug, title: v.seoTitle, desc: v.seoDescription })),
      ...CASE_STUDIES_CATALOG.map((c) => ({ slug: c.slug, title: c.seoTitle, desc: c.seoDescription })),
      ...ARTICLES_CATALOG.map((a) => ({ slug: a.slug, title: a.seoTitle, desc: a.seoDescription })),
    ];

    const titles = new Set<string>();
    const descriptions = new Set<string>();

    for (const item of allItems) {
      expect(item.title.length, `Título fuera de rango en ${item.slug}`).toBeGreaterThan(15);
      expect(item.title.length, `Título > 75 chars en ${item.slug}`).toBeLessThanOrEqual(75);
      expect(item.desc.length, `Descripción < 120 chars en ${item.slug}`).toBeGreaterThanOrEqual(120);
      expect(item.desc.length, `Descripción > 175 chars en ${item.slug}`).toBeLessThanOrEqual(175);

      expect(titles.has(item.title), `Título duplicado: ${item.title}`).toBe(false);
      expect(descriptions.has(item.desc), `Descripción duplicada: ${item.desc}`).toBe(false);
      titles.add(item.title);
      descriptions.add(item.desc);
    }
  });

  it('no expone streetAddress, postalCode ni geo en JSON-LD y aplica escape XSS <', () => {
    const jsonLdFiles = [
      'components/JsonLd.tsx',
      'components/VerticalLanding.tsx',
      'app/servicios/[slug]/page.tsx',
      'app/casos-de-exito/[slug]/page.tsx',
      'app/blog/[slug]/page.tsx',
    ];

    for (const relPath of jsonLdFiles) {
      const content = readFileSync(path.join(ROOT, relPath), 'utf-8');
      expect(content, `${relPath} no debe exponer streetAddress`).not.toContain('streetAddress');
      expect(content, `${relPath} no debe exponer postalCode`).not.toContain('postalCode');
      expect(content, `${relPath} no debe exponer coordenadas geo`).not.toContain('GeoCoordinates');
      expect(content, `${relPath} debe escapar < en JSON-LD`).toContain(".replace(/</g, '\\\\u003c')");
    }
  });

  it('exporta dynamicParams = false en todas las rutas dinámicas [slug]', () => {
    const dynamicRoutes = [
      'app/servicios/[slug]/page.tsx',
      'app/casos-de-exito/[slug]/page.tsx',
      'app/blog/[slug]/page.tsx',
    ];

    for (const relPath of dynamicRoutes) {
      const content = readFileSync(path.join(ROOT, relPath), 'utf-8');
      expect(content, `${relPath} debe exportar dynamicParams = false`).toMatch(
        /export const dynamicParams\s*=\s*false/
      );
    }
  });

  it('expone llms.txt y llms-full.txt y permite su rastreo en robots.ts', () => {
    expect(existsSync(path.join(ROOT, 'public/llms.txt'))).toBe(true);
    expect(existsSync(path.join(ROOT, 'public/llms-full.txt'))).toBe(true);

    const robotsConfig = robots();
    const rules = Array.isArray(robotsConfig.rules) ? robotsConfig.rules : [robotsConfig.rules];
    expect(rules[0]?.allow).toBe('/');
    expect(robotsConfig.sitemap).toBe('https://agencialquimia.com/sitemap.xml');
  });
});
