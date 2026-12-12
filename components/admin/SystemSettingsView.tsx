'use client';

/**
 * ==============================================================================
 * Componente: components/admin/SystemSettingsView.tsx
 * ==============================================================================
 * Descripción:
 *  Centro de Control Técnico para `/admin`: semáforo de salud de servicios
 *  (MongoDB, Qdrant, LLM, WhatsApp) e interruptor maestro del Chat Web sin
 *  necesidad de redeploy.
 * ==============================================================================
 */

import { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, Power, RefreshCw, XCircle } from 'lucide-react';
import { SystemSettingsRecord } from '@/types/admin';

interface ServiceStatus {
  name: string;
  ok: boolean;
  detail: string;
  latencyMs?: number;
}

export default function SystemSettingsView() {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [checking, setChecking] = useState(false);
  const [settings, setSettings] = useState<SystemSettingsRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const runHealthCheck = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch('/api/admin/health');
      if (res.ok) {
        const data = (await res.json()) as { services?: ServiceStatus[] };
        setServices(data.services ?? []);
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/admin/health').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/admin/settings').then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([healthData, settingsData]) => {
        if (!active) return;
        if (healthData?.services) setServices(healthData.services);
        if (settingsData?.settings) setSettings(settingsData.settings);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handleToggleChat = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_enabled: !settings.chat_enabled,
          maintenance_message: settings.maintenance_message,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { settings: SystemSettingsRecord };
        setSettings(data.settings);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMessage = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_enabled: settings.chat_enabled,
          maintenance_message: settings.maintenance_message,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { settings: SystemSettingsRecord };
        setSettings(data.settings);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Semáforo de Integraciones */}
      <section className="p-6 rounded-2xl bg-slate-900 border border-white/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">Estado de Integraciones en Vivo</h2>
          </div>
          <button
            type="button"
            disabled={checking}
            onClick={() => void runHealthCheck()}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-white flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>Comprobar Salud</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {services.map((svc) => (
            <div
              key={svc.name}
              className="p-4 rounded-xl bg-slate-950 border border-white/10 flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {svc.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  )}
                  <h3 className="text-sm font-bold text-white">{svc.name}</h3>
                </div>
                <p className="text-xs text-slate-400">{svc.detail}</p>
              </div>
              {typeof svc.latencyMs === 'number' && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900 text-emerald-300">
                  {svc.latencyMs}ms
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Interruptor Maestro del Chat Web */}
      {settings ? (
        <section className="p-6 rounded-2xl bg-slate-900 border border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Power className="w-5 h-5 text-emerald-400" />
                <h2 className="text-lg font-bold text-white">Interruptor del Agente Chat Web</h2>
              </div>
              <p className="text-xs text-slate-400">
                Activa o bloquea el icono flotante del chat en la web pública sin hacer redeploy.
              </p>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleToggleChat()}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs cursor-pointer transition-colors ${
                settings.chat_enabled
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30'
              }`}
            >
              {settings.chat_enabled ? 'Chat Activo (Clic para Pausar)' : 'Chat Bloqueado (Clic para Activar)'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <input
              type="text"
              value={settings.maintenance_message}
              onChange={(e) =>
                setSettings({ ...settings, maintenance_message: e.target.value })
              }
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
              placeholder="Tooltip cuando el chat está bloqueado..."
            />
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveMessage()}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold text-white cursor-pointer"
            >
              Guardar Mensaje
            </button>
          </div>
        </section>
      ) : (
        <section className="p-6 rounded-2xl bg-slate-900 border border-amber-500/30 text-amber-200 text-xs flex items-center justify-between gap-4">
          <span>
            No se pudo cargar el interruptor del Chat Web porque falló la conexión con la base de datos. Revisa el estado de MongoDB Atlas arriba y pulsa &quot;Comprobar Salud&quot;.
          </span>
        </section>
      )}
    </div>
  );
}
