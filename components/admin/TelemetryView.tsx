'use client';

/**
 * ==============================================================================
 * Componente: components/admin/TelemetryView.tsx
 * ==============================================================================
 * Descripción:
 *  Visor de Telemetría y Logs en Tiempo Real para `/admin`. Permite auditar
 *  rastreos del mapa de Santiago, latencias, fallbacks del LLM y errores de API.
 * ==============================================================================
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Terminal, Trash2, XCircle } from 'lucide-react';
import { TelemetryLevel, TelemetryLogRecord, TelemetrySource } from '@/types/admin';

const LEVEL_STYLES: Record<TelemetryLevel, string> = {
  info: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  warn: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  error: 'bg-red-500/15 text-red-300 border-red-500/30',
};

export default function TelemetryView() {
  const [logs, setLogs] = useState<TelemetryLogRecord[]>([]);
  const [levelFilter, setLevelFilter] = useState<'all' | TelemetryLevel>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | TelemetrySource>('all');
  const [loading, setLoading] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (levelFilter !== 'all') params.set('level', levelFilter);
      if (sourceFilter !== 'all') params.set('source', sourceFilter);
      const res = await fetch(`/api/admin/telemetry?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as { logs?: TelemetryLogRecord[] };
        setLogs(data.logs ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [levelFilter, sourceFilter]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (levelFilter !== 'all') params.set('level', levelFilter);
    if (sourceFilter !== 'all') params.set('source', sourceFilter);

    fetch(`/api/admin/telemetry?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { logs?: TelemetryLogRecord[] } | null) => {
        if (active && data?.logs) setLogs(data.logs);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [levelFilter, sourceFilter]);

  const stats = useMemo(() => {
    const infoCount = logs.filter((l) => l.level === 'info').length;
    const warnCount = logs.filter((l) => l.level === 'warn').length;
    const errorCount = logs.filter((l) => l.level === 'error').length;
    return { total: logs.length, infoCount, warnCount, errorCount };
  }, [logs]);

  const handleClear = async () => {
    const res = await fetch('/api/admin/telemetry', { method: 'DELETE' });
    if (res.ok) setLogs([]);
  };

  return (
    <div className="space-y-6">
      {/* KPIs de Telemetría */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-white/10">
          <span className="text-xs uppercase font-bold text-slate-400">Eventos Registrados</span>
          <p className="text-2xl font-extrabold text-white mt-1">{stats.total}</p>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-white/10">
          <span className="text-xs uppercase font-bold text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Info / Éxito
          </span>
          <p className="text-2xl font-extrabold text-emerald-400 mt-1">{stats.infoCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-white/10">
          <span className="text-xs uppercase font-bold text-slate-400 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Advertencias
          </span>
          <p className="text-2xl font-extrabold text-amber-300 mt-1">{stats.warnCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-white/10">
          <span className="text-xs uppercase font-bold text-slate-400 flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5 text-red-400" /> Errores
          </span>
          <p className="text-2xl font-extrabold text-red-400 mt-1">{stats.errorCount}</p>
        </div>
      </div>

      {/* Filtros y Acciones */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as 'all' | TelemetryLevel)}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
          >
            <option value="all">Todos los niveles</option>
            <option value="info">Info</option>
            <option value="warn">Advertencias</option>
            <option value="error">Errores</option>
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | TelemetrySource)}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
          >
            <option value="all">Todos los módulos</option>
            <option value="prospector">Prospector Santiago</option>
            <option value="chat">Chat Web</option>
            <option value="booking">Reservas</option>
            <option value="rag">Qdrant RAG</option>
            <option value="whatsapp">WhatsApp</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadLogs()}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            onClick={() => void handleClear()}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Limpiar Logs</span>
          </button>
        </div>
      </div>

      {/* Consola de Logs */}
      <section className="rounded-2xl bg-slate-900 border border-white/10 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center gap-2 bg-slate-950/60">
          <Terminal className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-bold text-white">Registro de Eventos y Fallos</h2>
        </div>

        {logs.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400">
            No hay eventos de telemetría registrados con los filtros actuales.
          </p>
        ) : (
          <div className="divide-y divide-white/5 max-h-[540px] overflow-y-auto">
            {logs.map((log) => (
              <div key={log.id} className="p-4 space-y-1.5 hover:bg-slate-800/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                        LEVEL_STYLES[log.level]
                      }`}
                    >
                      {log.level}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono text-[11px]">
                      {log.source}
                    </span>
                    <span className="text-xs font-mono text-slate-400">{log.event}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500">
                    {typeof log.duration_ms === 'number' && (
                      <span className="text-emerald-400">{log.duration_ms}ms</span>
                    )}
                    <span>{new Date(log.created_at).toLocaleString('es-ES')}</span>
                  </div>
                </div>
                <p className="text-xs text-slate-200">{log.message}</p>
                {log.meta && (
                  <pre className="text-[10px] font-mono text-slate-400 bg-slate-950/80 p-2 rounded-lg overflow-x-auto">
                    {JSON.stringify(log.meta)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
