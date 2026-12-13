/**
 * ==============================================================================
 * Componente: Hero.tsx
 * ==============================================================================
 * Descripción:
 *  Sección Hero principal en Fondo Negro-Grisáceo (#0b0d10) para AgenciAlquimia.
 *  Incluye propuesta de valor, vista previa de flujo WhatsApp IA, tira de stack
 *  tecnológico (Qdrant, LangGraph, Docker, Supabase, Google Cloud, Cloudflare)
 *  y métricas de negocio verificables.
 * ==============================================================================
 */

import Image from 'next/image';
import { ArrowRight, PlayCircle, CheckCheck, CalendarCheck, Bot } from 'lucide-react';

const ECOSYSTEM_STACK = [
  { name: 'Qdrant', icon: '/assets/images/icons/qdrant.svg' },
  { name: 'LangGraph', icon: '/assets/images/icons/langgraph.svg' },
  { name: 'AWS', icon: '/assets/images/icons/aws.svg' },
  { name: 'Databricks', icon: '/assets/images/icons/databricks.svg' },
  { name: 'Docker', icon: '/assets/images/icons/docker.svg' },
  { name: 'Next.js', icon: '/assets/images/icons/nextjs.svg' },
  { name: 'FastAPI', icon: '/assets/images/icons/fastapi.svg' },
  { name: 'Supabase', icon: '/assets/images/icons/supabase.svg' },
  { name: 'MongoDB', icon: '/assets/images/icons/mongodb.svg' },
  { name: 'Redis', icon: '/assets/images/icons/redis.svg' },
  { name: 'Google Cloud', icon: '/assets/images/icons/googlecloud.svg' },
  { name: 'Cloudflare', icon: '/assets/images/icons/cloudflare.svg' },
];

