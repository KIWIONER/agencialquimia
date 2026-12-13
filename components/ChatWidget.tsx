'use client';

/**
 * ==============================================================================
 * Componente: ChatWidget.tsx
 * ==============================================================================
 * Descripción:
 *  Widget flotante conversacional de Inteligencia Artificial para la web de AgenciAlquimia.
 * 
 * Funcionalidades Clave:
 *  1. Comunicación Segura: Envía los mensajes del usuario al backend proxy `/api/chat` en lugar de llamar directamente a n8n.
 *  2. Accesibilidad Completa WAI-ARIA:
 *     - Contenedor de historial configurado como región viva (`aria-live="polite"`).
 *     - Atajo de teclado `Escape` para cerrar la ventana modal.
 *     - Restauración de foco táctil/visual en el botón disparador tras el cierre.
 *  3. Efecto Máquina de Escribir (Typewriter): Revela las respuestas de la IA progresivamente.
 *  4. Resiliencia CRO & Fallbacks de Conversión: Muestra un botón directo a WhatsApp si la conexión neuronal falla.
 * ==============================================================================
 */

import { useState, useEffect, useRef, FormEvent } from 'react';
import { Bot, X, Send, MessageCircle, AlertTriangle, RefreshCw, Lock, Minus, CheckCheck } from 'lucide-react';
import { ChatMessage, ChatResponseData } from '@/types/chat';

function createMsgId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: 'init-1',
    sender: 'bot',
    text: '¡Hola! Soy el agente comercial de AgenciAlquimia 🚀 ¿En qué puedo ayudarte a automatizar en tu negocio hoy?',
    timestamp: getCurrentTimeLabel(),
    quickReplies: [
      { label: '⚙️ Servicios', value: '¿Qué servicios ofrecéis?' },
      { label: '💶 Precios', value: '¿Cuánto cuesta una automatización?' },
      { label: '🚀 Demos', value: '¿Qué demos tenéis?' },
      { label: '📅 Reservar cita', value: 'Quiero reservar una consultoría' },
    ],
  };
}

