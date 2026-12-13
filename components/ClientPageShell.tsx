'use client';

/**
 * ==============================================================================
 * Componente: ClientPageShell.tsx
 * ==============================================================================
 * Descripción:
 *  Envoltorio cliente reutilizable (Navbar + Footer + ChatWidget) para páginas
 *  renderizadas como Server Components (ej. /servicios y /servicios/[slug]),
 *  manteniendo la interactividad del chatbot sin convertir toda la página en 'use client'.
 * ==============================================================================
 */

import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ChatWidget from '@/components/ChatWidget';

export default function ClientPageShell({ children }: { children: React.ReactNode }) {
  const handleOpenChat = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('open-ai-chat'));
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0d10] text-gray-100 flex flex-col font-sans overflow-x-clip">
      <Navbar onOpenChat={handleOpenChat} />
      <main className="flex-1 pt-24">{children}</main>
      <Footer />
      <ChatWidget />
    </div>
  );
}