export default function Hero() {
  return (
    <header
      id="hero"
      className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden px-4 sm:px-6 pt-28 pb-16 bg-[#0b0d10]"
    >
      {/* Resplandor ambiental de fondo (Glow) */}
      <div className="absolute inset-0 z-0 hero-glow pointer-events-none" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-6xl opacity-25 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/15 blur-[140px] rounded-full" />
        <div className="absolute bottom-[10%] right-[-5%] w-[40%] h-[40%] bg-emerald-700/20 blur-[120px] rounded-full" />
      </div>

      {/* Contenedor principal en 2 columnas (Desktop) */}
      <div className="relative z-10 max-w-7xl w-full mx-auto space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Columna izquierda: Propuesta de valor, CTAs y Stack */}
          <div className="lg:col-span-7 text-center lg:text-left flex flex-col items-center lg:items-start gap-7">
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-[#161a22] border border-emerald-500/30 backdrop-blur-md shadow-lg">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
              </span>
              <span className="text-xs font-bold tracking-widest text-emerald-400 uppercase">
                Agencia Live 24/7 · Santiago &amp; España
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-[1.08]">
              Tu negocio responde, agenda y vende.{' '}
              <span className="text-emerald-400 underline decoration-emerald-400/40 underline-offset-8">
                Solo.
              </span>{' '}
              24 horas al día.
            </h1>

            <p className="text-lg sm:text-xl text-gray-200 max-w-2xl leading-relaxed">
              Instalamos agentes de IA en tu WhatsApp, web y procesos internos para que dejes de ser el cuello de botella de tu negocio. Sin código. Sin complicaciones. Funcionando en días.
            </p>

            {/* Botones CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 w-full sm:w-auto">
              <a
                href="#contact"
                className="group relative w-full sm:w-auto px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold rounded-xl shadow-xl shadow-emerald-500/20 transition-all duration-300 flex items-center justify-center gap-3 no-underline"
              >
                <span>Quiero mi diagnóstico gratuito</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </a>
              <a
                href="#showcase"
                className="w-full sm:w-auto px-8 py-4 bg-[#161a22] hover:bg-[#1f2430] text-white font-bold rounded-xl border border-white/10 transition-all duration-300 shadow-sm flex items-center justify-center gap-2 no-underline"
              >
                <PlayCircle className="w-5 h-5 text-emerald-400" />
                <span>Ver demos reales</span>
              </a>
            </div>

            {/* Strip de Ecosistema Tecnológico Real */}
            <div className="pt-2 space-y-2.5 w-full">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                Arquitectura e Infraestructura en Producción
              </p>
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
                {ECOSYSTEM_STACK.map((tech) => (
                  <div
                    key={tech.name}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#141821] border border-white/10 text-xs font-semibold text-gray-200"
                  >
                    <Image src={tech.icon} alt={tech.name} width={16} height={16} className="w-4 h-4" />
                    <span>{tech.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Columna derecha: Vista previa visual de Agente WhatsApp IA */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-[#12161f] border border-emerald-500/30 shadow-2xl shadow-emerald-500/10 overflow-hidden">
              {/* Cabecera estilo WhatsApp Business IA */}
              <div className="px-5 py-4 bg-[#161b26] border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Centralita WhatsApp IA</p>
                    <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>En línea · Respuesta automática</span>
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  23:14 h
                </span>
              </div>

              {/* Conversación simulada real */}
              <div className="p-5 space-y-3.5 text-sm bg-[#0d1117]">
                <div className="flex justify-start">
                  <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-tl-sm bg-[#1a202c] text-gray-100 border border-white/5">
                    Hola, ¿tenéis hueco mañana por la tarde para valoración?
                  </div>
                </div>

                <div className="flex justify-end">
                  <div className="max-w-[88%] px-4 py-2.5 rounded-2xl rounded-tr-sm bg-emerald-950/90 border border-emerald-500/30 text-gray-100 space-y-1.5">
                    <p>
                      ¡Hola! Sí, mañana tenemos disponibilidad en Google Calendar a las{' '}
                      <strong className="text-emerald-300">16:30</strong> o{' '}
                      <strong className="text-emerald-300">18:00</strong>. ¿Cuál prefieres?
                    </p>
                    <span className="flex items-center justify-end gap-1 text-[11px] text-emerald-400">
                      <span>23:14</span>
                      <CheckCheck className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>

                <div className="flex justify-start">
                  <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-tl-sm bg-[#1a202c] text-gray-100 border border-white/5">
                    A las 16:30 perfecto, soy Laura Gómez.
                  </div>
                </div>

                <div className="flex justify-end">
                  <div className="max-w-[88%] px-4 py-2.5 rounded-2xl rounded-tr-sm bg-emerald-950/90 border border-emerald-500/30 text-gray-100 space-y-2">
                    <p className="flex items-center gap-2 font-semibold text-emerald-300">
                      <CalendarCheck className="w-4 h-4 shrink-0" />
                      <span>Cita confirmada · Mañana 16:30 h</span>
                    </p>
                    <p className="text-xs text-gray-200">
                      Te enviaremos un recordatorio automático 2 horas antes. ¡Te esperamos, Laura!
                    </p>
                  </div>
                </div>
              </div>

              {/* Pie técnico de estado */}
              <div className="px-5 py-3 bg-[#141821] border-t border-white/10 flex items-center justify-between text-xs text-gray-300">
                <span>Sincronizado con Google Calendar + CRM</span>
                <span className="text-emerald-400 font-semibold">Sin intervención humana</span>
              </div>
            </div>
          </div>
        </div>

        {/* Grid HUD de Métricas de Negocio Verificables */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 pt-8 border-t border-white/10 w-full">
          <div className="flex flex-col items-center gap-1 p-3 sm:p-4 rounded-2xl glass-card-dark">
            <span className="text-emerald-400 text-2xl sm:text-3xl font-extrabold">24/7</span>
            <span className="text-gray-300 text-xs uppercase tracking-wider font-bold text-center">
              Atención WhatsApp &amp; Web
            </span>
          </div>
          <div className="flex flex-col items-center gap-1 p-3 sm:p-4 rounded-2xl glass-card-dark">
            <span className="text-emerald-400 text-2xl sm:text-3xl font-extrabold">4 Demos</span>
            <span className="text-gray-300 text-xs uppercase tracking-wider font-bold text-center">
              En Vivo Sin Registro
            </span>
          </div>
          <div className="flex flex-col items-center gap-1 p-3 sm:p-4 rounded-2xl glass-card-dark">
            <span className="text-emerald-400 text-2xl sm:text-3xl font-extrabold">-40%</span>
            <span className="text-gray-300 text-xs uppercase tracking-wider font-bold text-center">
              Ausentismo en Citas
            </span>
          </div>
          <div className="flex flex-col items-center gap-1 p-3 sm:p-4 rounded-2xl glass-card-dark">
            <span className="text-emerald-400 text-2xl sm:text-3xl font-extrabold">30 min</span>
            <span className="text-gray-300 text-xs uppercase tracking-wider font-bold text-center">
              Diagnóstico Gratuito
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
