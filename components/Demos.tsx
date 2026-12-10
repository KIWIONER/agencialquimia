/**
 * ==============================================================================
 * Componente: Demos.tsx
 * ==============================================================================
 * Descripción:
 *  Muestrario interactivo de demostraciones en vivo (Live Demos) en Tema Negro-Grisáceo.
 * 
 * Accesibilidad & Cumplimiento WCAG 2.1 AA:
 *  1. Ratio de Contraste > 5.5:1: Textos en `text-gray-200` y `text-emerald-300` sobre `#161a22`.
 *  2. Sin Opacidad Bloqueante: Eliminada la regla `opacity-70` para garantizar lectura clara
 *     en tarjetas de demostración privadas/bloqueadas.
 * ==============================================================================
 */

import Image from 'next/image';
import { ArrowUpRight, Lock } from 'lucide-react';

interface DemoCardProps {
  /** Identificador técnico del sector (ej. RETAIL_PROTOCOL) */
  sector: string;
  /** Título visible de la demostración comercial */
  title: string;
  /** Descripción del caso de uso y valor para el negocio */
  description: string;
  /** Ruta pública de la imagen de vista previa en /public */
  image: string;
  /** URL externa hacia la aplicación de demostración real */
  link?: string;
  /** Si es true, renderiza la tarjeta como bloqueada (privada) */
  isLocked?: boolean;
}

/**
 * Componente auxiliar para renderizar cada tarjeta individual de demostración con imagen
 * panorámica superior y contraste WCAG 2.1 AA
 */
function DemoCard({ sector, title, description, image, link, isLocked }: DemoCardProps) {
  if (isLocked) {
    return (
      <div className="rounded-2xl bg-[#161a22] border border-emerald-500/30 overflow-hidden flex flex-col shadow-lg">
        {/* Imagen de vista previa con atenuación sutil para demos bajo demanda */}
        <div className="relative aspect-video w-full overflow-hidden bg-[#0b0d10]">
          <Image
            src={image}
            alt={`Vista previa de ${title}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover brightness-75 saturate-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#161a22] via-[#161a22]/40 to-transparent" />
          <div className="absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0b0d10]/85 backdrop-blur-md text-emerald-300 text-xs font-bold border border-emerald-500/40">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>ACCESO BAJO DEMANDA</span>
          </div>
        </div>

        {/* Contenido informativo de la tarjeta */}
        <div className="p-6 pt-3 flex-1 flex flex-col justify-between space-y-4">
          <div>
            <span className="text-xs font-mono tracking-widest text-emerald-300 uppercase block mb-1.5 font-bold">
              {sector}
            </span>
            <h3 className="text-xl font-bold text-white">{title}</h3>
            <p className="text-gray-200 text-sm mt-2 leading-relaxed font-normal">{description}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-2xl glass-card-dark hover:border-emerald-500/60 hover:-translate-y-1 transition-all duration-300 group overflow-hidden flex flex-col no-underline shadow-lg hover:shadow-emerald-500/10"
    >
      {/* Imagen de vista previa interactiva con efecto zoom */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#0b0d10]">
        <Image
          src={image}
          alt={`Vista previa de la demo ${title}`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#161a22] via-[#161a22]/30 to-transparent" />
        <div className="absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0b0d10]/85 backdrop-blur-md text-emerald-300 text-xs font-bold border border-emerald-500/40">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>LIVE DEMO</span>
        </div>
      </div>

      {/* Contenido comercial y enlace directo */}
      <div className="p-6 pt-3 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <span className="text-xs font-mono tracking-widest text-emerald-300 uppercase block mb-1.5 font-bold">
            {sector}
          </span>
          <h3 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors flex items-center justify-between gap-2">
            <span>{title}</span>
            <ArrowUpRight className="w-5 h-5 shrink-0 text-emerald-400 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
          </h3>
          <p className="text-gray-200 text-sm mt-2 leading-relaxed font-normal">{description}</p>
        </div>

        <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs font-semibold text-emerald-300 group-hover:text-emerald-200">
          <span>Explorar demo en vivo</span>
          <span className="font-mono text-emerald-400">↗</span>
        </div>
      </div>
    </a>
  );
}

export default function Demos() {
  return (
    <section id="showcase" className="py-24 bg-[#0b0d10] relative">
      <div className="max-w-7xl mx-auto px-6">
        {/* Encabezado de Demos en Vivo */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <span className="text-emerald-400 font-bold tracking-widest text-xs uppercase px-3.5 py-1.5 rounded-full bg-[#161a22] border border-emerald-500/30">
            Demos en Vivo
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white">
            Pruébalo tú mismo. <span className="text-emerald-400">Sin registros.</span>
          </h2>
          <p className="text-gray-200 text-lg">
            Haz clic en cualquier demo funcional para interactuar en tiempo real con nuestras soluciones.
          </p>
        </div>

        {/* Grid de 6 soluciones por industria en alto contraste WCAG AA */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <DemoCard
            sector="RETAIL_PROTOCOL"
            title="Venta Directa (Frutería Nexus)"
            description="Catálogo inteligente + Agente de ventas 24/7 en WhatsApp. Convierte cada chat en un pedido pagado."
            image="/assets/images/demos/retail.webp"
            link="https://fruterianexus.agencialquimia.com/"
          />
          <DemoCard
            sector="GASTRO_OPS"
            title="Hostelería & Restaurantes"
            description="Reservas autónomas y gestión de comandas. Acceso disponible tras la primera llamada de diagnóstico."
            image="/assets/images/demos/restaurant.webp"
            isLocked
          />
          <DemoCard
            sector="HEALTH_CORE"
            title="Wellness & Salud (Centro Melros)"
            description="Agenda de citas inteligente con recordatorios. Reduce el ausentismo un 40% sin mover un dedo."
            image="/assets/images/demos/wellness.png"
            link="https://centromelros.agencialquimia.com/"
          />
          <DemoCard
            sector="REAL_ESTATE_INTEL"
            title="Inmobiliaria"
            description="Cualificación de leads en tiempo real. Acceso restringido hasta completar la sesión estratégica."
            image="/assets/images/demos/realestate.webp"
            isLocked
          />
          <DemoCard
            sector="ED_TECH_AI"
            title="Formación & Campus (LMS)"
            description="Campus con Tutor IA 24/7. Tus alumnos aprenden más rápido con un cerebro que conoce todo tu curso."
            image="/assets/images/demos/formacion.png"
            link="https://lms.agencialquimia.com/"
          />
          <DemoCard
            sector="ECOMMERCE_AI"
            title="E-Commerce Pedagógico (KineKids)"
            description="Tienda de psicomotricidad y juego libre con Asesora Pedagógica IA. Recomienda módulos por etapa y guía la compra."
            image="/assets/images/demos/kinekids.jpg"
            link="https://kinekids-xi.vercel.app/"
          />
        </div>
      </div>
    </section>
  );
}
