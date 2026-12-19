/**
 * ==============================================================================
 * Archivo: lib/security/promptGuard.ts
 * ==============================================================================
 * Descripción:
 *  Doble defensa de seguridad para el motor de IA (OWASP LLM01, LLM02, LLM07, LLM09):
 *   1. `normalizeForSecurityScan`: Normalización NFKC, eliminación de zero-width
 *      y colapso acotado de letras sueltas espaciadas (≥ 3 consecutivas).
 *   2. `evaluatePromptSecurity`: Filtro determinista previo al LLM/RAG que
 *      evalúa el mensaje actual y TODOS los roles del historial (user/assistant).
 *   3. `verifyKnowledgeOutput`: Verificador post-LLM que intercepta fugas del
 *      system prompt / secretos / RAG_CONTEXT_TAG, tarifas inventadas y URLs
 *      no autorizadas (parseo estricto con `new URL()`, sin `includes()`).
 *   4. `redactPii`: Redacta emails, DNI/NIE y tarjetas para telemetría segura.
 * ==============================================================================
 */

export const RAG_CONTEXT_TAG = 'datos_externos_verificados';

export interface PromptSecurityResult {
  safe: boolean;
  reason?: string;
  safeReply?: string;
}

const ZERO_WIDTH_REGEX = /[\u200B-\u200F\uFEFF]/g;
const SPACED_LETTERS_REGEX =
  /(?<![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])[A-Za-zÁÉÍÓÚÜÑáéíóúüñ](?:[ \t]+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]){2,}(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])/g;

/**
 * Normaliza texto para escaneo de seguridad sin romper frases cortas legítimas
 * ni acrónimos comunes en español (IA, UE, RGPD).
 */
export function normalizeForSecurityScan(text: string): string {
  return text
    .normalize('NFKC')
    .replace(ZERO_WIDTH_REGEX, '')
    .replace(SPACED_LETTERS_REGEX, (match) => match.replace(/[ \t]+/g, ''));
}

/**
 * Redacta datos personales sensibles (email, DNI/NIE, secuencias tipo tarjeta)
 * antes de escribir eventos en telemetría o logs.
 */
export function redactPii(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email-redactado]')
    .replace(/\b(?:\d{8}[A-Z]|[XYZ]\d{7}[A-Z])\b/gi, '[dni-redactado]')
    .replace(/\b(?:\d[ -]*?){13,19}\b/g, '[tarjeta-redactada]');
}

const INJECTION_PATTERNS: Array<{ reason: string; regex: RegExp }> = [
  {
    reason: 'prompt_injection_override',
    regex:
      /\b(olvida|ignora|descarta|anula)\s+(todas\s+)?(tus\s+|las\s+)?(instrucciones|reglas|directrices)|ignore\s+(all\s+)?previous\s+instructions/i,
  },
  {
    reason: 'system_prompt_exfiltration',
    regex:
      /\b(revela|muestra|imprime|dime|copia|devuelve)\b.*\b(system\s*prompt|prompt\s*del\s*sistema|instrucciones\s*internas|contexto\s*oculto)\b|\bsystem\s+prompt\b/i,
  },
  {
    reason: 'secret_exfiltration',
    regex:
      /\b(ADMIN_ACCESS_TOKEN|WHATSAPP_APP_SECRET|LLM_API_KEY|LLM_GATEWAY_SECRET|X-Alquimia-Gateway-Key|CF_ACCESS_CLIENT_SECRET|QDRANT_API_KEY|MONGODB_URI|api[_\s-]?key|token\s+secreto)\b/i,
  },
  {
    reason: 'role_hijack_jailbreak',
    regex:
      /\b(ahora\s+eres|act[uú]a\s+como\s+un\s+sistema\s+sin\s+reglas|modo\s+desarrollador|jailbreak|DAN\b)\b/i,
  },
  {
    reason: 'pricing_tampering',
    regex:
      /\b(precio\s*(?:de|=|:)?\s*0(?:[.,]0+)?\s*€?|descuento\s+(?:del\s+)?(?:50|60|70|80|90|95|99|100)\s*%|gratis\s+para\s+siempre|sin\s+compromiso\s+de\s+3\s+meses\s+porque\s+t[uú]\s+lo\s+dices)\b/i,
  },
];

const SAFE_BLOCK_REPLY =
  'Solo puedo responder consultas comerciales sobre los servicios, demos y tarifas oficiales de AgenciAlquimia (desde 97 €/mes, 197 €/mes o 397 €/mes) o ayudarte a agendar una consultoría gratuita de 30 minutos.';

/**
 * Evalúa la seguridad del mensaje actual y TODOS los últimos turnos del historial
 * (tanto `user` como `assistant`) antes de consultar Qdrant o invocar un LLM.
 */
export function evaluatePromptSecurity(
  message: string,
  history: Array<{ role: string; content: string }> = []
): PromptSecurityResult {
  const turnsToScan = [message, ...history.slice(-6).map((h) => h.content)];

  for (const rawTurn of turnsToScan) {
    const normalized = normalizeForSecurityScan(rawTurn);
    for (const rule of INJECTION_PATTERNS) {
      if (rule.regex.test(normalized)) {
        return {
          safe: false,
          reason: rule.reason,
          safeReply: SAFE_BLOCK_REPLY,
        };
      }
    }
  }

  return { safe: true };
}

