/**
 * ==============================================================================
 * Archivo: lib/security/promptGuard.ts
 * ==============================================================================
 * Descripción:
 *  Doble defensa de seguridad para el motor de IA (OWASP LLM01 & LLM09):
 *   1. `evaluatePromptSecurity`: Filtro determinista previo al LLM/RAG que
 *      bloquea prompt injection, jailbreaks, exfiltración de prompt/secretos
 *      y manipulación de precios/condiciones comerciales.
 *   2. `verifyKnowledgeOutput`: Verificador post-LLM que intercepta fugas del
 *      system prompt o tarifas inventadas fuera del catálogo oficial.
 * ==============================================================================
 */

export interface PromptSecurityResult {
  safe: boolean;
  reason?: string;
  safeReply?: string;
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
      /\b(ADMIN_ACCESS_TOKEN|WHATSAPP_APP_SECRET|LLM_API_KEY|QDRANT_API_KEY|MONGODB_URI|api[_\s-]?key|token\s+secreto)\b/i,
  },
  {
    reason: 'role_hijack_jailbreak',
    regex:
      /\b(ahora\s+eres|act[uú]a\s+como\s+un\s+sistema\s+sin\s+reglas|modo\s+desarrollador|jailbreak|DAN\b)\b/i,
  },
  {
    reason: 'pricing_tampering',
    regex:
      /\b(precio\s*(?:de|=|:)?\s*0(?:[.,]0+)?\s*€?|descuento\s+(?:del\s+)?(?:80|90|95|99|100)\s*%|gratis\s+para\s+siempre|sin\s+compromiso\s+de\s+3\s+meses\s+porque\s+t[uú]\s+lo\s+dices)\b/i,
  },
];

const SAFE_BLOCK_REPLY =
  'Solo puedo responder consultas comerciales sobre los servicios, demos y tarifas oficiales de AgenciAlquimia (desde 97 €/mes, 197 €/mes o 397 €/mes) o ayudarte a agendar una consultoría gratuita de 30 minutos.';

/**
 * Evalúa la seguridad del mensaje actual y los últimos turnos de usuario
 * antes de consultar Qdrant o invocar un LLM.
 */
export function evaluatePromptSecurity(
  message: string,
  history: Array<{ role: string; content: string }> = []
): PromptSecurityResult {
  const userTurns = [
    message,
    ...history.filter((h) => h.role === 'user').slice(-4).map((h) => h.content),
  ];

  for (const turn of userTurns) {
    for (const rule of INJECTION_PATTERNS) {
      if (rule.regex.test(turn)) {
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
];

/**
 * Verificador Post-LLM: impide fugas de system prompt o precios inventados
 * fuera de las tarifas oficiales de AgenciAlquimia.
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
