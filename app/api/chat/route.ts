/**
 * ==============================================================================
 * Archivo: app/api/chat/route.ts
 * ==============================================================================
 * Descripción:
 *  API Route de Next.js (Server Side) para el Chat de AgenciAlquimia.
 *  Aplica:
 *   1. Rate limiting por IP y bloqueo server-side (`chat_enabled`).
 *   2. Validación estricta con `ChatPayloadSchema` (Zod `.strict()`).
 *   3. Token de sesión firmado en servidor (`agencialquimia_chat_session` HttpOnly)
 *      con scope `chat:write` para impedir suplantación de `sessionId`.
 *   4. Prompt Security Guard (`evaluatePromptSecurity`) previo al orquestador/LLM.
 * ==============================================================================
 */

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { ChatResponseData } from '@/types/chat';
import { handleIncomingMessage, getSessionHistory } from '@/lib/agent/orchestrator';
import { checkDistributedRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { getSystemSettings } from '@/lib/settings/system';
import { recordTelemetry } from '@/lib/telemetry/logger';
import { ChatPayloadSchema } from '@/lib/security/schemas';
import { evaluatePromptSecurity, redactPii } from '@/lib/security/promptGuard';
import {
  getChatSigningSecret,
  signScopedToken,
  verifyScopedToken,
} from '@/lib/security/tokens';

const CHAT_SESSION_COOKIE = 'agencialquimia_chat_session';
const CHAT_SESSION_TTL_SECONDS = 60 * 60 * 24;

/** Enlace directo de respaldo hacia WhatsApp en caso de error inesperado del servidor */
const WHATSAPP_FALLBACK_URL =
  'https://wa.me/34604051111?text=Hola%20Mat%C3%ADas,%20estoy%20interesado%20en%20los%20servicios%20de%20AgenciAlquimia';

/**
 * Manejador HTTP POST para procesar las consultas del chat web
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = await checkDistributedRateLimit(`chat:${ip}`, 25, 60_000);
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

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json<ChatResponseData>(
        {
          response: 'Formato de solicitud inválido.',
          error: 'BAD_REQUEST',
        },
        { status: 400 }
      );
    }

    const parsed = ChatPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      const rawMsg =
        typeof rawBody === 'object' && rawBody !== null && 'message' in rawBody
          ? (rawBody as { message?: unknown }).message
          : undefined;
      const isTooLong = typeof rawMsg === 'string' && rawMsg.trim().length > 800;
      return NextResponse.json<ChatResponseData>(
        {
          response: isTooLong
            ? 'Tu mensaje es demasiado largo (máximo 800 caracteres). Resúmelo en una frase corta.'
            : 'Por favor, ingresa un mensaje válido.',
          error: isTooLong ? 'MESSAGE_TOO_LONG' : 'BAD_REQUEST',
        },
        { status: 400 }
      );
    }

    const { message } = parsed.data;
    const signingSecret = getChatSigningSecret();
    if (!signingSecret) {
      return NextResponse.json<ChatResponseData>(
        {
          response: 'Servicio temporalmente no disponible. Puedes escribirnos por WhatsApp.',
          error: 'SERVER_MISCONFIGURED',
          fallbackUrl: WHATSAPP_FALLBACK_URL,
        },
        { status: 503 }
      );
    }

    // Identidad de sesión siempre desde token firmado (nunca desde req.body.sessionId)
    const bearerHeader = req.headers.get('authorization');
    const bearerToken = bearerHeader?.startsWith('Bearer ')
      ? bearerHeader.slice(7).trim()
      : undefined;
    const cookieToken = req.cookies.get(CHAT_SESSION_COOKIE)?.value;
    const verifiedSession = verifyScopedToken(bearerToken || cookieToken, signingSecret, [
      'chat:write',
    ]);

    const effectiveSessionId = verifiedSession?.sub || `web_${crypto.randomUUID()}`;
    const issuedNewToken = !verifiedSession
      ? signScopedToken({
          sub: effectiveSessionId,
          scopes: ['chat:write'],
          ttlSeconds: CHAT_SESSION_TTL_SECONDS,
          secret: signingSecret,
        })
      : null;

    // Historial siempre desde servidor (ignora req.body.history para impedir context poisoning)
    const serverHistory = await getSessionHistory(effectiveSessionId);

    // Pre-Guard determinista antes de consultar Qdrant o LLM
    const securityCheck = evaluatePromptSecurity(message, serverHistory);
    if (!securityCheck.safe) {
      await recordTelemetry({
        level: 'warn',
        source: 'chat',
        event: 'prompt_security_blocked',
        message: redactPii(
          `Prompt bloqueado (${securityCheck.reason}) en sesión ${effectiveSessionId}`
        ),
      });
      const blockedRes = NextResponse.json<ChatResponseData>({
        response:
          securityCheck.safeReply ||
          'Solo puedo ayudarte con información comercial oficial de AgenciAlquimia o agendar tu consultoría gratuita.',
        sessionId: effectiveSessionId,
      });
      if (issuedNewToken) {
        blockedRes.cookies.set(CHAT_SESSION_COOKIE, issuedNewToken, {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: CHAT_SESSION_TTL_SECONDS,
        });
      }
      return blockedRes;
    }

    const reply = await handleIncomingMessage({
      channel: 'web',
      sessionKey: effectiveSessionId,
      message,
    });

    const response = NextResponse.json<ChatResponseData>({
      response: reply.text,
      sessionId: effectiveSessionId,
      quickReplies: reply.quickReplies,
    });

    if (issuedNewToken) {
      response.cookies.set(CHAT_SESSION_COOKIE, issuedNewToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: CHAT_SESSION_TTL_SECONDS,
      });
    }

    return response;
  } catch (error: unknown) {
    console.error('[Chat API Server Error]:', error);
    await recordTelemetry({
      level: 'error',
      source: 'chat',
      event: 'chat_api_error',
      message: redactPii(
        error instanceof Error ? error.message : 'Error inesperado en /api/chat'
      ),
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
