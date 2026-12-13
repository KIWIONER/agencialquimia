/**
 * ==============================================================================
 * Componente: AboutFounder.tsx
 * ==============================================================================
 * Descripción:
 *  Sección de presentación del fundador (Matías Idiart Viera — AI Engineer,
 *  LLMs, AI Agents & Full-Stack Developer) para aportar cercanía, credibilidad
 *  técnica y autoridad (E-E-A-T).
 * ==============================================================================
 */

import Link from 'next/link';
import Image from 'next/image';
import {
  Code2,
  ExternalLink,
  Linkedin,
  Github,
  MapPin,
  Terminal,
  ArrowRight,
  Award,
  Globe2,
} from 'lucide-react';

const BUILT_PLATFORMS = [
  {
    name: 'AgenciAlquimia',
    role: 'Centralita IA & Reservas 24/7',
    detail: 'Atención automática de clientes y agendamiento sin intervención humana en web y WhatsApp. Arquitectura en Next.js, Qdrant Cloud, Google Calendar y webhooks firmados en producción.',
    url: 'https://agencialquimia.com',
  },
  {
    name: 'Nexova Solutions',
    role: 'Operaciones Internas & Soporte L1',
    detail: 'Automatización de soporte técnico y flujos internos con aprobación humana en decisiones críticas. Arquitectura desacoplada (Next.js, FastAPI, Redis, Celery) con LangGraph, RAG en Qdrant y OAuth 2.1.',
    url: 'https://agencialquimia.com',
  },
  {
    name: 'Alquimia LMS',
    role: 'Tutorización IA & RAG Verificable',
    detail: 'Plataforma educativa con respuestas estrictamente basadas en temarios reales y trazabilidad completa. Pipeline híbrido en Qdrant con Langfuse, 38 evals automatizadas (1.00 Context Recall) y AWS (S3, SQS, Lambda).',
    url: 'https://lms.agencialquimia.com/',
  },
  {
    name: 'kinekids.store',
    role: 'E-Commerce Headless & Margen Dinámico',
    detail: 'Tienda online autónoma con sincronización de catálogo y ajuste automático de precios y márgenes. Storefront Next.js en Vercel, motor Python/FastAPI, webhooks idempotentes de Stripe y Supabase.',
    url: 'https://kinekids.store/',
  },
  {
    name: 'Frutería Nexus',
    role: 'Asistente Comercial & Venta Directa 24/7',
    detail: 'Consulta de stock, armado de cesta y cobro seguro en tiempo real desde WhatsApp y web. LangGraph + FastAPI + Qdrant + Stripe idempotente con verificación de precios en servidor.',
    url: 'https://fruterianexus.vercel.app/',
  },
];

const PRODUCTION_STACK = [
  { name: 'Qdrant', icon: '/assets/images/icons/qdrant.svg' },
  { name: 'LangGraph', icon: '/assets/images/icons/langgraph.svg' },
  { name: 'Langfuse', icon: '/assets/images/icons/langfuse.svg' },
  { name: 'Next.js', icon: '/assets/images/icons/nextjs.svg' },
  { name: 'FastAPI', icon: '/assets/images/icons/fastapi.svg' },
  { name: 'WhatsApp', icon: '/assets/images/icons/whatsapp.svg' },
  { name: 'Stripe', icon: '/assets/images/icons/stripe.svg' },
  { name: 'Supabase', icon: '/assets/images/icons/supabase.svg' },
  { name: 'PostgreSQL', icon: '/assets/images/icons/postgresql.svg' },
  { name: 'MongoDB', icon: '/assets/images/icons/mongodb.svg' },
  { name: 'Redis', icon: '/assets/images/icons/redis.svg' },
  { name: 'Docker', icon: '/assets/images/icons/docker.svg' },
  { name: 'Terraform', icon: '/assets/images/icons/terraform.svg' },
  { name: 'Playwright', icon: '/assets/images/icons/playwright.svg' },
  { name: 'AWS', icon: '/assets/images/icons/aws.svg' },
  { name: 'Databricks', icon: '/assets/images/icons/databricks.svg' },
  { name: 'Google Cloud', icon: '/assets/images/icons/googlecloud.svg' },
  { name: 'Cloudflare', icon: '/assets/images/icons/cloudflare.svg' },
];

