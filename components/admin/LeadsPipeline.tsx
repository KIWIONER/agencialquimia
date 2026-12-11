'use client';

/**
 * ==============================================================================
 * Componente: components/admin/LeadsPipeline.tsx
 * ==============================================================================
 * Descripción:
 *  Módulo CRM y Pipeline Comercial para el panel `/admin`. Permite filtrar
 *  prospectos por etapa, editar su ficha 360° (dolor, stack, notas, Setup €,
 *  MRR €) y convertir un lead en Cliente Activo con un clic.
 * ==============================================================================
 */

import { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Mail,
  Phone,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { LeadPipelineStage, LeadRecord } from '@/types/admin';

const STAGE_META: Record<LeadPipelineStage, { label: string; badge: string }> = {
  nuevo_lead: {
    label: 'Nuevo Lead',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  consultoria_agendada: {
    label: 'Consultoría Agendada',
    badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  diagnostico_hecho: {
    label: 'Diagnóstico Hecho',
    badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  },
  propuesta_enviada: {
    label: 'Propuesta Enviada',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  },
  cliente_activo: {
    label: 'Cliente Activo',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  descartado: {
    label: 'Descartado',
    badge: 'bg-slate-800 text-slate-400 border-slate-700',
  },
};

interface LeadsPipelineProps {
  leads: LeadRecord[];
  onRefresh: () => Promise<void>;
  onConvertedToClient: () => void;
}

export default function LeadsPipeline({
  leads,
  onRefresh,
  onConvertedToClient,
}: LeadsPipelineProps) {
  const [stageFilter, setStageFilter] = useState<'all' | LeadPipelineStage>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedId) ?? leads[0] ?? null,
    [leads, selectedId]
  );

  // Estado editable de la ficha 360°
  const [draftSetup, setDraftSetup] = useState<string>('');
  const [draftMrr, setDraftMrr] = useState<string>('');
  const [draftStack, setDraftStack] = useState<string>('');
  const [draftPain, setDraftPain] = useState<string>('');
  const [draftNotes, setDraftNotes] = useState<string>('');
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);

  const openLeadDetail = (lead: LeadRecord) => {
    setSelectedId(lead.id);
    setEditingLeadId(lead.id);
    setDraftSetup(String(lead.estimated_setup));
    setDraftMrr(String(lead.estimated_mrr));
    setDraftStack(lead.current_stack);
    setDraftPain(lead.pain_point);
    setDraftNotes(lead.notes);
  };

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((l) => {
      if (stageFilter !== 'all' && l.pipeline_stage !== stageFilter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.sector.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.whatsapp.includes(q)
      );
    });
  }, [leads, stageFilter, query]);

  const pipelineStats = useMemo(() => {
    const openLeads = leads.filter(
      (l) => l.pipeline_stage !== 'descartado' && l.pipeline_stage !== 'cliente_activo'
    );
    const totalSetup = openLeads.reduce((acc, l) => acc + (l.estimated_setup || 0), 0);
    const totalMrr = openLeads.reduce((acc, l) => acc + (l.estimated_mrr || 0), 0);
    return { openCount: openLeads.length, totalSetup, totalMrr };
  }, [leads]);

  const handleStageChange = async (id: string, stage: LeadPipelineStage) => {
    const res = await fetch('/api/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, pipeline_stage: stage }),
    });
    if (res.ok) await onRefresh();
  };

  const handleSaveDetails = async () => {
    if (!selectedLead) return;
    setSaving(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedLead.id,
          estimated_setup: Number(draftSetup) || 0,
          estimated_mrr: Number(draftMrr) || 0,
          current_stack: draftStack,
          pain_point: draftPain,
          notes: draftNotes,
        }),
      });
      if (res.ok) await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLead = async (id: string) => {
    const res = await fetch(`/api/leads?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      if (selectedId === id) setSelectedId(null);
      await onRefresh();
    }
  };

  const handleConvertToClient = async (lead: LeadRecord) => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_id: lead.id,
          company_name: lead.name,
          contact_name: lead.name,
          whatsapp: lead.whatsapp,
          email: lead.email,
          sector: lead.sector,
          plan: lead.estimated_mrr >= 350 ? 'Ecosistema' : lead.estimated_mrr >= 180 ? 'Operacional' : 'Esencial',
          setup_paid: lead.estimated_setup || 1800,
          mrr_amount: lead.estimated_mrr || 197,
          notes: lead.notes || lead.pain_point,
        }),
      });
      if (res.ok) {
        await handleStageChange(lead.id, 'cliente_activo');
        onConvertedToClient();
      }
    } finally {
      setSaving(false);
    }
  };

  const activeDetails = editingLeadId === selectedLead?.id ? {
    setup: draftSetup,
    mrr: draftMrr,
    stack: draftStack,
    pain: draftPain,
    notes: draftNotes,
  } : {
    setup: String(selectedLead?.estimated_setup ?? 1800),
    mrr: String(selectedLead?.estimated_mrr ?? 197),
    stack: selectedLead?.current_stack ?? '',
    pain: selectedLead?.pain_point ?? '',
    notes: selectedLead?.notes ?? '',
  };

  return (
    <div className="space-y-6">
      {/* KPIs del Pipeline Comercial */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-white/10">
          <span className="text-xs uppercase font-bold tracking-wider text-slate-400">
            Oportunidades Abiertas
          </span>
          <p className="text-3xl font-extrabold text-white mt-1">{pipelineStats.openCount}</p>
        </div>
        <div className="p-5 rounded-2xl bg-slate-900 border border-white/10">
          <span className="text-xs uppercase font-bold tracking-wider text-slate-400">
            Setup Potencial en Pipeline
          </span>
          <p className="text-3xl font-extrabold text-emerald-400 mt-1">
            {pipelineStats.totalSetup.toLocaleString('es-ES')}€
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-slate-900 border border-white/10">
          <span className="text-xs uppercase font-bold tracking-wider text-slate-400">
            MRR Potencial en Pipeline
          </span>
          <p className="text-3xl font-extrabold text-white mt-1">
            {pipelineStats.totalMrr.toLocaleString('es-ES')}€
            <span className="text-xs text-slate-400 font-normal"> /mes</span>
          </p>
        </div>
      </div>

      {/* Barra de filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              stageFilter === 'all'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
            }`}
          >
            Todos ({leads.length})
          </button>
          {(Object.keys(STAGE_META) as LeadPipelineStage[]).map((stage) => (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(stage)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                stageFilter === stage
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              {STAGE_META[stage].label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar lead o sector..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Lista + Ficha 360° */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-2xl bg-slate-900 border border-white/10 overflow-hidden">
          {filteredLeads.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">
              No hay prospectos en esta vista.
            </p>
          ) : (
            <div className="divide-y divide-white/5">
              {filteredLeads.map((lead) => {
                const isSelected = selectedLead?.id === lead.id;
                return (
                  <div
                    key={lead.id}
                    onClick={() => openLeadDetail(lead)}
                    className={`p-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer transition-colors ${
                      isSelected ? 'bg-emerald-500/10' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">{lead.name}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {lead.sector}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono">
                        <span>+{lead.whatsapp}</span>
                        <span>{lead.email}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right text-xs">
                        <p className="font-bold text-emerald-400">{lead.estimated_setup}€ setup</p>
                        <p className="text-slate-400">{lead.estimated_mrr}€/mes</p>
                      </div>
                      <select
                        value={lead.pipeline_stage}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          void handleStageChange(lead.id, e.target.value as LeadPipelineStage)
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          STAGE_META[lead.pipeline_stage].badge
                        }`}
                      >
                        {(Object.keys(STAGE_META) as LeadPipelineStage[]).map((st) => (
                          <option key={st} value={st} className="bg-slate-900 text-white">
                            {STAGE_META[st].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Ficha 360° */}
        <aside className="p-6 rounded-2xl bg-slate-900 border border-white/10 space-y-4">
          {!selectedLead ? (
            <p className="text-sm text-slate-400 text-center py-8">
              Selecciona un prospecto para ver su ficha 360°.
            </p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10">
                <div>
                  <span className="text-xs font-mono text-emerald-400 uppercase">Ficha 360°</span>
                  <h3 className="text-lg font-bold text-white">{selectedLead.name}</h3>
                  <p className="text-xs text-slate-400">{selectedLead.sector}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteLead(selectedLead.id)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
                  title="Eliminar lead"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  <a
                    href={`https://wa.me/${selectedLead.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono hover:text-emerald-300"
                  >
                    +{selectedLead.whatsapp}
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{selectedLead.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Origen: {selectedLead.utm_source}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Setup (€)</label>
                  <input
                    type="number"
                    value={activeDetails.setup}
                    onChange={(e) => {
                      if (editingLeadId !== selectedLead.id) openLeadDetail(selectedLead);
                      setDraftSetup(e.target.value);
                    }}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">MRR (€/mes)</label>
                  <input
                    type="number"
                    value={activeDetails.mrr}
                    onChange={(e) => {
                      if (editingLeadId !== selectedLead.id) openLeadDetail(selectedLead);
                      setDraftMrr(e.target.value);
                    }}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Stack Actual</label>
                <input
                  type="text"
                  value={activeDetails.stack}
                  placeholder="Ej. WordPress, Excel, WhatsApp manual..."
                  onChange={(e) => {
                    if (editingLeadId !== selectedLead.id) openLeadDetail(selectedLead);
                    setDraftStack(e.target.value);
                  }}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Cuello de botella / Dolor</label>
                <input
                  type="text"
                  value={activeDetails.pain}
                  placeholder="Ej. Pierden citas fuera de horario..."
                  onChange={(e) => {
                    if (editingLeadId !== selectedLead.id) openLeadDetail(selectedLead);
                    setDraftPain(e.target.value);
                  }}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Notas de Diagnóstico</label>
                <textarea
                  rows={3}
                  value={activeDetails.notes}
                  placeholder="Resumen de la llamada o propuesta..."
                  onChange={(e) => {
                    if (editingLeadId !== selectedLead.id) openLeadDetail(selectedLead);
                    setDraftNotes(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-xs text-white"
                />
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveDetails()}
                  className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{saving ? 'Guardando...' : 'Guardar Ficha'}</span>
                </button>

                {selectedLead.pipeline_stage !== 'cliente_activo' ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleConvertToClient(selectedLead)}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Convertir a Cliente Activo</span>
                  </button>
                ) : (
                  <div className="py-2 px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Ya convertido en Cliente Activo</span>
                  </div>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
