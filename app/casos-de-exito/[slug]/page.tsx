/**
 * ==============================================================================
 * Página Dinámica: app/casos-de-exito/[slug]/page.tsx
 * ==============================================================================
 * Descripción:
 *  Ficha técnica detallada de cada caso de éxito en producción con Schema.org
 *  TechArticle + BreadcrumbList y enlaces bidireccionales a verticales y blog.
 * ==============================================================================
 */

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  ArrowRight,
  Cpu,
  ExternalLink,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import ClientPageShell from '@/components/ClientPageShell';
import { constructMetadata } from '@/lib/metadata';
import { CASE_STUDIES_CATALOG, getCaseStudyBySlug } from '@/lib/content/casos-exito';
import { getVerticalBySlug } from '@/lib/content/sectores';
import { getServiceBySlug } from '@/lib/content/servicios';

export const dynamicParams = false;

export function generateStaticParams() {
  return CASE_STUDIES_CATALOG.map((item) => ({
    slug: item.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = getCaseStudyBySlug(slug);
  if (!item) {
    return constructMetadata({ path: `/casos-de-exito/${slug}` });
  }

  return constructMetadata({
    title: item.seoTitle,
    description: item.seoDescription,
    path: `/casos-de-exito/${item.slug}`,
    keywords: item.keywords,
  });
}

export default async function CasoDeExitoDetallePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getCaseStudyBySlug(slug);

  if (!item) {
    notFound();
  }

  const baseUrl = 'https://agencialquimia.com';
  const relatedVertical = getVerticalBySlug(item.relatedVerticalSlug);
  const relatedService = getServiceBySlug(item.relatedServiceSlug);

  const techArticleJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        '@id': `${baseUrl}/casos-de-exito/${item.slug}#case`,
        headline: item.title,
        description: item.seoDescription,
        datePublished: item.publishedAt,
        inLanguage: 'es-ES',
        author: { '@id': `${baseUrl}/#founder` },
        publisher: { '@id': `${baseUrl}/#organization` },
        mainEntityOfPage: `${baseUrl}/casos-de-exito/${item.slug}`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: baseUrl },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Casos de Éxito',
            item: `${baseUrl}/casos-de-exito`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: item.shortTitle,
            item: `${baseUrl}/casos-de-exito/${item.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <ClientPageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(techArticleJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <article className="py-12 md:py-20 px-6 max-w-5xl mx-auto space-y-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/casos-de-exito"
            className="inline-flex items-center gap-2 text-base font-semibold text-emerald-400 hover:text-emerald-300 no-underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a Casos de Éxito</span>
          </Link>
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 px-3 py-1 rounded-full bg-[#161a22] border border-emerald-500/30">
            {item.badge}
          </span>
        </div>

        <header className="space-y-5">
          <p className="text-sm font-bold uppercase tracking-wider text-emerald-300">
            {item.sector}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
            {item.title}
          </h1>
          <p className="text-lg sm:text-xl text-gray-200 leading-relaxed">{item.summary}</p>
        </header>

        {/* Métricas verificables */}
        <section aria-label="Métricas del proyecto" className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {item.metrics.map((metric) => (
            <div
              key={metric.label}
              className="p-6 rounded-2xl bg-[#12161f] border border-white/10 text-center space-y-1"
            >
              <p className="text-3xl font-bold text-emerald-400">{metric.value}</p>
              <p className="text-sm text-gray-200 font-medium">{metric.label}</p>
            </div>
          ))}
        </section>

        {/* Problema y Solución */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl glass-card-dark border border-white/10 space-y-3">
            <h2 className="text-xl font-bold text-white">Problema Operativo</h2>
            <p className="text-sm sm:text-base text-gray-200 leading-relaxed">{item.problem}</p>
          </div>
          <div className="p-6 rounded-2xl glass-card-dark border border-emerald-500/25 space-y-3">
            <h2 className="text-xl font-bold text-emerald-400">Solución Implantada</h2>
            <p className="text-sm sm:text-base text-gray-200 leading-relaxed">{item.solution}</p>
          </div>
        </section>

        {/* Arquitectura Cuerpo + Cerebro */}
        <section className="p-6 sm:p-8 rounded-3xl bg-[#12161f] border border-white/10 space-y-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-emerald-400" />
            <span>Arquitectura Técnica (Cuerpo + Cerebro)</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm sm:text-base">
            <div className="p-4 rounded-xl bg-[#161a22] border border-white/5 space-y-1">
              <p className="font-bold text-emerald-400">Frontend &amp; UX</p>
              <p className="text-gray-200">{item.architecture.frontend}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#161a22] border border-white/5 space-y-1">
              <p className="font-bold text-emerald-400">Backend &amp; Webhooks</p>
              <p className="text-gray-200">{item.architecture.backend}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#161a22] border border-white/5 space-y-1">
              <p className="font-bold text-emerald-400">IA, Agentes &amp; RAG</p>
              <p className="text-gray-200">{item.architecture.aiAndRag}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#161a22] border border-white/5 space-y-1">
              <p className="font-bold text-emerald-400">Datos &amp; Infraestructura</p>
              <p className="text-gray-200">{item.architecture.storageAndInfra}</p>
            </div>
          </div>
        </section>

        {/* Decisiones de Ingeniería y Seguridad */}
        <section className="p-6 sm:p-8 rounded-3xl glass-card-dark border border-white/10 space-y-5">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <span>Decisiones de Ingeniería y Seguridad</span>
          </h2>
          <ul className="space-y-3 text-sm sm:text-base text-gray-200">
            {item.securityDecisions.map((decision) => (
              <li key={decision} className="flex items-start gap-2.5">
                <Cpu className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                <span>{decision}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* CTAs y Enlazado Bidireccional */}
        <section className="p-6 sm:p-8 rounded-3xl bg-[#12161f] border border-emerald-500/25 space-y-5">
          <h2 className="text-xl font-bold text-white">
            ¿Quieres una arquitectura similar en tu negocio?
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/#contact"
              className="px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-sm inline-flex items-center gap-2 no-underline transition-colors"
            >
              <span>Solicitar diagnóstico gratuito (0 €)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            {item.demoUrl && (
              <a
                href={item.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3.5 rounded-xl bg-[#161a22] hover:bg-[#1f2530] border border-white/15 text-white font-semibold text-sm inline-flex items-center gap-2 no-underline transition-colors"
              >
                <span>Ver demo interactiva</span>
                <ExternalLink className="w-4 h-4 text-emerald-400" />
              </a>
            )}
            {relatedVertical && (
              <Link
                href={`/servicios/${relatedVertical.slug}`}
                className="px-5 py-3.5 rounded-xl bg-[#161a22] hover:bg-[#1f2530] border border-emerald-500/30 text-emerald-300 font-semibold text-sm inline-flex items-center gap-2 no-underline transition-colors"
              >
                <span>Solución para {relatedVertical.shortName}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            {relatedService && (
              <Link
                href={`/servicios/${relatedService.slug}`}
                className="px-5 py-3.5 rounded-xl bg-[#161a22] hover:bg-[#1f2530] border border-white/15 text-gray-200 font-semibold text-sm inline-flex items-center gap-2 no-underline transition-colors"
              >
                <span>Servicio: {relatedService.shortTitle}</span>
              </Link>
            )}
            <Link
              href={`/blog/${item.relatedArticleSlug}`}
              className="px-5 py-3.5 rounded-xl bg-[#161a22] hover:bg-[#1f2530] border border-white/15 text-gray-200 font-semibold text-sm inline-flex items-center gap-2 no-underline transition-colors"
            >
              <span>Guía técnica relacionada</span>
            </Link>
          </div>
        </section>
      </article>
    </ClientPageShell>
  );
}
