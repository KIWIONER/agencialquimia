'use client';

/**
 * ==============================================================================
 * Componente: components/admin/AiTrainerView.tsx
 * ==============================================================================
 * Descripción:
 *  Gestor visual de la Base de Conocimiento (RAG Qdrant Cloud) y monitor de
 *  conversaciones recientes (Web y WhatsApp) para el panel `/admin`.
 * ==============================================================================
 */

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Bot, Database, MessageSquare, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { KnowledgeDocRecord } from '@/types/admin';
import { ConversationSession } from '@/types/appointment';

export default function AiTrainerView() {
  const [docs, setDocs] = useState<KnowledgeDocRecord[]>([]);
  const [sessions, setSessions] = useState<ConversationSession[]>([]);
  const [qdrantConfigured, setQdrantConfigured] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('servicios');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const res = await fetch('/api/admin/rag');
    if (!res.ok) return;
    const data = (await res.json()) as {
      docs?: KnowledgeDocRecord[];
      sessions?: ConversationSession[];
      qdrantConfigured?: boolean;
    };
    setDocs(data.docs ?? []);
    setSessions(data.sessions ?? []);
    setQdrantConfigured(Boolean(data.qdrantConfigured));
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/rag')
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            docs?: KnowledgeDocRecord[];
            sessions?: ConversationSession[];
            qdrantConfigured?: boolean;
          } | null
        ) => {
          if (!active || !data) return;
          setDocs(data.docs ?? []);
          setSessions(data.sessions ?? []);
          setQdrantConfigured(Boolean(data.qdrantConfigured));
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleAddDoc = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/rag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upsert', title, category, content }),
      });
      if (res.ok) {
        setTitle('');
        setContent('');
        setFeedback('Documento guardado en MongoDB. Pulsa "Re-indexar en Qdrant" para actualizar los vectores.');
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReindex = async () => {
    setReindexing(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/rag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reindex' }),
      });
      const data = (await res.json()) as { indexedCount?: number; error?: string };
      if (res.ok) {
        setFeedback(`Qdrant actualizado: ${data.indexedCount ?? 0} fragmentos indexados.`);
      } else {
        setFeedback(data.error || 'No se pudo re-indexar Qdrant (verifica LLM_BASE_URL / GPU).');
      }
    } finally {
      setReindexing(false);
    }
  };

  const handleDeleteDoc = async (id: string) => {
    const res = await fetch(`/api/admin/rag?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) await loadData();
  };

  return (
    <div className="space-y-6">
      {/* Cabecera de acción Qdrant */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">Conocimiento RAG (Qdrant Cloud)</h2>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                qdrantConfigured
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              {qdrantConfigured ? 'Conectado' : 'Sin configurar'}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Edita los textos oficiales del negocio y sincronízalos con Qdrant sin usar terminal.
          </p>
        </div>

        <button
          type="button"
          disabled={reindexing}
          onClick={() => void handleReindex()}
          className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${reindexing ? 'animate-spin' : ''}`} />
          <span>{reindexing ? 'Vectorizando...' : 'Re-indexar en Qdrant'}</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-slate-900 border border-emerald-500/30 text-xs text-emerald-300">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Documentos + Formulario */}
        <div className="xl:col-span-2 space-y-4">
          <form
            onSubmit={handleAddDoc}
            className="p-5 rounded-2xl bg-slate-900 border border-white/10 space-y-3"
          >
            <p className="text-xs font-bold text-emerald-300 uppercase flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Añadir fragmento de conocimiento</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título (ej. Garantía y Soporte)"
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
              >
                <option value="servicios">Servicios</option>
                <option value="comercial">Comercial / Precios</option>
                <option value="demos">Demos</option>
                <option value="empresa">Empresa</option>
              </select>
            </div>
            <textarea
              rows={3}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Texto exacto que usará la IA para responder..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold text-white cursor-pointer"
            >
              {saving ? 'Guardando...' : 'Guardar Documento'}
            </button>
          </form>

          <div className="space-y-3">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="p-4 rounded-2xl bg-slate-900 border border-white/10 flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{doc.title}</h3>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">
                      {doc.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{doc.content}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteDoc(doc.id)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer shrink-0"
                  title="Eliminar documento"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Últimas Conversaciones */}
        <aside className="p-5 rounded-2xl bg-slate-900 border border-white/10 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <Bot className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Últimas Conversaciones</h3>
          </div>

          {sessions.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Aún no hay sesiones registradas en MongoDB.
            </p>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto">
              {sessions.map((s) => {
                const lastMsg = s.history[s.history.length - 1];
                return (
                  <div
                    key={s.session_key}
                    className="p-3 rounded-xl bg-slate-950 border border-white/10 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono text-emerald-300 flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />
                        {s.channel}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {s.state}
                      </span>
                    </div>
                    {s.draft_name && (
                      <p className="text-xs font-semibold text-white">{s.draft_name}</p>
                    )}
                    {lastMsg && (
                      <p className="text-xs text-slate-400 line-clamp-2">{lastMsg.content}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
