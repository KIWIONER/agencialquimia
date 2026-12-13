'use client';

/**
 * ==============================================================================
 * Componente: Navbar.tsx
 * ==============================================================================
 * Descripción:
 *  Barra de navegación principal fija en Dark Theme para AgenciAlquimia.
 * 
 * Novedades & Funcionalidades:
 *  1. Estética Dark Theme Glassmorphism: Fondo oscuro translúcido (`#02140f`) con desenfoque.
 *  2. Botón de Acceso al Panel Administrativo (`/admin`): Acceso directo al Dashboard de control.
 *  3. Botón Disparador de Chat IA: Abre la ventana modal interactiva del bot conversacional.
 *  4. Menú Móvil Desplegable Accesible: Conmutador hamburguesa con soporte ARIA.
 * ==============================================================================
 */

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MessageCircle, Menu, X } from 'lucide-react';

interface NavbarProps {
  /** Función invocada al pulsar el botón "Chat IA" para desplegar el widget */
  onOpenChat?: () => void;
}

export default function Navbar({ onOpenChat }: NavbarProps) {
  // Estado local para el menú móvil desplegable
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => setIsMenuOpen((prev) => !prev);
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <nav
      className="fixed top-0 left-0 w-full z-50 glass-nav transition-all duration-300 px-4 sm:px-6 py-3.5 sm:py-4"
      aria-label="Navegación principal"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo corporativo de AgenciAlquimia en modo oscuro */}
        <Link
          href="/"
          className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2 sm:gap-2.5 no-underline"
        >
          <Image
            src="/assets/images/logo-opt.png"
            alt="Logo AgenciAlquimia"
            width={34}
            height={34}
            className="rounded-lg border border-emerald-500/30 shadow-sm shadow-emerald-500/20"
            priority
          />
          <span>
            Agenci<span className="text-emerald-400">Alquimia</span>
          </span>
        </Link>

        {/* Enlaces de navegación Desktop en Dark Theme */}
        <div className="hidden md:flex items-center gap-8 text-emerald-100/90 font-medium">
          <Link
            href="/servicios"
            className="hover:text-emerald-400 transition-colors no-underline text-sm"
          >
            Servicios
          </Link>
          <Link
            href="/#showcase"
            className="hover:text-emerald-400 transition-colors no-underline text-sm"
          >
            Demos
          </Link>
          <Link
            href="/#sobre-mi"
            className="hover:text-emerald-400 transition-colors no-underline text-sm"
          >
            Sobre mí
          </Link>
          <Link
            href="/#pricing"
            className="hover:text-emerald-400 transition-colors no-underline text-sm"
          >
            Precios
          </Link>
          <Link
            href="/#contact"
            className="hover:text-emerald-400 transition-colors no-underline text-sm"
          >
            Contacto
          </Link>

          {/* Botón CTA para abrir el Chat de IA */}
          <button
            type="button"
            onClick={onOpenChat}
            className="px-4 py-2 rounded-full bg-[#161a22] hover:bg-[#1e2430] text-emerald-300 border border-emerald-500/40 font-semibold transition-all duration-200 flex items-center gap-2 cursor-pointer text-xs"
            aria-label="Abrir chat de IA"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <MessageCircle className="w-4 h-4 text-emerald-400" />
            <span>Chat IA 24/7</span>
          </button>
        </div>

        {/* Botón Hamburguesa Móvil */}
        <button
          type="button"
          onClick={toggleMenu}
          className="md:hidden p-2 rounded-lg text-emerald-300 hover:bg-emerald-900/50 transition-colors focus:outline-none"
          aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-nav-menu"
        >
          {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Menú desplegable Móvil en Dark Mode */}
      {isMenuOpen && (
        <div
          id="mobile-nav-menu"
          className="md:hidden mt-4 pt-4 pb-6 px-4 bg-[#041f18] border border-emerald-500/30 rounded-2xl text-white flex flex-col gap-4 shadow-2xl animate-in fade-in slide-in-from-top-4"
        >
          <Link
            href="/servicios"
            onClick={closeMenu}
            className="text-lg py-2 hover:text-emerald-400 border-b border-emerald-900/50 no-underline"
          >
            Servicios
          </Link>
          <Link
            href="/#showcase"
            onClick={closeMenu}
            className="text-lg py-2 hover:text-emerald-400 border-b border-emerald-900/50 no-underline"
          >
            Demos
          </Link>
          <Link
            href="/#sobre-mi"
            onClick={closeMenu}
            className="text-lg py-2 hover:text-emerald-400 border-b border-emerald-900/50 no-underline"
          >
            Sobre mí
          </Link>
          <Link
            href="/#pricing"
            onClick={closeMenu}
            className="text-lg py-2 hover:text-emerald-400 border-b border-emerald-900/50 no-underline"
          >
            Precios
          </Link>
          <Link
            href="/#contact"
            onClick={closeMenu}
            className="text-lg py-2 hover:text-emerald-400 border-b border-emerald-900/50 no-underline"
          >
            Contacto
          </Link>

          {/* Botón Chat IA en Móvil */}
          <button
            type="button"
            onClick={() => {
              closeMenu();
              onOpenChat?.();
            }}
            className="mt-2 w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Abrir Chat IA</span>
          </button>
        </div>
      )}
    </nav>
  );
}