export default function ChatWidget() {
  // Estado dinámico del chat controlado desde /admin (por defecto bloqueado hasta confirmar API)
  const [chatEnabled, setChatEnabled] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState(
    'Agente IA en mantenimiento (Próximamente)'
  );
  // Estado de visibilidad de la ventana del chat
  const [isOpen, setIsOpen] = useState(false);
  // Historial de mensajes en sesión
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage()]);

  // Estado del campo de entrada de texto
  const [inputValue, setInputValue] = useState('');
  // Indicador de estado de escritura/procesamiento del bot
  const [isTyping, setIsTyping] = useState(false);
  // Identificador de sesión gestionado por cookie HttpOnly firmada en servidor
  // URL de fallback enviada por la API en caso de error
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  // Ajuste dinámico estilo WhatsApp para teclado virtual en móvil (iOS/Android)
  const [mobileViewportStyle, setMobileViewportStyle] = useState<{
    height?: string;
    top?: string;
  }>({});

  // Referencias DOM para autoscroll y restauración de foco accesible
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerBtnRef = useRef<HTMLButtonElement>(null);

  // Autoscroll hacia el último mensaje generado
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      inputRef.current?.focus();
    }
  }, [messages, isOpen]);

  // Adaptación al teclado virtual en móviles (<640px) usando visualViewport
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    const isMobile = window.innerWidth < 640;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    if (isMobile) {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'none';
    }

    const syncViewport = () => {
      if (window.innerWidth >= 640) {
        setMobileViewportStyle({});
        return;
      }
      const vv = window.visualViewport;
      if (vv) {
        setMobileViewportStyle({
          height: `${Math.ceil(vv.height)}px`,
          top: `${Math.floor(vv.offsetTop)}px`,
        });
      } else {
        setMobileViewportStyle({ height: `${window.innerHeight}px`, top: '0px' });
      }
      requestAnimationFrame(() => scrollToBottom());
    };

    const handleFocusIn = () => {
      syncViewport();
      setTimeout(syncViewport, 100);
      setTimeout(syncViewport, 300);
    };

    syncViewport();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);
    window.addEventListener('focusin', handleFocusIn);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('focusin', handleFocusIn);
    };
  }, [isOpen]);

  // Consultar si el chat está habilitado desde /api/chat/status
  useEffect(() => {
    let active = true;
    fetch('/api/chat/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { chatEnabled?: boolean; maintenanceMessage?: string } | null) => {
        if (!active || !data) return;
        setChatEnabled(Boolean(data.chatEnabled));
        if (data.maintenanceMessage) setMaintenanceMessage(data.maintenanceMessage);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Escuchar eventos globales para abrir el chat desde botones externos
  useEffect(() => {
    if (!chatEnabled) return;
    const handleCustomOpen = () => {
      setIsOpen(true);
    };

    window.addEventListener('open-ai-chat', handleCustomOpen);
    return () => window.removeEventListener('open-ai-chat', handleCustomOpen);
  }, [chatEnabled]);

  // Control de la tecla Escape para cerrar el chat de forma accesible
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        triggerBtnRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  /**
   * Envío de un mensaje de texto (desde formulario o chip de respuesta rápida)
   */
  const submitMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isTyping) return;

    const timeStr = getCurrentTimeLabel();

    const userMsg: ChatMessage = {
      id: createMsgId('user'),
      sender: 'user',
      text: trimmed,
      timestamp: timeStr,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);
    setFallbackUrl(null);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: [...messages, userMsg].slice(-8).map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.text,
          })),
        }),
      });

      const data: ChatResponseData = await res.json();

      if (data.fallbackUrl) {
        setFallbackUrl(data.fallbackUrl);
      }

      const botMsg: ChatMessage = {
        id: createMsgId('bot'),
        sender: 'bot',
        text: data.response,
        timestamp: getCurrentTimeLabel(),
        error: !!data.error,
        quickReplies: data.quickReplies,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const errorMsg: ChatMessage = {
        id: createMsgId('error'),
        sender: 'bot',
        text: 'Lo siento, mi conexión ha experimentado una pequeña interrupción. Puedes escribirnos directamente por WhatsApp.',
        timestamp: getCurrentTimeLabel(),
        error: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
      setFallbackUrl('https://wa.me/34604051111?text=Hola%20Mat%C3%ADas,%20tengo%20una%20consulta');
    } finally {
      setIsTyping(false);
    }
  };

  /**
   * Manejador del formulario de entrada del chat
   */
  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    await submitMessage(inputValue);
  };

  return (
    <>
      {/* Botón Flotante Disparador del Chat (controlado desde /admin) */}
      <button
        ref={triggerBtnRef}
        type="button"
        disabled={!chatEnabled}
        aria-disabled={!chatEnabled}
        onClick={() => {
          if (chatEnabled) setIsOpen((prev) => !prev);
        }}
        title={chatEnabled ? 'Abrir chat de asistente IA 24/7' : maintenanceMessage}
        className={`fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 p-4 rounded-full border-2 shadow-2xl items-center justify-center transition-all duration-300 focus:outline-none ${
          isOpen ? 'hidden sm:flex' : 'flex'
        } ${
          chatEnabled
            ? 'bg-[#12161f] hover:bg-[#161b26] text-emerald-400 border-emerald-500/40 shadow-emerald-500/15 hover:scale-105 cursor-pointer'
            : 'bg-slate-900/90 text-slate-400 border-slate-700 opacity-75 cursor-not-allowed'
        }`}
        aria-label={
          !chatEnabled
            ? 'Asistente IA temporalmente bloqueado'
            : isOpen
            ? 'Cerrar chat de asistente IA'
            : 'Abrir chat de asistente IA 24/7'
        }
        aria-expanded={chatEnabled ? isOpen : false}
      >
        {!chatEnabled ? (
          <div className="relative">
            <MessageCircle className="w-6 h-6 opacity-60" />
            <Lock className="w-3.5 h-3.5 text-amber-400 absolute -bottom-1 -right-1.5 bg-slate-950 rounded-full p-0.5" />
          </div>
        ) : isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <div className="relative flex items-center justify-center">
            <MessageCircle className="w-6 h-6" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 ring-2 ring-[#12161f]" />
            </span>
          </div>
        )}
      </button>

      {/* Fondo sólido opaco en móvil para evitar ver la web o scroll trasero */}
      {isOpen && (
        <div
          aria-hidden="true"
          className="sm:hidden fixed inset-0 z-40 bg-[#0d1117] touch-none"
        />
      )}

      {/* Ventana Modal del Chat Conversacional (Full-screen estilo WhatsApp en móvil, flotante en desktop) */}
      {isOpen && (
        <div
          style={mobileViewportStyle}
          className="fixed inset-x-0 top-0 h-[100dvh] sm:inset-auto sm:bottom-24 sm:right-6 w-full sm:w-[400px] sm:h-[540px] sm:max-h-[80vh] z-50 bg-[#12161f] sm:border sm:border-emerald-500/30 rounded-none sm:rounded-3xl shadow-2xl shadow-emerald-500/10 flex flex-col overflow-hidden animate-in fade-in sm:zoom-in-95"
          role="dialog"
          aria-label="Ventana de Chat de IA"
        >
          {/* Cabecera de la Ventana del Chat */}
          <div className="shrink-0 px-4 py-3.5 sm:p-4 bg-[#161b26] border-b border-white/10 flex items-center justify-between text-white pt-[max(0.875rem,env(safe-area-inset-top))]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white">Asistente AgenciAlquimia</h4>
                <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  En línea 24/7
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  triggerBtnRef.current?.focus();
                }}
                title="Minimizar chat"
                className="p-1.5 rounded-lg text-gray-300 hover:text-emerald-300 hover:bg-white/5 transition-colors cursor-pointer"
                aria-label="Minimizar chat"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-gray-300 hover:text-emerald-300 hover:bg-white/5 transition-colors cursor-pointer"
                aria-label="Cerrar ventana de chat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Historial de Mensajes con Región Viva ARIA (aria-live="polite") */}
          <div
            className="flex-1 p-4 overflow-y-auto overscroll-contain space-y-3.5 text-sm bg-[#0d1117]"
            aria-live="polite"
            aria-atomic="false"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] px-4 py-3 rounded-2xl ${
                    msg.sender === 'user'
                      ? 'bg-emerald-950/90 border border-emerald-500/30 text-gray-100 rounded-tr-sm'
                      : msg.error
                      ? 'bg-red-950/80 border border-red-500/30 text-red-200 rounded-tl-sm'
                      : 'bg-[#1a202c] border border-white/5 text-gray-100 rounded-tl-sm'
                  }`}
                >
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  {msg.quickReplies && msg.quickReplies.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {msg.quickReplies.map((qr) => (
                        <button
                          key={`${msg.id}-${qr.value}`}
                          type="button"
                          disabled={isTyping}
                          onClick={() => void submitMessage(qr.value)}
                          className="px-2.5 py-1 rounded-full bg-[#12161f] hover:bg-emerald-500 hover:text-emerald-950 text-emerald-300 border border-emerald-500/30 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {qr.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <span className="flex items-center justify-end gap-1 text-[11px] opacity-70 mt-1.5 font-mono">
                    <span>{msg.timestamp}</span>
                    {msg.sender === 'user' && <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />}
                  </span>
                </div>
              </div>
            ))}

            {/* Indicador de Escritura del Agente */}
            {isTyping && (
              <div className="flex items-center gap-2 p-3 bg-[#1a202c] rounded-2xl rounded-tl-sm text-emerald-300 text-xs w-max border border-white/10">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                <span>El agente está escribiendo su respuesta...</span>
              </div>
            )}

            {/* Botón CRO de Fallback a WhatsApp ante Errores */}
            {fallbackUrl && (
              <div className="p-3 bg-[#161b26] border border-emerald-500/30 rounded-xl text-center space-y-2">
                <div className="flex items-center justify-center gap-1.5 text-xs text-amber-400 font-semibold">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Respuesta asistida rápida</span>
                </div>
                <a
                  href={fallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold rounded-lg text-xs flex items-center justify-center gap-2 transition-colors no-underline"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Hablar directo por WhatsApp</span>
                </a>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Formulario de Entrada de Texto estilo WhatsApp */}
          <form
            onSubmit={handleSendMessage}
            className="shrink-0 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-3 bg-[#141821] border-t border-white/10 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onFocus={() => setTimeout(scrollToBottom, 180)}
              placeholder="Escribe tu consulta..."
              maxLength={800}
              className="flex-1 px-4 py-2.5 rounded-full bg-[#0d1117] border border-white/10 text-white placeholder-gray-400 text-base sm:text-sm focus:outline-none focus:border-emerald-500/50"
              disabled={isTyping}
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isTyping}
              className="p-3 sm:p-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-emerald-950 font-bold transition-all cursor-pointer shrink-0"
              aria-label="Enviar mensaje"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
