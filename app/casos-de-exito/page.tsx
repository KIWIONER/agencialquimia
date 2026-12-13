/**
 * ==============================================================================
 * Página: app/casos-de-exito/page.tsx
 * ==============================================================================
 * Descripción:
 *  Índice de casos de ingeniería y sistemas reales en producción desplegados
 *  por AgenciAlquimia (/casos-de-exito).
 * ==============================================================================
 */

import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, Code2, ExternalLink } from 'lucide-react';
import ClientPageShell from '@/components/ClientPageShell';
import { constructMetadata } from '@/lib/metadata';
import { CASE_STUDIES_CATALOG } from '@/lib/content/casos-exito';

export const metadata: Metadata = constructMetadata({
  title: 'Casos de Éxito de Ingeniería IA en Producción | AgenciAlquimia',
  description:
    'Arquitecturas reales en producción: agentes WhatsApp, RAG verificable en Qdrant, Stripe idempotente y sistemas Multi-Agente para pymes en Galicia y España.',
  path: '/casos-de-exito',
  keywords: [
    'casos de éxito inteligencia artificial pymes',
    'arquitectura RAG Qdrant producción',
    'agentes WhatsApp Stripe LangGraph',
    'proyectos ingeniería IA Galicia España',
  ],
});

export default function CasosDeExitoPage() {
  return (
    <ClientPageShell>
      <section className="py-16 md:py-24 px-6 max-w-7xl mx-auto space-y-14">
        <header className="text-center max-w-3xl mx-auto space-y-5">
          <span className="inline-flex items-center gap-2 text-emerald-400 font-bold tracking-widest text-xs uppercase px-3.5 py-1.5 rounded-full bg-[#161a22] border border-emerald-500/30">
            <Code2 className="w-3.5 h-3.5" />
            <span>Ingeniería en Producción</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Casos de Éxito y <span className="text-emerald-400">Arquitecturas Reales</span>
          </h1>
          <p className="text-gray-200 text-lg sm:text-xl leading-relaxed">
            Sistemas completos (Cuerpo + Cerebro) diseñados, asegurados y desplegados en producción para negocios de Galicia y toda España.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {CASE_STUDIES_CATALOG.map((item) => (
            <article
              key={item.slug}
              className="p-8 rounded-3xl glass-card-dark border border-white/10 hover:border-emerald-500/40 flex flex-col justify-between gap-6 transition-all"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    {item.sector}
                  </span>
                  <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#161a22] border border-white/10 text-gray-300">
                    {item.badge}
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-white">{item.title}</h2>
                <p className="text-sm sm:text-base text-gray-200 leading-relaxed">{item.summary}</p>

                <div className="grid grid-cols-3 gap-3 pt-2">
                  {item.metrics.map((metric) => (
                    <div
                      key={metric.label}
                      className="p-3 rounded-xl bg-[#12161f] border border-white/5 text-center"
                    >
                      <p className="text-lg font-bold text-emerald-400">{metric.value}</p>
                      <p className="text-[11px] text-gray-300 leading-tight mt-0.5">
                        {metric.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={`/casos-de-exito/${item.slug}`}
                  className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-sm inline-flex items-center gap-2 transition-colors no-underline"
                >
                  <span>Ver arquitectura completa</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {item.demoUrl && (
                  <a
                    href={item.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-3 rounded-xl bg-[#161a22] hover:bg-[#1f2530] border border-white/15 text-gray-200 hover:text-white font-semibold text-sm inline-flex items-center gap-1.5 transition-colors no-underline"
                  >
                    <span>Demo</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </ClientPageShell>
  );
}
