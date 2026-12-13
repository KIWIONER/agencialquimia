/**
 * ==============================================================================
 * Página Dinámica: app/blog/[slug]/page.tsx
 * ==============================================================================
 * Descripción:
 *  Artículo técnico del blog con tabla de contenidos, bloques de código,
 *  resumen ejecutivo GEO, Schema.org BlogPosting + BreadcrumbList y CTA
 *  contextual hacia la vertical comercial y caso de éxito relacionado.
 * ==============================================================================
 */

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowLeft, ArrowRight, Clock, List } from 'lucide-react';
import ClientPageShell from '@/components/ClientPageShell';
import { constructMetadata } from '@/lib/metadata';
import { ARTICLES_CATALOG, getArticleBySlug } from '@/lib/content/articulos';
import { getVerticalBySlug } from '@/lib/content/sectores';
import { getCaseStudyBySlug } from '@/lib/content/casos-exito';

export const dynamicParams = false;

export function generateStaticParams() {
  return ARTICLES_CATALOG.map((article) => ({
    slug: article.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) {
    return constructMetadata({ path: `/blog/${slug}` });
  }

  return constructMetadata({
    title: article.seoTitle,
    description: article.seoDescription,
    path: `/blog/${article.slug}`,
    keywords: article.keywords,
  });
}

export default async function BlogArticuloPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const baseUrl = 'https://agencialquimia.com';
  const relatedVertical = getVerticalBySlug(article.relatedVerticalSlug);
  const relatedCase = getCaseStudyBySlug(article.relatedCaseSlug);

  const blogPostingJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${baseUrl}/blog/${article.slug}#article`,
        headline: article.title,
        description: article.seoDescription,
        datePublished: article.publishedAt,
        inLanguage: 'es-ES',
        author: { '@id': `${baseUrl}/#founder` },
        publisher: { '@id': `${baseUrl}/#organization` },
        mainEntityOfPage: `${baseUrl}/blog/${article.slug}`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${baseUrl}/blog` },
          {
            '@type': 'ListItem',
            position: 3,
            name: article.shortTitle,
            item: `${baseUrl}/blog/${article.slug}`,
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
          __html: JSON.stringify(blogPostingJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <article className="py-12 md:py-20 px-6 max-w-4xl mx-auto space-y-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-base font-semibold text-emerald-400 hover:text-emerald-300 no-underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Blog Técnico</span>
          </Link>
          <div className="flex items-center gap-3 text-xs font-semibold text-gray-300">
            <span className="px-3 py-1 rounded-full bg-[#161a22] border border-emerald-500/30 text-emerald-400 uppercase tracking-wider">
              {article.category}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>{article.readingTimeMinutes} min</span>
            </span>
          </div>
        </div>

        <header className="space-y-5">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
            {article.title}
          </h1>
          <div className="p-5 rounded-2xl bg-[#12161f] border border-emerald-500/25 space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Resumen ejecutivo
            </p>
            <p className="text-sm sm:text-base text-gray-200 leading-relaxed">
              {article.executiveSummary}
            </p>
          </div>
        </header>

        {/* Tabla de contenidos */}
        <nav
          aria-label="Tabla de contenidos"
          className="p-5 rounded-2xl bg-[#12161f] border border-white/10 space-y-3"
        >
          <p className="text-sm font-bold text-white flex items-center gap-2">
            <List className="w-4 h-4 text-emerald-400" />
            <span>Contenido del artículo</span>
          </p>
          <ul className="space-y-1.5 text-sm">
            {article.sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="text-emerald-300 hover:text-emerald-200 no-underline hover:underline"
                >
                  {section.heading}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Secciones del artículo */}
        <div className="space-y-10">
          {article.sections.map((section) => (
            <section key={section.id} id={section.id} className="space-y-4 scroll-mt-24">
              <h2 className="text-2xl sm:text-3xl font-bold text-white">{section.heading}</h2>
              {section.paragraphs.map((paragraph, idx) => (
                <p key={idx} className="text-base text-gray-200 leading-relaxed">
                  {paragraph}
                </p>
              ))}
              {section.codeBlock && (
                <pre className="p-5 rounded-2xl bg-[#0a0c10] border border-white/10 overflow-x-auto text-xs sm:text-sm text-emerald-200 font-mono leading-relaxed">
                  <code>{section.codeBlock.code}</code>
                </pre>
              )}
            </section>
          ))}
        </div>

        {/* CTA contextual y enlazado a vertical y caso */}
        <section className="p-6 sm:p-8 rounded-3xl glass-card-dark border border-emerald-500/25 space-y-5">
          <h2 className="text-xl font-bold text-white">
            Lleva esta arquitectura a tu negocio
          </h2>
          <p className="text-sm sm:text-base text-gray-200 leading-relaxed">
            Implantamos estos sistemas con diagnóstico inicial gratuito (0 €) de forma presencial en Santiago de Compostela y Galicia o en remoto para toda España.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/#contact"
              className="px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-sm inline-flex items-center gap-2 no-underline transition-colors"
            >
              <span>Solicitar diagnóstico gratuito</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            {relatedVertical && (
              <Link
                href={`/servicios/${relatedVertical.slug}`}
                className="px-5 py-3.5 rounded-xl bg-[#161a22] hover:bg-[#1f2530] border border-emerald-500/30 text-emerald-300 font-semibold text-sm inline-flex items-center gap-2 no-underline transition-colors"
              >
                <span>Vertical: {relatedVertical.shortName}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            {relatedCase && (
              <Link
                href={`/casos-de-exito/${relatedCase.slug}`}
                className="px-5 py-3.5 rounded-xl bg-[#161a22] hover:bg-[#1f2530] border border-white/15 text-gray-200 font-semibold text-sm inline-flex items-center gap-2 no-underline transition-colors"
              >
                <span>Caso real: {relatedCase.shortTitle}</span>
              </Link>
            )}
          </div>
        </section>
      </article>
    </ClientPageShell>
  );
}
