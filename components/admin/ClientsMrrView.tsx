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
  Copy,
  Check,
  DollarSign,
  ExternalLink,
  GitBranch,
  Plus,
  Square,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { ClientPlan, ClientRecord, ClientStatus, ProjectActionLine } from '@/types/admin';
import { SERVICES_CATALOG } from '@/lib/content/servicios';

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
  const [githubRepo, setGithubRepo] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [plan, setPlan] = useState<ClientPlan>('Operacional');
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newActionText, setNewActionText] = useState<Record<string, string>>({});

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
          github_repo: githubRepo,
          active_services: selectedServices,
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
        setGithubRepo('');
        setSelectedServices([]);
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

  const handleToggleService = async (client: ClientRecord, slug: string) => {
    const current = client.active_services ?? [];
    const nextServices = current.includes(slug)
      ? current.filter((s) => s !== slug)
      : [...current, slug];
    const res = await fetch('/api/admin/clients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: client.id, active_services: nextServices }),
    });
    if (res.ok) await loadClients();
  };

  const handleAddActionLine = async (client: ClientRecord) => {
    const title = (newActionText[client.id] ?? '').trim();
    if (!title) return;
    const nextLines: ProjectActionLine[] = [
      ...(client.action_lines ?? []),
      { id: `${Date.now()}`, title, done: false },
    ];
    const res = await fetch('/api/admin/clients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: client.id, action_lines: nextLines }),
    });
    if (res.ok) {
      setNewActionText((prev) => ({ ...prev, [client.id]: '' }));
      await loadClients();
    }
  };

  const handleToggleActionLine = async (client: ClientRecord, actionId: string) => {
    const nextLines = (client.action_lines ?? []).map((a) =>
      a.id === actionId ? { ...a, done: !a.done } : a
    );
    const res = await fetch('/api/admin/clients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: client.id, action_lines: nextLines }),
    });
    if (res.ok) await loadClients();
  };

  const handleCopyContextJson = async (client: ClientRecord) => {
    const contextPayload = {
      clientId: client.id,
      companyName: client.company_name,
      contactName: client.contact_name,
      domain: client.domain,
      githubRepo: client.github_repo || '',
      plan: client.plan,
      status: client.status,
      activeServices: (client.active_services ?? []).map((slug) => {
        const svc = SERVICES_CATALOG.find((s) => s.slug === slug);
        return { slug, title: svc?.shortTitle ?? slug };
      }),
      actionLines: client.action_lines ?? [],
      updatedAt: client.updated_at,
    };
    await navigator.clipboard.writeText(JSON.stringify(contextPayload, null, 2));
    setCopiedId(client.id);
    setTimeout(() => setCopiedId(null), 2000);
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
          className="p-5 rounded-2xl bg-slate-900 border border-emerald-500/30 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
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
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="Dominio (ej. kinekids.store)"
              className="px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            <input
              type="text"
              value={githubRepo}
              onChange={(e) => setGithubRepo(e.target.value)}
              placeholder="Repo GitHub (ej. KIWIONER/kinekids)"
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
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-slate-400">Servicios contratados:</span>
            {SERVICES_CATALOG.map((svc) => {
              const active = selectedServices.includes(svc.slug);
              return (
                <button
                  key={svc.slug}
                  type="button"
                  onClick={() =>
                    setSelectedServices((prev) =>
                      prev.includes(svc.slug)
                        ? prev.filter((s) => s !== svc.slug)
                        : [...prev, svc.slug]
                    )
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                    active
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-950 text-slate-400 border-white/10 hover:text-white'
                  }`}
                >
                  {svc.shortTitle}
                </button>
              );
            })}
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
                      {client.github_repo && (
                        <>
                          {' · '}
                          <a
                            href={
                              client.github_repo.startsWith('http')
                                ? client.github_repo
                                : `https://github.com/${client.github_repo}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-300 hover:text-emerald-300 inline-flex items-center gap-1"
                          >
                            <GitBranch className="w-3 h-3" />
                            <span>{client.github_repo}</span>
                          </a>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyContextJson(client)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      title="Copiar .agencialquimia/project-context.json"
                    >
                      {copiedId === client.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Contexto JSON</span>
                        </>
                      )}
                    </button>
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

                {/* Servicios Activos (Catálogo AgenciAlquimia) */}
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <span className="text-xs text-slate-300 font-semibold block">
                    Servicios Activos en esta Web
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SERVICES_CATALOG.map((svc) => {
                      const active = (client.active_services ?? []).includes(svc.slug);
                      return (
                        <button
                          key={svc.slug}
                          type="button"
                          onClick={() => void handleToggleService(client, svc.slug)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              : 'bg-slate-950 text-slate-400 border-white/10 hover:text-white'
                          }`}
                        >
                          {active ? `✓ ${svc.shortTitle}` : svc.shortTitle}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Líneas de Actuación del Proyecto */}
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <span className="text-xs text-slate-300 font-semibold block">
                    Líneas de Actuación
                  </span>
                  <div className="space-y-1">
                    {(client.action_lines ?? []).map((action) => (
                      <button
                        key={action.id}
                        type="button"
                        onClick={() => void handleToggleActionLine(client, action.id)}
                        className="w-full flex items-center gap-2 text-left text-xs py-1 px-2 rounded-lg hover:bg-slate-800/60 cursor-pointer"
                      >
                        {action.done ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <span className={action.done ? 'line-through text-slate-500' : 'text-slate-200'}>
                          {action.title}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newActionText[client.id] ?? ''}
                      onChange={(e) =>
                        setNewActionText((prev) => ({ ...prev, [client.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleAddActionLine(client);
                        }
                      }}
                      placeholder="Nueva línea de actuación (ej. Activar JsonLd)..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAddActionLine(client)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 text-xs font-bold cursor-pointer"
                    >
                      Añadir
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
