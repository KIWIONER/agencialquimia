/**
 * ==============================================================================
 * Archivo: __tests__/web-chat-24-7.test.ts
 * ==============================================================================
 * Descripción:
 *  Suite de verificación para el Web-Chat 24/7 (Modo GPU + Modo Guardia Qdrant
 *  + Reservas deterministas sin LLM + Default-Deny en intenciones mixtas).
 * ==============================================================================
 */

import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import {
  extractSearchTokens,
  normalizeSearchText,
  scoreChunkByKeywords,
} from '@/lib/rag/qdrant';
import {
  AGENCIALQUIMIA_CHUNKS,
  answerBusinessQuestionWithMeta,
} from '@/lib/knowledge/agencialquimia';
import { handleIncomingMessage } from '@/lib/agent/orchestrator';
import { getAvailableDates, getAvailableSlots } from '@/lib/calendar/availability';
import { getLocalStore } from '@/lib/db/localMemory';

describe('Web-Chat 24/7 Resiliente & Reservas sin LLM', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    const store = getLocalStore();
    store.appointments = [];
    store.blockedDates = [];
    store.sessions.clear();
    store.leads = [];
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('normaliza consultas informales sin tildes y puntúa mejor el chunk más relevante', () => {
    const query = '¿Cuánto cobráis por automatización y dónde estáis en Santiago?';
    expect(normalizeSearchText(query)).toBe(
      'cuanto cobrais por automatizacion y donde estais en santiago'
    );

    const tokens = extractSearchTokens(query);
    expect(tokens).toContain('cobrais');
    expect(tokens).toContain('santiago');

    const contactChunk = AGENCIALQUIMIA_CHUNKS.find((c) => c.id === 'identidad-contacto')!;
    const demosChunk = AGENCIALQUIMIA_CHUNKS.find((c) => c.id === 'demos-en-vivo')!;

    const scoreContact = scoreChunkByKeywords(
      contactChunk,
      extractSearchTokens('donde estais en santiago'),
      normalizeSearchText('donde estais en santiago')
    );
    const scoreDemos = scoreChunkByKeywords(
      demosChunk,
      extractSearchTokens('donde estais en santiago'),
      normalizeSearchText('donde estais en santiago')
    );

    expect(scoreContact).toBeGreaterThan(scoreDemos);
  });

  it('responde en Modo Guardia cuando Ollama está apagado (PC offline)', async () => {
    process.env.LLM_PROVIDER = 'ollama';
    process.env.LLM_BASE_URL = 'https://ia.agencialquimia.com';
    delete process.env.QDRANT_URL;

    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('ECONNREFUSED'));

    const result = await answerBusinessQuestionWithMeta('¿Tenéis demos para fruterías o wellness?');
    expect(result.mode).toBe('fallback');
    expect(result.text.toLowerCase()).toContain('demo');
  });

  it('permite reservar consultoría 24/7 y persiste estado incremental con Ollama apagado', async () => {
    process.env.LLM_PROVIDER = 'ollama';
    process.env.LLM_BASE_URL = 'https://ia.agencialquimia.com';
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Ollama offline'));

    const sessionKey = 'web_test_offline_booking';
    const dates = await getAvailableDates(10);
    expect(dates.length).toBeGreaterThan(0);
    const targetDate = dates[0].date;
    const slots = await getAvailableSlots(targetDate);
    expect(slots.length).toBeGreaterThan(0);
    const targetTime = slots[0].startTime;

    const r1 = await handleIncomingMessage({
      channel: 'web',
      sessionKey,
      message: 'Quiero reservar una consultoría',
    });
    expect(r1.state).toBe('selecting_date');
    expect(getLocalStore().sessions.get(sessionKey)?.state).toBe('selecting_date');

    const r2 = await handleIncomingMessage({
      channel: 'web',
      sessionKey,
      message: targetDate,
    });
    expect(r2.state).toBe('selecting_slot');
    expect(getLocalStore().sessions.get(sessionKey)?.draft_date).toBe(targetDate);

    const r3 = await handleIncomingMessage({
      channel: 'web',
      sessionKey,
      message: targetTime,
    });
    expect(r3.state).toBe('collecting_contact');

    const r4 = await handleIncomingMessage({
      channel: 'web',
      sessionKey,
      message: 'Laura Méndez, 604051199',
    });
    expect(r4.state).toBe('confirmed');
    expect(getLocalStore().appointments).toHaveLength(1);
    expect(getLocalStore().appointments[0].client_name).toBe('Laura Méndez');
  });

  it('aplica Default-Deny en mensajes mixtos durante selecting_date sin perder el estado', async () => {
    process.env.LLM_PROVIDER = 'ollama';
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Ollama offline'));

    const sessionKey = 'web_test_mixed_intent';
    await handleIncomingMessage({
      channel: 'web',
      sessionKey,
      message: 'Quiero reservar una consultoría',
    });

    const mixedReply = await handleIncomingMessage({
      channel: 'web',
      sessionKey,
      message: 'Sí, pero antes ¿cuánto cuesta?',
    });

    expect(mixedReply.state).toBe('selecting_date');
    expect(mixedReply.text.toLowerCase()).toContain('consultor');
    expect(getLocalStore().appointments).toHaveLength(0);
  });
});
