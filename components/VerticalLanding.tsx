/**
 * ==============================================================================
 * Componente: VerticalLanding.tsx
 * ==============================================================================
 * Descripción:
 *  Plantilla Server-first para páginas verticales por sector (/servicios/clinicas,
 *  /servicios/restaurantes, /servicios/comercios).
 *  Incluye marcado JSON-LD completo (LocalBusiness sin dirección residencial,
 *  Service, FAQPage y BreadcrumbList) con escape XSS.
 * ==============================================================================
 */

import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { VerticalDetail } from '@/types/vertical';
import { getServiceBySlug } from '@/lib/content/servicios';
import { CASE_STUDIES_CATALOG } from '@/lib/content/casos-exito';
import { ARTICLES_CATALOG } from '@/lib/content/articulos';

interface VerticalLandingProps {
  vertical: VerticalDetail;
}

/**
 * Determina de forma segura si una URL apunta a un origen externo comparando
 * el `origin` parseado (evita falsos positivos por substring matching).
 */
function isExternalUrl(url: string, baseOrigin: string): boolean {
  try {
    const parsed = new URL(url, baseOrigin);
    return parsed.origin !== baseOrigin;
  } catch {
    return false;
  }
}

export default function VerticalLanding({ vertical }: VerticalLandingProps) {
  const baseUrl = 'https://agencialquimia.com';
  const isDemoExternal = vertical.demo.url ? isExternalUrl(vertical.demo.url, baseUrl) : false;

  const verticalJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['ProfessionalService', 'LocalBusiness'],
        '@id': `${baseUrl}/#organization`,
        name: 'AgenciAlquimia',
        url: baseUrl,
        telephone: '+34604051111',
        email: 'hola@agencialquimia.com',
        priceRange: '€€',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Santiago de Compostela',
          addressRegion: 'Galicia',
          addressCountry: 'ES',
        },
        areaServed: [
          { '@type': 'City', name: 'Santiago de Compostela' },
          { '@type': 'AdministrativeArea', name: 'A Coruña' },
          { '@type': 'AdministrativeArea', name: 'Galicia' },
          { '@type': 'Country', name: 'España' },
        ],
      },
      {
        '@type': 'Service',
        '@id': `${baseUrl}/servicios/${vertical.slug}#service`,
        name: vertical.h1,
        serviceType: vertical.serviceType,
        description: vertical.seoDescription,
        provider: {
          '@id': `${baseUrl}/#organization`,
        },
        areaServed: [
          { '@type': 'City', name: 'Santiago de Compostela' },
          { '@type': 'AdministrativeArea', name: 'A Coruña' },
          { '@type': 'AdministrativeArea', name: 'Galicia' },
          { '@type': 'Country', name: 'España' },
        ],
        offers: [
          {
            '@type': 'Offer',
            name: `${vertical.shortName} — Diagnóstico Inicial`,
            price: '0',
            priceCurrency: 'EUR',
          },
          {
            '@type': 'Offer',
            name: `${vertical.shortName} — Plan Base`,
            price: '97',
            priceCurrency: 'EUR',
          },
          {
            '@type': 'Offer',
            name: `${vertical.shortName} — Plan Crecimiento`,
            price: '197',
            priceCurrency: 'EUR',
          },
          {
            '@type': 'Offer',
            name: `${vertical.shortName} — Plan Pro Multi-Agente`,
            price: '397',
            priceCurrency: 'EUR',
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: vertical.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Servicios', item: `${baseUrl}/servicios` },
          {
            '@type': 'ListItem',
            position: 3,
            name: vertical.shortName,
            item: `${baseUrl}/servicios/${vertical.slug}`,
          },
        ],
      },
    ],
  };

  const relatedServices = vertical.relatedServiceSlugs
    .map((slug) => getServiceBySlug(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const relatedCases = CASE_STUDIES_CATALOG.filter(
    (item) => item.relatedVerticalSlug === vertical.slug
  );
  const relatedArticles = ARTICLES_CATALOG.filter(
    (article) => article.relatedVerticalSlug === vertical.slug
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(verticalJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <article className="py-12 md:py-20 px-6 max-w-6xl mx-auto space-y-16">
        {/* Migas de pan y retorno */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/servicios"
            className="inline-flex items-center gap-2 text-base font-semibold text-emerald-400 hover:text-emerald-300 no-underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al catálogo de servicios</span>
          </Link>
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 px-3 py-1 rounded-full bg-[#161a22] border border-emerald-500/30">
            {vertical.badge}
          </span>
        </div>

        {/* Hero Vertical */}
        <header className="space-y-6">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
            {vertical.h1}
          </h1>
          <p className="text-lg sm:text-xl text-gray-200 max-w-4xl leading-relaxed">
            {vertical.heroSubtitle}
          </p>
          <p className="text-sm sm:text-base text-emerald-300 font-medium max-w-3xl">
            {vertical.localPromise}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <Link
              href="/#contact"
              className="px-7 py-4 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20 inline-flex items-center justify-center gap-2 transition-colors no-underline"
            >
              <span>Solicitar diagnóstico gratuito (0 €)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            {vertical.demo.url && (
              <a
                href={vertical.demo.url}
                target={isDemoExternal ? '_blank' : undefined}
                rel={isDemoExternal ? 'noopener noreferrer' : undefined}
                className="px-7 py-4 bg-[#161a22] hover:bg-[#1f2430] border border-white/15 text-white font-bold rounded-xl inline-flex items-center justify-center gap-2 transition-colors no-underline"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>{vertical.demo.title}</span>
              </a>
            )}
          </div>
        </header>

        {/* Métricas clave del sector */}
        <section aria-label="Métricas de impacto" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {vertical.metrics.map((metric) => (
            <div
              key={metric.label}
              className="p-6 rounded-2xl bg-[#12161f] border border-white/10 space-y-2"
            >
              <p className="text-3xl sm:text-4xl font-bold text-emerald-400">{metric.value}</p>
              <p className="text-base font-bold text-white">{metric.label}</p>
              <p className="text-sm text-gray-300 leading-relaxed">{metric.detail}</p>
            </div>
          ))}
        </section>

        {/* Casos de uso reales del sector */}
        <section className="space-y-8">
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Qué automatizamos en {vertical.shortName}
            </h2>
            <p className="text-gray-300 text-base">
              Flujos diseñados específicamente para la operativa diaria de tu sector.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {vertical.useCases.map((useCase) => (
              <div
                key={useCase.title}
                className="p-6 rounded-2xl glass-card-dark border border-white/10 space-y-3"
              >
                <h3 className="text-xl font-bold text-white">{useCase.title}</h3>
                <p className="text-sm text-gray-300 leading-relaxed">
                  <strong className="text-gray-100">Problema habitual:</strong> {useCase.problem}
                </p>
                <p className="text-sm text-gray-200 leading-relaxed">
                  <strong className="text-emerald-400">Solución AgenciAlquimia:</strong> {useCase.solution}
                </p>
                <p className="text-sm text-emerald-300 font-semibold flex items-start gap-2 pt-1">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{useCase.impact}</span>
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Ejemplo real de conversación */}
        <section className="p-6 sm:p-8 rounded-3xl bg-[#12161f] border border-emerald-500/25 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <MessageCircle className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Ejemplo de conversación real
              </h2>
            </div>
            <span className="text-xs font-semibold text-emerald-300 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30">
              {vertical.conversationFlow.channelLabel}
            </span>
          </div>

          <div className="space-y-4">
            {vertical.conversationFlow.messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.sender === 'client' ? 'items-start' : 'items-end'
                }`}
              >
                <div
                  className={`max-w-2xl rounded-2xl px-4 py-3 text-sm sm:text-base leading-relaxed ${
                    msg.sender === 'client'
                      ? 'bg-[#161a22] border border-white/10 text-gray-100'
                      : 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-50'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.meta && (
                    <p className="text-[11px] text-gray-400 mt-1.5 font-medium">{msg.meta}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs text-emerald-400 font-semibold pt-2">
            {vertical.conversationFlow.syncLabel}
          </p>
        </section>

        {/* Objeciones y garantías */}
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <span>Garantías técnicas y operativas</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {vertical.objections.map((item) => (
              <div
                key={item.objection}
                className="p-6 rounded-2xl bg-[#12161f] border border-white/10 space-y-2.5"
              >
                <h3 className="text-base font-bold text-emerald-300">{item.objection}</h3>
                <p className="text-sm text-gray-200 leading-relaxed">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Tarifas transparentes */}
        <section className="p-6 sm:p-8 rounded-3xl glass-card-dark border border-white/10 space-y-4">
          <h2 className="text-2xl font-bold text-white">Tarifas públicas y transparentes</h2>
          <p className="text-sm sm:text-base text-gray-200 leading-relaxed">
            Sin permanencias ocultas ni comisiones por reserva o venta. Empezamos con un{' '}
            <strong className="text-emerald-400">diagnóstico gratuito (0 €)</strong> de 30 minutos, un setup inicial a medida y mantenimiento mensual escalable: <strong className="text-white">97 €/mes</strong> (Base), <strong className="text-white">197 €/mes</strong> (Crecimiento) o <strong className="text-white">397 €/mes</strong> (Pro Multi-Agente).
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            {relatedServices.map((service) => (
              <Link
                key={service.slug}
                href={`/servicios/${service.slug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#161a22] hover:bg-[#1f2530] border border-white/15 text-xs sm:text-sm font-semibold text-emerald-300 no-underline transition-colors"
              >
                <span>Ver detalle: {service.shortTitle}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            ))}
          </div>
        </section>

        {/* Topic Cluster: Casos de Éxito y Guías Técnicas Relacionadas */}
        {(relatedCases.length > 0 || relatedArticles.length > 0) && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {relatedCases.length > 0 && (
              <div className="p-6 rounded-2xl bg-[#12161f] border border-white/10 space-y-4">
                <h2 className="text-xl font-bold text-white">Casos de éxito relacionados</h2>
                <div className="space-y-3">
                  {relatedCases.map((item) => (
                    <Link
                      key={item.slug}
                      href={`/casos-de-exito/${item.slug}`}
                      className="block p-4 rounded-xl bg-[#161a22] hover:bg-[#1c222e] border border-white/5 hover:border-emerald-500/30 transition-colors no-underline group"
                    >
                      <p className="text-sm font-bold text-emerald-400 group-hover:text-emerald-300">
                        {item.shortTitle}
                      </p>
                      <p className="text-xs sm:text-sm text-gray-300 mt-1 line-clamp-2">
                        {item.summary}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {relatedArticles.length > 0 && (
              <div className="p-6 rounded-2xl bg-[#12161f] border border-white/10 space-y-4">
                <h2 className="text-xl font-bold text-white">Guías técnicas relacionadas</h2>
                <div className="space-y-3">
                  {relatedArticles.map((article) => (
                    <Link
                      key={article.slug}
                      href={`/blog/${article.slug}`}
                      className="block p-4 rounded-xl bg-[#161a22] hover:bg-[#1c222e] border border-white/5 hover:border-emerald-500/30 transition-colors no-underline group"
                    >
                      <p className="text-sm font-bold text-emerald-400 group-hover:text-emerald-300">
                        {article.shortTitle}
                      </p>
                      <p className="text-xs sm:text-sm text-gray-300 mt-1 line-clamp-2">
                        {article.executiveSummary}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* FAQs específicas del sector */}
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Preguntas frecuentes sobre {vertical.shortName}
          </h2>
          <div className="space-y-4">
            {vertical.faqs.map((faq) => (
              <div
                key={faq.question}
                className="p-6 rounded-2xl bg-[#12161f] border border-white/10 space-y-2"
              >
                <h3 className="text-lg font-bold text-white">{faq.question}</h3>
                <p className="text-sm sm:text-base text-gray-300 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </article>
    </>
  );
}
