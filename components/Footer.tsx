/**
 * ==============================================================================
 * Componente: Footer.tsx
 * ==============================================================================
 * Descripción:
 *  Pie de página principal (Main Footer) en Tema Negro-Grisáceo (#07080a).
 * 
 * Accesibilidad & Cumplimiento WCAG 2.1 AA:
 *  1. Ratio de Contraste > 6.0:1: Textos secundarios en `text-gray-200` y `text-gray-300` sobre `#07080a`.
 *  2. Enlaces con resaltado accesible y foco visible para lectores de pantalla.
 * ==============================================================================
 */

import Link from 'next/link';
import { Linkedin, Mail } from 'lucide-react';
import { SERVICES_CATALOG } from '@/lib/content/servicios';
import { VERTICALS_CATALOG } from '@/lib/content/sectores';

export default function Footer() {
  return (
    <footer className="py-16 bg-[#07080a] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6 text-center space-y-8">
        {/* Identidad y Lema corporativo */}
        <div className="space-y-3">
          <h3 className="text-3xl font-bold tracking-tight">
            Agenci<span className="text-emerald-400">Alquimia</span>
          </h3>
          <p className="text-gray-200 text-sm max-w-lg mx-auto font-medium">
            Automatización e IA para pymes en Santiago de Compostela y Galicia (presencial) y en remoto para toda España.
          </p>
        </div>

        {/* Canales de contacto profesional */}
        <div className="flex flex-wrap justify-center items-center gap-6 text-sm font-semibold">
          <a
            href="https://www.linkedin.com/in/matias-idiart-viera"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-emerald-400 hover:text-emerald-300 transition-colors no-underline underline-offset-4 hover:underline"
          >
            <Linkedin className="w-4 h-4" />
            <span>LinkedIn</span>
          </a>
          <a
            href="mailto:hola@agencialquimia.com"
            className="inline-flex items-center gap-2 text-emerald-400 hover:text-emerald-300 transition-colors no-underline underline-offset-4 hover:underline"
          >
            <Mail className="w-4 h-4" />
            <span>hola@agencialquimia.com</span>
          </a>
        </div>

        {/* Enlaces directos a Servicios para usuarios y rastreadores */}
        <nav aria-label="Servicios de AgenciAlquimia" className="flex flex-wrap justify-center items-center gap-x-5 gap-y-2 text-sm font-medium text-gray-300">
          <Link href="/servicios" className="text-emerald-400 hover:text-emerald-300 no-underline hover:underline font-semibold">
            Todos los Servicios
          </Link>
          {SERVICES_CATALOG.map((service) => (
            <Link
              key={service.slug}
              href={`/servicios/${service.slug}`}
              className="hover:text-emerald-400 transition-colors no-underline hover:underline"
            >
              {service.shortTitle}
            </Link>
          ))}
        </nav>

        {/* Enlaces directos a Sectores Verticales y Autoridad */}
        <nav aria-label="Soluciones por sector y recursos de AgenciAlquimia" className="flex flex-wrap justify-center items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-medium text-gray-300">
          <span className="text-emerald-400 font-semibold">Sectores:</span>
          {VERTICALS_CATALOG.map((vertical) => (
            <Link
              key={vertical.slug}
              href={`/servicios/${vertical.slug}`}
              className="hover:text-emerald-400 transition-colors no-underline hover:underline"
            >
              {vertical.shortName}
            </Link>
          ))}
          <span className="text-gray-500">·</span>
          <Link href="/casos-de-exito" className="text-emerald-400 hover:text-emerald-300 no-underline hover:underline font-semibold">
            Casos de Éxito
          </Link>
          <Link href="/blog" className="text-emerald-400 hover:text-emerald-300 no-underline hover:underline font-semibold">
            Blog Técnico
          </Link>
        </nav>

        {/* Enlaces de cumplimiento normativo y legal con alto contraste */}
        <div className="flex justify-center items-center gap-4 text-xs font-medium text-gray-300">
          <Link href="/#sobre-mi" className="hover:text-emerald-400 transition-colors no-underline hover:underline">
            Sobre Matías Idiart
          </Link>
          <span className="text-gray-400">·</span>
          <a href="/aviso-legal" className="hover:text-emerald-400 transition-colors no-underline hover:underline">
            Aviso Legal
          </a>
          <span className="text-gray-400">·</span>
          <a href="/politica-de-privacidad" className="hover:text-emerald-400 transition-colors no-underline hover:underline">
            Política de Privacidad
          </a>
          <span className="text-gray-400">·</span>
          <Link href="/admin" className="hover:text-emerald-400 transition-colors no-underline hover:underline">
            Panel Admin
          </Link>
        </div>

        {/* Derechos de autor */}
        <div className="pt-6 border-t border-white/10 text-xs font-normal text-gray-300">
          <p>&copy; 2026 AgenciAlquimia. Todos los derechos reservados. | Santiago de Compostela, Galicia</p>
        </div>
      </div>
    </footer>
  );
}