export default function AboutFounder() {
  return (
    <section id="sobre-mi" className="pt-14 pb-24 bg-[#0e1218] border-t border-white/10 relative">
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-6">
          <span className="inline-flex items-center gap-2 text-emerald-400 font-bold tracking-widest text-xs uppercase px-3.5 py-1.5 rounded-full bg-[#161a22] border border-emerald-500/30">
            <Terminal className="w-3.5 h-3.5" />
            <span>Quién está detrás</span>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
          {/* Columna izquierda: Identidad, perfil y trayectoria */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="relative w-40 h-40 sm:w-48 sm:h-48 rounded-2xl overflow-hidden border border-emerald-500/30 shadow-lg shadow-emerald-500/10 shrink-0 bg-[#161a22]">
                <Image
                  src="/assets/images/matias-idiart.jpg"
                  alt="Matías Idiart Viera — Fundador de AgenciAlquimia e Ingeniero de IA"
                  fill
                  sizes="(max-width: 640px) 160px, 192px"
                  className="object-cover object-top scale-125 origin-[50%_20%]"
                  priority={false}
                />
              </div>

              <div className="space-y-2.5">
                <h2 className="text-4xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
                  Matías <span className="text-emerald-400">Idiart Viera</span>
                </h2>
                <p className="text-lg sm:text-xl font-semibold text-emerald-300">
                  AI Engineer (LLMs &amp; AI Agents) · Full-Stack Developer
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm sm:text-base text-gray-300">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Santiago de Compostela y Galicia (presencial) · Remoto España</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Globe2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Español · Gallego · Inglés (B2)</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4 text-base text-gray-200 leading-relaxed">
              <p>
                Me dedico a diseñar la arquitectura completa detrás de cada proyecto de AgenciAlquimia: uno la ingeniería <strong>Full-Stack</strong> (webs, e-commerce, paneles a medida y bases de datos) con <strong>Agentes de IA y sistemas RAG</strong> entrenados exclusivamente con la información real de tu empresa.
              </p>
              <p>
                No adapto plantillas genéricas: construyo sistemas a medida capaces de atender clientes 24/7 por WhatsApp y web, procesar documentos, sincronizar inventarios o ejecutar flujos autónomos con total control, trazabilidad y seguridad en producción.
              </p>
            </div>

            {/* Formación y competencias por categoría */}
            <div className="p-5 rounded-2xl bg-[#12161f] border border-white/10 space-y-3 text-sm text-gray-200">
              <p className="font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" />
                <span>Formación &amp; Certificaciones</span>
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                <div className="p-3 rounded-xl bg-[#161a22] border border-white/5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Image
                      src="/assets/images/badges/4geeks-ai-engineer.svg"
                      alt="Escudo 4Geeks Academy AI Engineer"
                      width={44}
                      height={48}
                      className="w-11 h-12 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-emerald-400">
                        AI Engineer &amp; Full-Stack Developer
                      </p>
                      <p className="text-gray-200 text-xs sm:text-sm">
                        Ingeniería de IA &amp; ML · 4Geeks Academy
                      </p>
                    </div>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#161a22] border border-white/5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Image
                      src="/assets/images/badges/coderhouse-top10.svg"
                      alt="Escudo Coderhouse Desarrollo Web Top 10"
                      width={44}
                      height={48}
                      className="w-11 h-12 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-emerald-400">
                        Desarrollo Web (Top 10)
                      </p>
                      <p className="text-gray-200 text-xs sm:text-sm">
                        Desarrollo Web &amp; JavaScript · Coderhouse
                      </p>
                    </div>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#161a22] border border-white/5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Image
                      src="/assets/images/badges/databricks-ai-agent-fundamentals.png"
                      alt="Escudo Databricks Accredited AI Agent Fundamentals"
                      width={44}
                      height={48}
                      className="w-11 h-12 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-emerald-400">
                        AI Agent Fundamentals
                      </p>
                      <p className="text-gray-200 text-xs sm:text-sm">
                        Databricks Academy Accredited
                      </p>
                    </div>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#161a22] border border-white/5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Image
                      src="/assets/images/badges/ilerna-marketing.svg"
                      alt="Escudo ILERNA CFGS Marketing y Publicidad"
                      width={44}
                      height={48}
                      className="w-11 h-12 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-emerald-400">
                        Marketing y Publicidad
                      </p>
                      <p className="text-gray-200 text-xs sm:text-sm">
                        CFGS Marketing y Publicidad · ILERNA
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="https://www.linkedin.com/in/matias-idiart-viera"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-3 rounded-xl bg-[#161a22] hover:bg-[#1f2530] border border-emerald-500/30 text-emerald-300 font-bold text-sm inline-flex items-center gap-2 transition-colors no-underline"
              >
                <Linkedin className="w-4 h-4" />
                <span>LinkedIn</span>
              </a>
              <a
                href="https://github.com/KIWIONER"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-3 rounded-xl bg-[#161a22] hover:bg-[#1f2530] border border-white/15 text-gray-200 hover:text-white font-bold text-sm inline-flex items-center gap-2 transition-colors no-underline"
              >
                <Github className="w-4 h-4" />
                <span>GitHub</span>
              </a>
              <Link
                href="/#contact"
                className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-sm inline-flex items-center gap-2 transition-colors no-underline"
              >
                <span>Hablar conmigo (30 min gratis)</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Columna derecha: Plataformas en producción */}
          <div className="lg:col-span-5 p-7 sm:p-8 rounded-3xl glass-card-dark space-y-6">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Code2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Sistemas &amp; Webs en Producción</h3>
                <p className="text-sm text-gray-300">Arquitecturas reales diseñadas y desplegadas de principio a fin</p>
              </div>
            </div>

            <div className="space-y-3">
              {BUILT_PLATFORMS.map((item) => (
                <a
                  key={item.name}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-4 rounded-2xl bg-[#12161f] hover:bg-[#181e2a] border border-white/10 hover:border-emerald-500/40 transition-all group no-underline"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-base font-bold text-white group-hover:text-emerald-400 transition-colors">
                      {item.name}
                    </span>
                    <span className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1">
                      <span>{item.role}</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-75 group-hover:opacity-100" />
                    </span>
                  </div>
                  <p className="text-sm text-gray-300 mt-1 leading-relaxed">{item.detail}</p>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Arquitectura e Infraestructura en Producción */}
        <div className="mt-14 pt-10 border-t border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Arquitectura e Infraestructura en Producción
            </p>
            <p className="text-xs text-gray-400">
              Herramientas reales desplegadas en AgenciAlquimia y plataformas en vivo
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {PRODUCTION_STACK.map((tech) => (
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
    </section>
  );
}
