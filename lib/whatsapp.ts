/**
 * ==============================================================================
 * Archivo: lib/whatsapp.ts
 * ==============================================================================
 * Descripción:
 *  Adaptador unificado de envío de mensajes WhatsApp (Meta Cloud API y
 *  Evolution API) y servicio de doble notificación determinista para citas
 *  confirmadas (cliente + equipo AgenciAlquimia).
 * ==============================================================================
 */

import crypto from 'crypto';
import { Appointment } from '@/types/appointment';
import { normalizeTime } from '@/lib/calendar/availability';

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
 * Normaliza un número de teléfono eliminando espacios/símbolos y añadiendo
 * el prefijo de España (`34`) si tiene 9 dígitos.
 */
export function normalizePhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 9 && /^[6789]/.test(digits)) {
    return `34${digits}`;
  }
  return digits;
}

/**
 * Formatea una fecha `YYYY-MM-DD` en texto legible en español (ej. "lunes, 14 de diciembre").
 */
export function formatSpanishDate(dateStr: string): string {
  const date = new Date(`${dateStr}T12:00:00Z`);
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Envía un mensaje de texto plano por WhatsApp usando el proveedor configurado
 * (`meta` o `evolution`). Retorna `true` si la API aceptó el envío.
 */
export async function sendWhatsAppText(to: string, message: string): Promise<boolean> {
  const provider = (process.env.WHATSAPP_PROVIDER || 'meta').toLowerCase();
  const token = process.env.WHATSAPP_API_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;
  const recipient = normalizePhoneNumber(to);

  if (!token || !phoneId || !recipient) {
    console.warn(
      '[WhatsApp] Envío omitido: faltan WHATSAPP_API_TOKEN, WHATSAPP_PHONE_ID o destinatario válido.'
    );
    return false;
  }

  try {
    if (provider === 'evolution') {
      const baseUrl = (process.env.WHATSAPP_API_URL || '').replace(/\/$/, '');
      if (!baseUrl) {
        console.warn('[WhatsApp Evolution] Falta WHATSAPP_API_URL.');
        return false;
      }

      const res = await fetch(`${baseUrl}/message/sendText/${encodeURIComponent(phoneId)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: token,
        },
        body: JSON.stringify({
          number: recipient,
          text: message,
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        console.error(`[WhatsApp Evolution] Error ${res.status}: ${body}`);
        return false;
      }
      return true;
    }

    // Por defecto: Meta WhatsApp Cloud API
    const metaUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId)}/messages`;
    const res = await fetch(metaUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipient,
        type: 'text',
        text: { body: message },
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(`[WhatsApp Meta] Error ${res.status}: ${body}`);
      return false;
    }

    return true;
  } catch (error: unknown) {
    console.error('[WhatsApp] Excepción enviando mensaje:', error);
    return false;
  }
}

/**
 * Envía en paralelo las dos confirmaciones obligatorias de consultoría:
 *  1. Al cliente verificando el día y hora exactos.
 *  2. Al equipo de AgenciAlquimia confirmando la misma cita.
 */
export async function sendBookingConfirmations(
  appointment: Appointment
): Promise<{ clientNotified: boolean; adminNotified: boolean }> {
  const readableDate = formatSpanishDate(appointment.appointment_date);
  const startTime = normalizeTime(appointment.start_time);
  const endTime = normalizeTime(appointment.end_time);
  const adminPhone = process.env.WHATSAPP_ADMIN_PHONE || '34604051111';

  const clientMessage = [
    `✅ *Consultoría confirmada con AgenciAlquimia*`,
    ``,
    `Hola *${appointment.client_name}*, hemos verificado y reservado tu sesión estratégica:`,
    `📅 *Día:* ${readableDate}`,
    `⏰ *Hora:* ${startTime} - ${endTime} (hora de España)`,
    `📍 *Modalidad:* Videollamada / Teléfono`,
    ``,
    `Si necesitas reprogramar o añadir detalles previos, responde directamente a este WhatsApp.`,
  ].join('\n');

  const adminMessage = [
    `🔔 *Nueva Consultoría Reservada*`,
    ``,
    `👤 *Cliente:* ${appointment.client_name}`,
    `📱 *WhatsApp:* +${normalizePhoneNumber(appointment.client_phone)}`,
    appointment.business_sector ? `🏢 *Sector:* ${appointment.business_sector}` : null,
    `📅 *Día:* ${readableDate}`,
    `⏰ *Hora:* ${startTime} - ${endTime}`,
    `🔗 *Origen:* ${appointment.source === 'whatsapp' ? 'WhatsApp' : appointment.source === 'web_chat' ? 'Chat Web' : 'Panel Admin'}`,
  ]
    .filter(Boolean)
    .join('\n');

  const [clientRes, adminRes] = await Promise.allSettled([
    sendWhatsAppText(appointment.client_phone, clientMessage),
    sendWhatsAppText(adminPhone, adminMessage),
  ]);

  return {
    clientNotified: clientRes.status === 'fulfilled' && clientRes.value,
    adminNotified: adminRes.status === 'fulfilled' && adminRes.value,
  };
}
