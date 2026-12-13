/**
 * ==============================================================================
 * Página: app/servicios/page.tsx
 * ==============================================================================
 * Descripción:
 *  Catálogo oficial completo de servicios de AgenciAlquimia (/servicios).
 *  Renderizado como Server Component para máximo SEO e indexación en Google,
 *  incluyendo transparencia de precios, permanencia, proceso de pago y FAQs.
 * ==============================================================================
 */

import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, Check, ShieldCheck, CreditCard, Clock } from 'lucide-react';
import ClientPageShell from '@/components/ClientPageShell';
import { constructMetadata } from '@/lib/metadata';
import { SERVICES_CATALOG, GENERAL_TRANSPARENCY_FAQS } from '@/lib/content/servicios';
import { VERTICALS_CATALOG } from '@/lib/content/sectores';

export const metadata: Metadata = constructMetadata({
  title: 'Servicios de Automatización e IA para Pymes | AgenciAlquimia',
  description:
    'Catálogo completo de AgenciAlquimia: Centralita WhatsApp IA, Gestión de Documentos, Integración de Sistemas, Reservas Automáticas y Webs/LMS con IA. Precios claros y demos en vivo.',
  path: '/servicios',
  keywords: [
    'Servicios automatización IA pymes',
    'Centralita WhatsApp IA España',
    'Gestión documental IA facturas albaranes',
    'Integración sistemas n8n CRM',
    'Agencia IA Santiago de Compostela',
  ],
});

export default function ServiciosPage() {
  return (
    <ClientPageShell>
      <section className="py-16 md:py-24 px-6 max-w-7xl mx-auto space-y-20">
        {/* Encabezado principal */}
        <header className="text-center max-w-3xl mx-auto space-y-5">
          <span className="inline-block text-emerald-400 font-bold tracking-widest text-xs uppercase px-3.5 py-1.5 rounded-full bg-[#161a22] border border-emerald-500/30">
            Catálogo Oficial &amp; Transparencia Total
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Nuestros servicios de <span className="text-emerald-400">Automatización e IA</span>
          </h1>
          <p className="text-gray-200 text-lg sm:text-xl leading-relaxed">
            Todo explicado con claridad: qué implantamos, con qué herramientas se integra, cuánto cuesta cada plan, cómo se realiza el pago y cuál es nuestra política de permanencia.
          </p>
        </header>

        {/* Grid de los 5 servicios */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {SERVICES_CATALOG.map((service) => (
            <article
              key={service.slug}
              className="p-8 rounded-3xl glass-card-dark flex flex-col justify-between hover:border-emerald-500/40 transition-all duration-300"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-emerald-400 font-bold uppercase tracking-wider">
                    Servicio 0{service.order}
                  </span>
                  {service.badge && (
                    <span className="text-[10px] font-bold tracking-wider px-2.5 py-1 rounded-full bg-emerald-500 text-emerald-950 uppercase">
                      {service.badge}
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-bold text-white">{service.shortTitle}</h2>
                <p className="text-gray-200 text-base leading-relaxed">{service.summary}</p>
                <ul className="space-y-2.5 pt-2 text-base text-gray-100">
                  {service.capabilities.slice(0, 3).map((cap) => (
                    <li key={cap} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-white/10 space-y-3">
                <p className="text-sm text-gray-300">
                  Incluido de serie desde:{' '}
                  <strong className="text-emerald-400">{service.includedFromPlan}</strong>
                </p>
                <p className="text-xs text-gray-400">
                  También contratable como módulo extra en otros planes.
                </p>
                <Link
                  href={`/servicios/${service.slug}`}
                  className="w-full py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-base flex items-center justify-center gap-2 transition-colors no-underline"
                >
                  <span>Ver solución, integraciones y FAQ</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        {/* Soluciones Verticales por Sector */}
        <section aria-label="Soluciones por Sector" className="space-y-8">
          <div className="space-y-2">
            <span className="inline-block text-emerald-400 font-bold tracking-widest text-xs uppercase px-3 py-1 rounded-full bg-[#161a22] border border-emerald-500/30">
              Soluciones por Sector
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Automatización adaptada a tu tipo de negocio
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {VERTICALS_CATALOG.map((vertical) => (
              <Link
                key={vertical.slug}
                href={`/servicios/${vertical.slug}`}
                className="p-6 rounded-2xl bg-[#12161f] hover:bg-[#161c28] border border-white/10 hover:border-emerald-500/40 flex flex-col justify-between gap-4 transition-all group no-underline"
              >
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    {vertical.shortName}
                  </span>
                  <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                    {vertical.h1}
                  </h3>
                  <p className="text-sm text-gray-300 leading-relaxed line-clamp-3">
                    {vertical.seoDescription}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-400">
                  <span>Ver casos y preguntas frecuentes</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Bloque de Transparencia: Permanencia, Pagos y Horario */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-7 rounded-2xl bg-[#12161f] border border-white/10 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-white">Política de Permanencia</h2>
            <p className="text-base text-gray-200 leading-relaxed">
              Compromiso mínimo de <strong>3 meses</strong> desde la puesta en marcha para ajustar los flujos con tráfico real y consolidar resultados. Después, continuidad mes a mes sin ataduras.
            </p>
          </div>

          <div className="p-7 rounded-2xl bg-[#12161f] border border-white/10 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <CreditCard className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-white">Cómo se hace el Pago</h2>
            <p className="text-base text-gray-200 leading-relaxed">
              1) Consultoría gratuita de 30 min (0 €). 2) Abono del setup único contra factura oficial al aprobar la propuesta. 3) Cuota mensual recurrente tras la entrega en producción (transferencia, domiciliación o enlace acordado).
            </p>
          </div>

          <div className="p-7 rounded-2xl bg-[#12161f] border border-white/10 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Clock className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-white">Soporte y Cobertura</h2>
            <p className="text-base text-gray-200 leading-relaxed">
              Hosting en infraestructura propia y soporte mensual continuo en horario de España: Lunes a Jueves (09:30–13:30 y 16:00–19:00) y Viernes (09:30–14:00). Servicio en Santiago, Galicia y toda España.
            </p>
          </div>
        </section>

        {/* Preguntas Frecuentes Generales */}
        <section className="max-w-4xl mx-auto space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-white text-center">
            Preguntas Frecuentes sobre Contratación
          </h2>
          <div className="space-y-4">
            {GENERAL_TRANSPARENCY_FAQS.map((faq) => (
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
        </section>

        {/* CTA final */}
        <div className="text-center space-y-4 pt-4">
          <Link
            href="/#contact"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-base transition-colors no-underline shadow-lg shadow-emerald-500/20"
          >
            <span>Solicitar consultoría gratuita de 30 minutos</span>
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>
    </ClientPageShell>
  );
}
