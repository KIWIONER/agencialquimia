/**
 * ==============================================================================
 * Página Dinámica: app/servicios/[slug]/page.tsx
 * ==============================================================================
 * Descripción:
 *  Ficha técnica y comercial detallada de cada servicio de AgenciAlquimia.
 *  Generada estáticamente (SSG) con metadatos SEO específicos y JSON-LD Service + FAQPage.
 * ==============================================================================
 */

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowLeft, ArrowRight, Check, ExternalLink, Lock, ShieldCheck, CreditCard } from 'lucide-react';
import ClientPageShell from '@/components/ClientPageShell';
import VerticalLanding from '@/components/VerticalLanding';
import { constructMetadata } from '@/lib/metadata';
import { SERVICES_CATALOG, getServiceBySlug } from '@/lib/content/servicios';
import { VERTICALS_CATALOG, getVerticalBySlug } from '@/lib/content/sectores';
import { CASE_STUDIES_CATALOG } from '@/lib/content/casos-exito';
import { ARTICLES_CATALOG } from '@/lib/content/articulos';

export const dynamicParams = false;

export function generateStaticParams() {
  return [
    ...SERVICES_CATALOG.map((service) => ({
      slug: service.slug,
    })),
    ...VERTICALS_CATALOG.map((vertical) => ({
      slug: vertical.slug,
    })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (service) {
    return constructMetadata({
      title: service.seoTitle,
      description: service.seoDescription,
      path: `/servicios/${service.slug}`,
      keywords: service.keywords,
    });
  }

  const vertical = getVerticalBySlug(slug);
  if (vertical) {
    return constructMetadata({
      title: vertical.seoTitle,
      description: vertical.seoDescription,
      path: `/servicios/${vertical.slug}`,
      keywords: vertical.keywords,
    });
  }

  return constructMetadata({ path: `/servicios/${slug}` });
}

export default async function ServicioDetallePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getServiceBySlug(slug);

  if (!service) {
    const vertical = getVerticalBySlug(slug);
    if (!vertical) {
      notFound();
    }

    return (
      <ClientPageShell>
        <VerticalLanding vertical={vertical} />
      </ClientPageShell>
    );
  }

  const baseUrl = 'https://agencialquimia.com';
  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        '@id': `${baseUrl}/servicios/${service.slug}#service`,
        name: service.title,
        description: service.description,
        provider: {
          '@type': 'ProfessionalService',
          '@id': `${baseUrl}/#organization`,
          name: 'AgenciAlquimia',
          url: baseUrl,
        },
        areaServed: [
          { '@type': 'City', name: 'Santiago de Compostela' },
          { '@type': 'AdministrativeArea', name: 'Galicia' },
          { '@type': 'Country', name: 'España' },
        ],
        offers: service.plans.map((plan) => ({
          '@type': 'Offer',
          name: `${service.shortTitle} — ${plan.planName}`,
          description: `${plan.scope} Setup: ${plan.setupFee}. Mensualidad: ${plan.monthlyFee}.`,
          priceCurrency: 'EUR',
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: service.faqs.map((faq) => ({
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
            name: service.shortTitle,
            item: `${baseUrl}/servicios/${service.slug}`,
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
          __html: JSON.stringify(serviceJsonLd).replace(/</g, '\\u003c'),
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
          {service.badge && (
            <span className="text-[11px] font-bold tracking-wider px-3 py-1 rounded-full bg-emerald-500 text-emerald-950 uppercase">
              {service.badge}
            </span>
          )}
        </div>

        {/* Cabecera del servicio */}
        <header className="space-y-5 max-w-4xl">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
            {service.title}
          </h1>
          <p className="text-lg sm:text-xl text-gray-200 leading-relaxed">{service.description}</p>
          <div className="flex flex-wrap gap-4 pt-2">
            <Link
              href="/#contact"
              className="px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-base inline-flex items-center gap-2 transition-colors no-underline"
            >
              <span>Solicitar diagnóstico gratuito (30 min)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/#pricing"
              className="px-6 py-3.5 rounded-xl bg-[#161a22] hover:bg-[#1f2530] border border-white/10 text-white font-semibold text-base inline-flex items-center gap-2 transition-colors no-underline"
            >
              <span>Ver comparativa completa de planes</span>
            </Link>
          </div>
        </header>

        {/* Qué incluye */}
        <section className="p-8 rounded-3xl bg-[#12161f] border border-white/10 space-y-6">
          <h2 className="text-2xl font-bold text-white">¿Qué ofrecemos exactamente?</h2>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {service.capabilities.map((cap) => (
              <li key={cap} className="flex items-start gap-3 text-base text-gray-200 leading-relaxed">
                <Check className="w-5 h-5 text-emerald-400 shrink-0 mt-1" />
                <span>{cap}</span>
              </li>
            ))}
          </ul>

          {service.supportedItems && service.supportedItems.length > 0 && (
            <div className="pt-6 border-t border-white/10 space-y-3">
              <h3 className="text-lg font-bold text-emerald-400">{service.supportedItemsTitle}</h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-base text-gray-200">
                {service.supportedItems.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Integraciones */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-white">Integraciones y Conectividad</h2>
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#12161f]">
            <table className="w-full text-left border-collapse text-base">
              <thead>
                <tr className="border-b border-white/10 bg-[#161a22] text-emerald-400">
                  <th className="py-4 px-5 font-bold">Categoría</th>
                  <th className="py-4 px-5 font-bold">Sistemas y Capacidades</th>
                  <th className="py-4 px-5 font-bold">Disponibilidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-gray-200">
                {service.integrations.map((row) => (
                  <tr key={row.category}>
                    <td className="py-4 px-5 font-semibold text-white">{row.category}</td>
                    <td className="py-4 px-5">{row.systems}</td>
                    <td className="py-4 px-5 text-emerald-300 font-medium">{row.availability}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Disponibilidad por Plan (Sin duplicar tarjetas de precios) */}
        <section className="p-8 rounded-3xl bg-[#12161f] border border-white/10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-white">¿En qué plan está incluido?</h2>
              <p className="text-base text-gray-300 mt-1">
                Cada plan incluye un conjunto cerrado de herramientas. Si necesitas este módulo fuera de tu plan, puedes añadirlo como implementación extra.
              </p>
            </div>
            <Link
              href="/#pricing"
              className="shrink-0 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-sm inline-flex items-center gap-2 transition-colors no-underline"
            >
              <span>Ver tabla completa de planes</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {service.plans.map((plan) => {
              const isIncluded = plan.accessStatus === 'Incluido de serie';
              return (
                <div
                  key={plan.planName}
                  className={`p-5 rounded-2xl border space-y-2 ${
                    isIncluded
                      ? 'bg-[#141e19] border-emerald-500/40'
                      : 'bg-[#161a22] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-white uppercase tracking-wide">{plan.planName}</h3>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        isIncluded
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {isIncluded ? '✓ Incluido' : '+ Extra'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-200 leading-relaxed">{plan.scope}</p>
                </div>
              );
            })}
          </div>

          <p className="text-sm text-gray-300 border-t border-white/10 pt-4">
            <strong className="text-emerald-400">Nota sobre extras:</strong> {service.extraImplementationNote}
          </p>
        </section>

        {/* Política de Permanencia y Cómo se hace el Pago */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="p-8 rounded-3xl bg-[#12161f] border border-white/10 space-y-4">
            <div className="flex items-center gap-3 text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
              <h2 className="text-xl font-bold text-white">Política de Permanencia</h2>
            </div>
            <ul className="space-y-3 text-base text-gray-200 leading-relaxed">
              <li>
                <strong className="text-white">Compromiso mínimo:</strong> {service.permanencePolicy.minimumTerm}
              </li>
              <li>
                <strong className="text-white">Motivo:</strong> {service.permanencePolicy.reason}
              </li>
              <li>
                <strong className="text-white">Tras el trimestre inicial:</strong> {service.permanencePolicy.afterTerm}
              </li>
              <li>
                <strong className="text-white">Qué cubre la mensualidad:</strong> {service.permanencePolicy.monthlyCoverage}
              </li>
            </ul>
          </div>

          <div className="p-8 rounded-3xl bg-[#12161f] border border-white/10 space-y-4">
            <div className="flex items-center gap-3 text-emerald-400">
              <CreditCard className="w-6 h-6" />
              <h2 className="text-xl font-bold text-white">¿Cómo se hace el pago?</h2>
            </div>
            <ol className="space-y-4">
              {service.paymentSteps.map((step) => (
                <li key={step.step} className="flex items-start gap-3.5 text-base">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono font-bold text-sm shrink-0">
                    {step.step}
                  </span>
                  <div>
                    <p className="font-bold text-white">{step.title}</p>
                    <p className="text-gray-200 leading-relaxed">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Demos relacionadas */}
        {service.relatedDemos.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Demos Relacionadas</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {service.relatedDemos.map((demo) => (
                <div
                  key={demo.title}
                  className="p-6 rounded-2xl bg-[#12161f] border border-white/10 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <h3 className="text-lg font-bold text-white">{demo.title}</h3>
                    <p className="text-base text-gray-200">{demo.description}</p>
                  </div>
                  {demo.isPrivate || !demo.url ? (
                    <Link
                      href="/#contact"
                      className="inline-flex items-center gap-2 text-sm font-bold text-emerald-400 hover:text-emerald-300 no-underline"
                    >
                      <Lock className="w-4 h-4" />
                      <span>Solicitar acceso en llamada de diagnóstico</span>
                    </Link>
                  ) : (
                    <a
                      href={demo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-bold text-emerald-400 hover:text-emerald-300 no-underline"
                    >
                      <span>Probar demo en vivo</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Casos de éxito y guías técnicas relacionadas */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-[#12161f] border border-white/10 space-y-4">
            <h2 className="text-xl font-bold text-white">Casos de éxito relacionados</h2>
            <div className="space-y-3">
              {CASE_STUDIES_CATALOG.filter(
                (item) => item.relatedServiceSlug === service.slug
              )
                .slice(0, 2)
                .map((item) => (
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
              <Link
                href="/casos-de-exito"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline no-underline"
              >
                <span>Ver todos los casos de éxito</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#12161f] border border-white/10 space-y-4">
            <h2 className="text-xl font-bold text-white">Guías técnicas relacionadas</h2>
            <div className="space-y-3">
              {ARTICLES_CATALOG.slice(0, 2).map((article) => (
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
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline no-underline"
              >
                <span>Explorar el Blog Técnico</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Preguntas frecuentes del servicio */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-white">Preguntas Frecuentes (FAQ)</h2>
          <div className="space-y-4">
            {service.faqs.map((faq) => (
              <details
                key={faq.question}
                className="group p-6 rounded-2xl bg-[#12161f] border border-white/10 open:border-emerald-500/40 transition-colors"
              >
                <summary className="font-semibold text-base sm:text-lg text-white cursor-pointer list-none flex items-center justify-between gap-4">
                  <span>{faq.question}</span>
                  <span className="text-emerald-400 text-xl font-bold group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>
                <p className="mt-4 text-base text-gray-200 leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
          <div className="p-5 rounded-2xl bg-[#12161f] border border-emerald-500/25 text-sm sm:text-base text-gray-200 leading-relaxed">
            <strong className="text-emerald-400">Política de servicios extra por plan:</strong> {service.extraImplementationNote}
          </div>
        </section>
      </article>
    </ClientPageShell>
  );
}
