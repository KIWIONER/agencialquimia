/**
 * ==============================================================================
 * Componente: Pricing.tsx
 * ==============================================================================
 * Descripción:
 *  Tabla de precios transparente en Tema Negro-Grisáceo (#0b0d10).
 * 
 * Estética Visual:
 *  1. Planes en cristal negro-grisáceo (`glass-card-dark` - `#161a22`).
 *  2. Plan Destacado "Más Popular": Resaltado en verde esmeralda neón sobre carbón oscuro.
 *  3. Garantía y Diagnóstico Gratuito.
 * ==============================================================================
 */

import Link from 'next/link';
import { Check, Star, ArrowRight, ShieldCheck, CreditCard } from 'lucide-react';
import { GENERAL_TRANSPARENCY_FAQS } from '@/lib/content/servicios';

export default function Pricing() {
  return (
    <section id="pricing" className="min-h-screen flex flex-col justify-center pt-28 pb-24 bg-[#0b0d10] border-y border-white/10 relative">
      <div className="max-w-7xl mx-auto px-6 w-full">
        {/* Encabezado de precios */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-4">
          <span className="inline-block mb-2 text-emerald-400 font-bold tracking-widest text-xs uppercase px-3.5 py-1.5 rounded-full bg-[#161a22] border border-emerald-500/30">
            Precios Transparentes
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white">
            Inversión clara, retorno <span className="text-emerald-400">inmediato</span>
          </h2>
          <p className="text-gray-300 text-lg">
            Cada plan incluye un setup único de configuración y una mensualidad de mantenimiento, soporte y hosting.
          </p>
        </div>

        {/* Grid comparativo en Fondo Negro-Grisáceo */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 mb-12">
          {/* Nivel 1: Plan Esencial */}
          <div className="p-8 rounded-3xl glass-card-dark flex flex-col justify-between hover:border-emerald-500/40 transition-all duration-300">
            <div>
              <h3 className="text-xl font-bold text-white uppercase tracking-wide">PLAN ESENCIAL</h3>
              <p className="text-emerald-400 text-xs font-semibold mt-1">Setup: 800€ (pago único)</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="text-5xl font-extrabold text-white">97€</span>
                <span className="text-gray-400 text-sm font-semibold">/mes</span>
              </div>
              <ul className="mt-8 space-y-4 text-sm text-gray-200">
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Agente IA en WhatsApp</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Web corporativa con formulario</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Gestión de citas con Google Calendar</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Hosting en infraestructura propia</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Soporte mensual continuo</span>
                </li>
              </ul>
            </div>
            <div className="mt-8 pt-6 border-t border-white/10 space-y-3">
              <a
                href="#contact"
                className="w-full py-3.5 px-6 rounded-xl bg-[#1f2530] hover:bg-[#28303f] border border-white/10 text-white font-bold text-center block transition-colors no-underline"
              >
                Seleccionar Plan
              </a>
              <p className="text-[11px] text-center text-gray-400">
                Ideal para: autónomos, clínicas pequeñas
              </p>
            </div>
          </div>

          {/* Nivel 2: Plan Operacional (Destacado) */}
          <div className="relative p-8 rounded-3xl bg-[#141e19] text-white shadow-2xl border-2 border-emerald-400 flex flex-col justify-between scale-105 z-10">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-emerald-500 text-emerald-950 text-xs font-extrabold tracking-widest uppercase flex items-center gap-1.5 shadow-lg shadow-emerald-500/30">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>MÁS POPULAR</span>
            </div>
            <div>
              <h3 className="text-xl font-bold text-white uppercase tracking-wide">PLAN OPERACIONAL</h3>
              <p className="text-emerald-400 text-xs font-semibold mt-1">Setup: 1.800€ (pago único)</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="text-5xl font-extrabold text-white">197€</span>
                <span className="text-gray-300 text-sm font-semibold">/mes</span>
              </div>
              <ul className="mt-8 space-y-4 text-sm text-gray-200">
                <li className="flex items-center gap-3 font-semibold text-emerald-400">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Todo lo del Plan Esencial, más:</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Agente IA multicanal (WhatsApp + Web)</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Procesamiento automático de documentos</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Automatizaciones personalizadas</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>CRM básico de captación de leads</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Notificaciones automáticas al equipo</span>
                </li>
              </ul>
            </div>
            <div className="mt-8 pt-6 border-t border-emerald-500/30 space-y-3">
              <a
                href="#contact"
                className="w-full py-3.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-center block transition-colors shadow-lg shadow-emerald-500/25 no-underline"
              >
                Seleccionar Plan
              </a>
              <p className="text-[11px] text-center text-emerald-300/80">
                Ideal para: restaurantes, inmobiliarias, centros médicos
              </p>
            </div>
          </div>

          {/* Nivel 3: Plan Ecosistema */}
          <div className="p-8 rounded-3xl glass-card-dark flex flex-col justify-between hover:border-emerald-500/40 transition-all duration-300">
            <div>
              <h3 className="text-xl font-bold text-white uppercase tracking-wide">PLAN ECOSISTEMA</h3>
              <p className="text-emerald-400 text-xs font-semibold mt-1">Setup: 3.500€ (pago único)</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="text-5xl font-extrabold text-white">397€</span>
                <span className="text-gray-400 text-sm font-semibold">/mes</span>
              </div>
              <ul className="mt-8 space-y-4 text-sm text-gray-200">
                <li className="flex items-center gap-3 font-semibold text-emerald-400">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Todo lo anterior, más:</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Panel admin a medida</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>IA avanzada (Memoria y Contexto profundo)</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Campus LMS o plataforma de formación</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Seguimiento de leads automático</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Reunión mensual de optimización</span>
                </li>
              </ul>
            </div>
            <div className="mt-8 pt-6 border-t border-white/10 space-y-3">
              <a
                href="#contact"
                className="w-full py-3.5 px-6 rounded-xl bg-[#1f2530] hover:bg-[#28303f] border border-white/10 text-white font-bold text-center block transition-colors no-underline"
              >
                Seleccionar Plan
              </a>
              <p className="text-[11px] text-center text-gray-400">
                Ideal para: academias, agencias, empresas con equipo
              </p>
            </div>
          </div>
        </div>

        {/* Nota pie de página */}
        <div className="text-center max-w-2xl mx-auto space-y-3 pt-6">
          <p className="text-xs text-emerald-400 font-semibold">
            * Compromiso mínimo de 3 meses para asegurar la optimización y resultados del sistema.
          </p>
          <p className="text-sm text-gray-300">
            ¿No sabes qué plan necesitas? El diagnóstico gratuito de 30 min te lo aclara hoy mismo. Sin compromiso.
          </p>
          <a
            href="#contact"
            className="inline-flex items-center gap-2 font-bold text-emerald-400 hover:text-emerald-300 text-lg no-underline pt-2"
          >
            <span>Solicitar diagnóstico gratuito</span>
            <ArrowRight className="w-5 h-5" />
          </a>
        </div>

        {/* Matriz Comparativa Única: Qué incluye cada plan vs. Extras */}
        <div className="mt-16 pt-14 border-t border-white/10 space-y-10">
          <div className="space-y-4">
            <div className="text-center max-w-3xl mx-auto space-y-2">
              <h3 className="text-2xl font-bold text-white">Qué incluye cada plan vs. Servicios Extra</h3>
              <p className="text-base text-gray-300">
                Cada plan incluye un conjunto cerrado de herramientas. Cualquier módulo marcado como{' '}
                <span className="text-amber-300 font-semibold">+ Extra</span> puede añadirse pagando su implementación aparte.
              </p>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#12161f]">
              <table className="w-full text-left border-collapse text-sm sm:text-base">
                <thead>
                  <tr className="border-b border-white/10 bg-[#161a22] text-white">
                    <th className="py-4 px-5 font-bold">Módulo / Servicio</th>
                    <th className="py-4 px-5 font-bold text-center">Plan Esencial (97€)</th>
                    <th className="py-4 px-5 font-bold text-center text-emerald-400">Plan Operacional (197€)</th>
                    <th className="py-4 px-5 font-bold text-center">Plan Ecosistema (397€)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-gray-200">
                  <tr>
                    <td className="py-3.5 px-5 font-medium text-white">Agente IA en WhatsApp + Google Calendar</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-5 font-medium text-white">Web corporativa + Hosting propio + Soporte</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-5 font-medium text-white">Agente IA multicanal (WhatsApp + Web)</td>
                    <td className="py-3.5 px-5 text-center text-amber-300 font-semibold">+ Extra</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-5 font-medium text-white">Procesamiento automático de documentos</td>
                    <td className="py-3.5 px-5 text-center text-amber-300 font-semibold">+ Extra</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-5 font-medium text-white">Automatizaciones personalizadas, CRM básico y alertas</td>
                    <td className="py-3.5 px-5 text-center text-amber-300 font-semibold">+ Extra</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-5 font-medium text-white">Panel admin a medida + IA memoria profunda</td>
                    <td className="py-3.5 px-5 text-center text-amber-300 font-semibold">+ Extra</td>
                    <td className="py-3.5 px-5 text-center text-amber-300 font-semibold">+ Extra</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-5 font-medium text-white">Campus LMS con Tutor IA + Seguimiento + Reunión mensual</td>
                    <td className="py-3.5 px-5 text-center text-amber-300 font-semibold">+ Extra</td>
                    <td className="py-3.5 px-5 text-center text-amber-300 font-semibold">+ Extra</td>
                    <td className="py-3.5 px-5 text-center text-emerald-400 font-bold">✓ Incluido</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-5 font-medium text-white">Desarrollos o integraciones fuera de catálogo</td>
                    <td className="py-3.5 px-5 text-center text-amber-300 font-semibold">+ Extra</td>
                    <td className="py-3.5 px-5 text-center text-amber-300 font-semibold">+ Extra</td>
                    <td className="py-3.5 px-5 text-center text-amber-300 font-semibold">+ Extra</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-[#12161f] border border-white/10 space-y-2.5">
              <div className="flex items-center gap-2.5 text-emerald-400">
                <ShieldCheck className="w-5 h-5" />
                <h3 className="text-lg font-bold text-white">Política de Permanencia</h3>
              </div>
              <p className="text-base text-gray-200 leading-relaxed">
                Compromiso mínimo de <strong>3 meses</strong> desde la puesta en marcha para ajustar las respuestas con tráfico real y consolidar el retorno. Pasado el trimestre inicial, continúas mes a mes sin ataduras.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#12161f] border border-white/10 space-y-2.5">
              <div className="flex items-center gap-2.5 text-emerald-400">
                <CreditCard className="w-5 h-5" />
                <h3 className="text-lg font-bold text-white">Cómo se hace el Pago</h3>
              </div>
              <p className="text-base text-gray-200 leading-relaxed">
                1) Diagnóstico gratuito (0 €). 2) Pago del setup único contra factura oficial al aprobar el proyecto. 3) Cuota mensual recurrente tras el despliegue en producción (transferencia, domiciliación o enlace acordado).
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#12161f] border border-emerald-500/25 space-y-2">
            <h3 className="text-lg font-bold text-white">¿Necesitas un servicio fuera de tu plan? (Extras a medida)</h3>
            <p className="text-base text-gray-200 leading-relaxed">
              Cada plan incluye un conjunto cerrado de herramientas. Los módulos avanzados (como <strong>Campus LMS</strong>, <strong>Panel admin a medida</strong> o <strong>IA con memoria profunda</strong>) vienen incluidos de serie solo en el <strong>Plan Ecosistema</strong>. Si contratas Plan Esencial o Plan Operacional y quieres añadir una función de un plan superior, o si en Plan Ecosistema necesitas algo adicional fuera de catálogo, puedes añadirlo abonando esa <strong>implementación extra</strong>.
            </p>
          </div>

          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-xl font-bold text-white">Preguntas Frecuentes (FAQ)</h3>
              <Link
                href="/servicios"
                className="text-sm font-bold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 no-underline"
              >
                <span>Ver detalle técnico por servicio</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {GENERAL_TRANSPARENCY_FAQS.map((faq) => (
                <details
                  key={faq.question}
                  className="group p-5 rounded-2xl bg-[#12161f] border border-white/10 open:border-emerald-500/40 transition-colors"
                >
                  <summary className="font-semibold text-base text-white cursor-pointer list-none flex items-center justify-between gap-3">
                    <span>{faq.question}</span>
                    <span className="text-emerald-400 text-lg font-bold group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm text-gray-200 leading-relaxed">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
