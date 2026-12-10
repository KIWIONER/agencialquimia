/**
 * ==============================================================================
 * Archivo: app/api/webhooks/whatsapp/route.ts
 * ==============================================================================
 * Descripción:
 *  Webhook bidireccional para Meta WhatsApp Cloud API (con verificación de
 *  firma criptográfica HMAC `X-Hub-Signature-256`) y Evolution API.
 * ==============================================================================
 */

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { handleIncomingMessage } from '@/lib/agent/orchestrator';
import { normalizePhoneNumber, sendWhatsAppText } from '@/lib/whatsapp';

/**
 * Verifica la firma HMAC SHA-256 enviada por Meta en `X-Hub-Signature-256`.
 */
export function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string
): boolean {
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha256', appSecret)
    .update(rawBody, 'utf8')
    .digest('hex');

  const receivedHex = signatureHeader.slice('sha256='.length);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const receivedBuf = Buffer.from(receivedHex, 'hex');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * GET /api/webhooks/whatsapp -> Verificación inicial del Webhook en Meta Cloud API.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN;

  if (mode === 'subscribe' && expectedToken && token === expectedToken) {
    return new NextResponse(challenge || '', { status: 200 });
  }

  return NextResponse.json({ error: 'Token de verificación inválido.' }, { status: 403 });
}

interface ExtractedWhatsAppMessage {
  from: string;
  text: string;
}

function extractIncomingPayload(body: Record<string, unknown>): ExtractedWhatsAppMessage | null {
  const entry = Array.isArray(body.entry) ? (body.entry[0] as Record<string, unknown>) : undefined;
  const changes = entry && Array.isArray(entry.changes) ? (entry.changes[0] as Record<string, unknown>) : undefined;
  const value = changes?.value as Record<string, unknown> | undefined;
  const messages = value && Array.isArray(value.messages) ? (value.messages as Record<string, unknown>[]) : undefined;

  if (messages && messages.length > 0) {
    const msg = messages[0];
    const from = typeof msg.from === 'string' ? msg.from : '';
    const textObj = msg.text as Record<string, unknown> | undefined;
    const textBody = typeof textObj?.body === 'string' ? textObj.body : '';
    if (from && textBody) {
      return { from, text: textBody };
    }
  }

  const data = body.data as Record<string, unknown> | undefined;
  const key = data?.key as Record<string, unknown> | undefined;
  if (key && key.fromMe === false && typeof key.remoteJid === 'string') {
    const remotePhone = key.remoteJid.replace(/@.*/, '');
    const msgObj = data?.message as Record<string, unknown> | undefined;
    const extText = (msgObj?.extendedTextMessage as Record<string, unknown> | undefined)?.text;
    const textBody =
      (typeof msgObj?.conversation === 'string' && msgObj.conversation) ||
      (typeof extText === 'string' ? extText : '');

    if (remotePhone && textBody) {
      return { from: remotePhone, text: textBody };
    }
  }

  return null;
}

/**
 * POST /api/webhooks/whatsapp -> Valida firma, procesa el mensaje con el
 * orquestador determinista y responde por WhatsApp.
 */
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const appSecret = process.env.WHATSAPP_APP_SECRET;

    if (appSecret) {
      const signature = req.headers.get('x-hub-signature-256');
      if (!verifyMetaSignature(rawBody, signature, appSecret)) {
        return NextResponse.json({ error: 'Firma de webhook inválida.' }, { status: 401 });
      }
    } else if (process.env.NODE_ENV === 'production') {
      const secretHeader = req.headers.get('x-webhook-secret');
      if (!process.env.WHATSAPP_VERIFY_TOKEN || secretHeader !== process.env.WHATSAPP_VERIFY_TOKEN) {
        return NextResponse.json({ error: 'Webhook no autenticado.' }, { status: 401 });
      }
    }

    const body = JSON.parse(rawBody) as Record<string, unknown>;
    const incoming = extractIncomingPayload(body);

    if (!incoming) {
      return NextResponse.json({ status: 'ignored' }, { status: 200 });
    }

    const normalizedPhone = normalizePhoneNumber(incoming.from);
    const reply = await handleIncomingMessage({
      channel: 'whatsapp',
      sessionKey: `wa_${normalizedPhone}`,
      clientPhone: normalizedPhone,
      message: incoming.text,
    });

    await sendWhatsAppText(normalizedPhone, reply.text);

    return NextResponse.json({ status: 'processed', state: reply.state }, { status: 200 });
  } catch (error: unknown) {
    console.error('[Webhook WhatsApp Error]:', error);
    return NextResponse.json({ error: 'Error procesando webhook de WhatsApp.' }, { status: 500 });
  }
}
