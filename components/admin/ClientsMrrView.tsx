'use client';

/**
 * ==============================================================================
 * Componente: components/admin/ClientsMrrView.tsx
 * ==============================================================================
 * Descripción:
 *  Gestión de Cartera de Clientes Activos, Checklist de Onboarding por proyecto
 *  y Control Financiero de MRR / ARR / Setups para `/admin`.
 * ==============================================================================
 */

import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  CheckSquare,
  DollarSign,
  ExternalLink,
  Plus,
  Square,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { ClientPlan, ClientRecord, ClientStatus } from '@/types/admin';

interface FinancialSummary {
  activeCount: number;
  totalMrr: number;
  projectedArr: number;
  totalSetupPaid: number;
}

const PLAN_DEFAULTS: Record<ClientPlan, { setup: number; mrr: number }> = {
  Esencial: { setup: 800, mrr: 97 },
  Operacional: { setup: 1800, mrr: 197 },
  Ecosistema: { setup: 3500, mrr: 397 },
};

export default function ClientsMrrView() {
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [summary, setSummary] = useState<FinancialSummary>({
    activeCount: 0,
    totalMrr: 0,
    projectedArr: 0,
    totalSetupPaid: 0,
  });
  const [showForm, setShowForm] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [domain, setDomain] = useState('');
  const [plan, setPlan] = useState<ClientPlan>('Operacional');
  const [saving, setSaving] = useState(false);

  const loadClients = useCallback(async () => {
    const res = await fetch('/api/admin/clients');
    if (!res.ok) return;
    const data = (await res.json()) as {
      clients?: ClientRecord[];
      summary?: FinancialSummary;
    };
    setClients(data.clients ?? []);
    if (data.summary) setSummary(data.summary);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/clients')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { clients?: ClientRecord[]; summary?: FinancialSummary } | null) => {
        if (!active || !data) return;
        setClients(data.clients ?? []);
        if (data.summary) setSummary(data.summary);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleCreateClient = async (e: FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactName.trim()) return;
    setSaving(true);
    try {
      const defaults = PLAN_DEFAULTS[plan];
      const res = await fetch('/api/admin/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName,
          contact_name: contactName,
          whatsapp,
          domain,
          plan,
          setup_paid: defaults.setup,
          mrr_amount: defaults.mrr,
        }),
      });
      if (res.ok) {
        setShowForm(false);
        setCompanyName('');
        setContactName('');
        setWhatsapp('');
        setDomain('');
        await loadClients();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleOnboarding = async (client: ClientRecord, stepKey: string) => {
    const nextSteps = client.onboarding_steps.map((s) =>
      s.key === stepKey ? { ...s, done: !s.done } : s
    );
    const res = await fetch('/api/admin/clients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: client.id, onboarding_steps: nextSteps }),
    });
    if (res.ok) await loadClients();
  };

  const handleStatusChange = async (id: string, status: ClientStatus) => {
    const res = await fetch('/api/admin/clients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) await loadClients();
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/clients?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) await loadClients();
  };

  return (
    <div className="space-y-6">
      {/* KPIs Financieros */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-emerald-500/30">
          <div className="flex items-center justify-between text-slate-400 text-xs uppercase font-bold">
            <span>MRR Activo</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-400 mt-1">
            {summary.totalMrr.toLocaleString('es-ES')}€
            <span className="text-xs text-slate-400 font-normal"> /mes</span>
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-white/10">
          <div className="flex items-center justify-between text-slate-400 text-xs uppercase font-bold">
            <span>ARR Proyectado</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-1">
            {summary.projectedArr.toLocaleString('es-ES')}€
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-white/10">
          <div className="flex items-center justify-between text-slate-400 text-xs uppercase font-bold">
            <span>Setups Totales</span>
            <DollarSign className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-1">
            {summary.totalSetupPaid.toLocaleString('es-ES')}€
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-white/10">
          <div className="flex items-center justify-between text-slate-400 text-xs uppercase font-bold">
            <span>Clientes Activos</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-1">{summary.activeCount}</p>
        </div>
      </div>

      {/* Cabecera y botón alta manual */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Cartera de Clientes y Onboarding</h2>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Cliente</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreateClient}
          className="p-5 rounded-2xl bg-slate-900 border border-emerald-500/30 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            type="text"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Empresa / Negocio"
            className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
          />
          <input
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Persona de contacto"
            className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
          />
          <input
            type="text"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="WhatsApp (opcional)"
            className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
          />
          <input
            type="text"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="Dominio (ej. kinekids.store)"
            className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
          />
          <div className="flex gap-2">
            <select
              value={plan}
              onChange={(e) => setPlan(e.target.value as ClientPlan)}
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            >
              <option value="Esencial">Esencial (97€)</option>
              <option value="Operacional">Operacional (197€)</option>
              <option value="Ecosistema">Ecosistema (397€)</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              {saving ? '...' : 'Crear'}
            </button>
          </div>
        </form>
      )}

      {/* Tarjetas de Clientes */}
      {clients.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-900 border border-white/10 text-center text-sm text-slate-400">
          Todavía no hay clientes en cartera. Convierte un lead desde <strong>Prospectos</strong> o crea uno nuevo arriba.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {clients.map((client) => {
            const doneCount = client.onboarding_steps.filter((s) => s.done).length;
            const totalSteps = client.onboarding_steps.length;
            return (
              <div
                key={client.id}
                className="p-6 rounded-2xl bg-slate-900 border border-white/10 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-white">{client.company_name}</h3>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[11px] font-bold">
                        {client.plan} · {client.mrr_amount}€/mes
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {client.contact_name}
                      {client.domain && (
                        <>
                          {' · '}
                          <a
                            href={client.domain.startsWith('http') ? client.domain : `https://${client.domain}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-300 hover:underline inline-flex items-center gap-1"
                          >
                            <span>{client.domain}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={client.status}
                      onChange={(e) =>
                        void handleStatusChange(client.id, e.target.value as ClientStatus)
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-white/10 text-xs text-slate-200 cursor-pointer"
                    >
                      <option value="activo">Activo</option>
                      <option value="pausado">Pausado</option>
                      <option value="baja">Baja</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleDelete(client.id)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
                      title="Eliminar cliente"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Checklist de Onboarding */}
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-semibold">Checklist de Onboarding</span>
                    <span className="font-mono text-emerald-400">
                      {doneCount}/{totalSteps}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {client.onboarding_steps.map((step) => (
                      <button
                        key={step.key}
                        type="button"
                        onClick={() => void handleToggleOnboarding(client, step.key)}
                        className="w-full flex items-center gap-2 text-left text-xs py-1 px-2 rounded-lg hover:bg-slate-800/60 cursor-pointer"
                      >
                        {step.done ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <span className={step.done ? 'line-through text-slate-500' : 'text-slate-200'}>
                          {step.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