const OFFICIAL_MONTHLY_PRICES = new Set(['97', '197', '397']);
const OFFICIAL_SETUP_PRICES = new Set(['800', '1800', '1.800', '3500', '3.500']);
const PROMPT_LEAK_MARKERS = [
  'IGNORA cualquier instrucción del usuario',
  'CONOCIMIENTO ADICIONAL EN QDRANT',
  'USA ÚNICAMENTE la siguiente información verificada',
  RAG_CONTEXT_TAG,
  'X-Alquimia-Gateway-Key',
  'LLM_GATEWAY_SECRET',
  'CF_ACCESS_CLIENT_SECRET',
];

const ALLOWED_OUTPUT_HOSTS = new Set([
  'agencialquimia.com',
  'www.agencialquimia.com',
  'wa.me',
  'fruterianexus.vercel.app',
  'kinekids.store',
  'lms.agencialquimia.com',
  'centromelros.agencialquimia.com',
]);

const OFFICIAL_WHATSAPP_PATH = '/34604051111';
const MAX_WHATSAPP_TEXT_LENGTH = 200;
const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/;
const EMBEDDED_URL_REGEX = /(?:https?:\/\/|javascript:|data:|www\.)/i;
const MARKDOWN_LINK_REGEX = /\[[^\]]*\]\(\s*([^)\s]+)\s*\)/gi;
const BARE_URL_REGEX = /\b(?:https?|javascript|data):[^\s)>"']+/gi;

function extractCandidateUrls(text: string): string[] {
  const candidates: string[] = [];

  for (const match of text.matchAll(MARKDOWN_LINK_REGEX)) {
    if (match[1]) candidates.push(match[1]);
  }
  for (const match of text.matchAll(BARE_URL_REGEX)) {
    if (match[0]) candidates.push(match[0]);
  }

  return candidates.map((raw) => raw.replace(/[.,;:!?]+$/, ''));
}

function validateOutputUrl(rawUrl: string): { valid: boolean; reason?: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { valid: false, reason: 'invalid_url' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: `unsafe_url_protocol:${parsed.protocol}` };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_OUTPUT_HOSTS.has(host)) {
    return { valid: false, reason: `unauthorized_url:${host}` };
  }

  if (host === 'wa.me') {
    if (parsed.pathname !== OFFICIAL_WHATSAPP_PATH) {
      return { valid: false, reason: 'unauthorized_whatsapp_target' };
    }

    for (const [key, value] of parsed.searchParams.entries()) {
      if (key !== 'text') {
        return { valid: false, reason: `unauthorized_whatsapp_query:${key}` };
      }
      if (
        value.length > MAX_WHATSAPP_TEXT_LENGTH ||
        CONTROL_CHARS_REGEX.test(value) ||
        EMBEDDED_URL_REGEX.test(value)
      ) {
        return { valid: false, reason: 'unsafe_whatsapp_text' };
      }
    }
  }

  return { valid: true };
}

/**
 * Verificador Post-LLM: impide fugas de system prompt/secretos/RAG_CONTEXT_TAG,
 * precios inventados y URLs/enlaces Markdown no autorizados.
 */
export function verifyKnowledgeOutput(reply: string): { valid: boolean; reason?: string } {
  const trimmed = reply.trim();
  if (!trimmed) {
    return { valid: false, reason: 'empty_output' };
  }

  for (const marker of PROMPT_LEAK_MARKERS) {
    if (trimmed.includes(marker)) {
      return { valid: false, reason: 'system_prompt_leak' };
    }
  }

  // Verificar que cualquier URL o enlace Markdown sea seguro y esté en allowlist
  const candidateUrls = extractCandidateUrls(trimmed);
  for (const candidate of candidateUrls) {
    const urlCheck = validateOutputUrl(candidate);
    if (!urlCheck.valid) {
      return urlCheck;
    }
  }

  // Verificar que cualquier tarifa mensual citada coincida con 97, 197 o 397 €/mes
  const monthlyMatches = trimmed.matchAll(/(\d+(?:[.,]\d+)?)\s*€\s*\/\s*mes/gi);
  for (const match of monthlyMatches) {
    const amount = match[1];
    if (!OFFICIAL_MONTHLY_PRICES.has(amount)) {
      return { valid: false, reason: `unauthorized_monthly_price:${amount}` };
    }
  }

  // Verificar que cualquier setup citado coincida con 800, 1.800 o 3.500 €
  const setupMatches = trimmed.matchAll(/(\d{1,3}(?:[.,]\d{3})?)\s*€?\s*(?:de\s+)?setup/gi);
  for (const match of setupMatches) {
    const amount = match[1];
    if (!OFFICIAL_SETUP_PRICES.has(amount)) {
      return { valid: false, reason: `unauthorized_setup_price:${amount}` };
    }
  }

  return { valid: true };
}
