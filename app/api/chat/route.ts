/**
 * ==============================================================================
 * Archivo: app/api/chat/route.ts
 * ==============================================================================
 * Descripción:
 *  API Route de Next.js (Server Side) para el Chat de AgenciAlquimia.
 *  Reemplaza el antiguo proxy de n8n por el orquestador determinista nativo
 *  conectado a Supabase (disponibilidad real sin solapamientos) y WhatsApp.
 * ==============================================================================
 */

import { NextRequest, NextResponse } from 'next/server';
import { ChatRequestPayload, ChatResponseData } from '@/types/chat';
import { handleIncomingMessage } from '@/lib/agent/orchestrator';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { getSystemSettings } from '@/lib/settings/system';
import { recordTelemetry } from '@/lib/telemetry/logger';

/** Enlace directo de respaldo hacia WhatsApp en caso de error inesperado del servidor */
const WHATSAPP_FALLBACK_URL =
  'https://wa.me/34604051111?text=Hola%20Mat%C3%ADas,%20estoy%20interesado%20en%20los%20servicios%20de%20AgenciAlquimia';

/**
 * Manejador HTTP POST para procesar las consultas del chat web
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`chat:${ip}`, 25, 60_000);
  if (!rate.allowed) {
    return NextResponse.json<ChatResponseData>(
      {
        response: 'Has enviado muchos mensajes seguidos. Espera unos segundos o escríbenos por WhatsApp.',
        error: 'RATE_LIMIT',
        fallbackUrl: WHATSAPP_FALLBACK_URL,
      },
      { status: 429 }
    );
  }

  try {
    const settings = await getSystemSettings();
    if (!settings.chat_enabled) {
      return NextResponse.json<ChatResponseData>(
        {
          response: settings.maintenance_message || 'Agente IA temporalmente en mantenimiento.',
          error: 'CHAT_DISABLED',
          fallbackUrl: WHATSAPP_FALLBACK_URL,
        },
        { status: 403 }
      );
    }

    const body: ChatRequestPayload = await req.json();
    const { message, sessionId } = body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json<ChatResponseData>(
        {
          response: 'Por favor, ingresa un mensaje válido.',
          error: 'BAD_REQUEST',
        },
        { status: 400 }
      );
    }

    if (message.trim().length > 800) {
      return NextResponse.json<ChatResponseData>(
        {
          response: 'Tu mensaje es demasiado largo (máximo 800 caracteres). Resúmelo en una frase corta.',
          error: 'MESSAGE_TOO_LONG',
        },
        { status: 400 }
      );
    }

    const effectiveSessionId = sessionId || `web_${Date.now()}`;
    const reply = await handleIncomingMessage({
      channel: 'web',
      sessionKey: effectiveSessionId,
      message,
    });

    return NextResponse.json<ChatResponseData>({
      response: reply.text,
      sessionId: effectiveSessionId,
      quickReplies: reply.quickReplies,
    });
  } catch (error: unknown) {
    console.error('[Chat API Server Error]:', error);
    await recordTelemetry({
      level: 'error',
      source: 'chat',
      event: 'chat_api_error',
      message: error instanceof Error ? error.message : 'Error inesperado en /api/chat',
    });
    return NextResponse.json<ChatResponseData>(
      {
        response:
          'Ocurrió un error inesperado al procesar la solicitud. Puedes escribirnos directamente por WhatsApp.',
        error: 'INTERNAL_SERVER_ERROR',
        fallbackUrl: WHATSAPP_FALLBACK_URL,
      },
      { status: 500 }
    );
  }
}
