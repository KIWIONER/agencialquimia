/**
 * ==============================================================================
 * Página: app/blog/page.tsx
 * ==============================================================================
 * Descripción:
 *  Índice del blog técnico de AgenciAlquimia (/blog) con guías prácticas de
 *  ingeniería IA, seguridad LLM y automatización para pymes.
 * ==============================================================================
 */

import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import ClientPageShell from '@/components/ClientPageShell';
import { constructMetadata } from '@/lib/metadata';
import { ARTICLES_CATALOG } from '@/lib/content/articulos';

export const metadata: Metadata = constructMetadata({
  title: 'Blog Técnico de IA, RAG y Automatización | AgenciAlquimia',
  description:
    'Guías de ingeniería aplicada: validación determinista post-LLM, reservas 24/7 por WhatsApp, observabilidad RAG y sistemas Multi-Agente en producción.',
  path: '/blog',
  keywords: [
    'blog ingeniería IA agentes producción',
    'guía validación post-LLM WhatsApp',
    'arquitectura RAG Qdrant Langfuse',
    'automatización pymes España Galicia',
  ],
});

export default function BlogPage() {
  return (
    <ClientPageShell>
      <section className="py-16 md:py-24 px-6 max-w-6xl mx-auto space-y-14">
        <header className="text-center max-w-3xl mx-auto space-y-5">
          <span className="inline-flex items-center gap-2 text-emerald-400 font-bold tracking-widest text-xs uppercase px-3.5 py-1.5 rounded-full bg-[#161a22] border border-emerald-500/30">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Blog Técnico &amp; Guías GEO</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Ingeniería IA <span className="text-emerald-400">sin humo ni teoría vacía</span>
          </h1>
          <p className="text-gray-200 text-lg sm:text-xl leading-relaxed">
            Patrones reales de arquitectura, seguridad y automatización que aplicamos en AgenciAlquimia para llevar agentes de IA a producción.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-6">
          {ARTICLES_CATALOG.map((article) => (
            <article
              key={article.slug}
              className="p-7 sm:p-8 rounded-3xl glass-card-dark border border-white/10 hover:border-emerald-500/40 flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all"
            >
              <div className="space-y-3 max-w-3xl">
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                  <span className="text-emerald-400 uppercase tracking-wider">
                    {article.category}
                  </span>
                  <span className="text-gray-400">·</span>
                  <span className="inline-flex items-center gap-1 text-gray-300">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{article.readingTimeMinutes} min lectura</span>
                  </span>
                  <span className="text-gray-400">·</span>
                  <time dateTime={article.publishedAt} className="text-gray-400">
                    {article.publishedAt}
                  </time>
                </div>
                <h2 className="text-2xl font-bold text-white">{article.title}</h2>
                <p className="text-sm sm:text-base text-gray-200 leading-relaxed">
                  {article.executiveSummary}
                </p>
              </div>

              <Link
                href={`/blog/${article.slug}`}
                className="shrink-0 px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors no-underline"
              >
                <span>Leer guía técnica</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </article>
          ))}
        </div>
      </section>
    </ClientPageShell>
  );
}
