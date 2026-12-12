/**
 * ==============================================================================
 * Archivo: lib/llm/headers.ts
 * ==============================================================================
 * Descripción:
 *  Helper centralizado para construir las cabeceras HTTP hacia Ollama / LLM
 *  propio. Incluye soporte opcional para `LLM_GATEWAY_SECRET` (`X-Alquimia-Gateway-Key`)
 *  para autenticar el tráfico Vercel -> Cloudflare WAF -> Túnel GPU.
 * ==============================================================================
 */

export function buildOllamaHeaders(apiKey?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const gatewaySecret = process.env.LLM_GATEWAY_SECRET?.trim();
  if (gatewaySecret) {
    headers['X-Alquimia-Gateway-Key'] = gatewaySecret;
  }

  return headers;
}
