'use client';

/**
 * ==============================================================================
 * Componente: components/admin/ProspectorView.tsx
 * ==============================================================================
 * Descripción:
 *  Buscador geográfico de negocios en el área de Santiago de Compostela por
 *  sectores comerciales (OpenStreetMap Overpass), con mapa interactivo Leaflet,
 *  marcado persistente de pines y envío directo al CRM (`/api/leads`).
 * ==============================================================================
 */

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Globe,
  MapPin,
  Phone,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { ProspectBusiness, ProspectSector } from '@/types/admin';

const ProspectingMap = dynamic(() => import('@/components/admin/ProspectingMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[580px] rounded-2xl border border-white/10 bg-slate-950 flex items-center justify-center text-xs text-slate-400">
      Cargando mapa de Santiago de Compostela...
    </div>
  ),
});

const SECTORS: { id: ProspectSector; label: string }[] = [
  { id: 'restauracion', label: 'Hostelería & Restauración' },
  { id: 'salud_clinicas', label: 'Clínicas, Dentistas & Salud' },
  { id: 'wellness_estetica', label: 'Wellness, Estética & Gimnasios' },
  { id: 'inmobiliaria', label: 'Inmobiliarias' },
  { id: 'retail_comercio', label: 'Comercio Local & Retail' },
  { id: 'fruteria', label: 'Fruterías' },
  { id: 'formacion_academias', label: 'Academias & Formación' },
  { id: 'talleres_servicios', label: 'Talleres & Despachos' },
];

interface ProspectorViewProps {
  onLeadCreated: () => void;
}

const PROSPECTOR_STORAGE_KEY = 'agencialquimia_prospector_hot_state_v1';

interface HotProspectorState {
  sector: ProspectSector;
  radiusKm: number;
  llmPrompt: string;
  searchResults: ProspectBusiness[];
  selectedOsmId: string | null;
  onlyNoWebsite: boolean;
  onlyWithPhone: boolean;
  viewMode: 'all' | 'marked';
  feedback: string | null;
}

function readHotState(): Partial<HotProspectorState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(PROSPECTOR_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<HotProspectorState>) : {};
  } catch {
    return {};
  }
}

export default function ProspectorView({ onLeadCreated }: ProspectorViewProps) {
  const [initial] = useState<Partial<HotProspectorState>>(() => readHotState());
  const [sector, setSector] = useState<ProspectSector>(initial.sector ?? 'salud_clinicas');
  const [radiusKm, setRadiusKm] = useState(initial.radiusKm ?? 4);
  const [llmPrompt, setLlmPrompt] = useState(initial.llmPrompt ?? '');
  const [searchResults, setSearchResults] = useState<ProspectBusiness[]>(initial.searchResults ?? []);
  const [savedPins, setSavedPins] = useState<ProspectBusiness[]>([]);
  const [selectedOsmId, setSelectedOsmId] = useState<string | null>(initial.selectedOsmId ?? null);

  const [onlyNoWebsite, setOnlyNoWebsite] = useState(initial.onlyNoWebsite ?? false);
  const [onlyWithPhone, setOnlyWithPhone] = useState(initial.onlyWithPhone ?? false);
  const [viewMode, setViewMode] = useState<'all' | 'marked'>(initial.viewMode ?? 'all');

  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(initial.feedback ?? null);

  // Persistir en caliente en sessionStorage para no perder la búsqueda al cambiar de pestaña
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const payload: HotProspectorState = {
        sector,
        radiusKm,
        llmPrompt,
        searchResults,
        selectedOsmId,
        onlyNoWebsite,
        onlyWithPhone,
        viewMode,
        feedback,
      };
      window.sessionStorage.setItem(PROSPECTOR_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
  }, [
    sector,
    radiusKm,
    llmPrompt,
    searchResults,
    selectedOsmId,
    onlyNoWebsite,
    onlyWithPhone,
    viewMode,
    feedback,
  ]);

  const loadPins = useCallback(async () => {
    const res = await fetch('/api/admin/prospecting/pins');
    if (res.ok) {
      const data = (await res.json()) as { pins?: ProspectBusiness[] };
      setSavedPins(data.pins ?? []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/prospecting/pins')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { pins?: ProspectBusiness[] } | null) => {
        if (active && data?.pins) setSavedPins(data.pins);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = async () => {
    setSearching(true);
    setErrorMsg(null);
    setFeedback(null);
    setViewMode('all');
    try {
      const res = await fetch('/api/admin/prospecting/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sector,
          radiusKm,
          prompt: llmPrompt,
        }),
      });
      const data = (await res.json()) as {
        businesses?: ProspectBusiness[];
        interpreted?: { sector: ProspectSector; usedLlm: boolean; explanation?: string };
        dataSource?: 'google_places' | 'openstreetmap';
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error || 'Error buscando negocios.');
        return;
      }
      if (data.interpreted?.sector) {
        setSector(data.interpreted.sector);
      }
      const list = data.businesses ?? [];
      setSearchResults(list);
      setSelectedOsmId(list[0]?.osm_id ?? null);
      const sourceLabel = data.dataSource === 'google_places' ? 'Google Places' : 'OpenStreetMap';
      const llmLabel = data.interpreted?.usedLlm ? 'LLM activo' : 'Modo local';
      setFeedback(
        `${data.interpreted?.explanation || 'Rastreo completado.'} (${sourceLabel} · ${llmLabel} · ${list.length} resultados)`
      );
    } catch {
      setErrorMsg('Error de conexión con el servicio de mapas.');
    } finally {
      setSearching(false);
    }
  };

  // Combinar resultados de búsqueda con pines guardados para mantener estado `marked`
  const mergedBusinesses = useMemo(() => {
    const pinMap = new Map(savedPins.map((p) => [p.osm_id, p]));
    const sourceList = viewMode === 'marked' ? savedPins : searchResults;

    return sourceList
      .map((b) => {
        const saved = pinMap.get(b.osm_id);
        return saved ? { ...b, marked: true, sent_to_crm: saved.sent_to_crm } : b;
      })
      .filter((b) => {
        if (onlyNoWebsite && b.website) return false;
        if (onlyWithPhone && !b.phone) return false;
        return true;
      });
  }, [viewMode, savedPins, searchResults, onlyNoWebsite, onlyWithPhone]);

  const selectedBiz = useMemo(
    () => mergedBusinesses.find((b) => b.osm_id === selectedOsmId) ?? mergedBusinesses[0] ?? null,
    [mergedBusinesses, selectedOsmId]
  );

  const handleToggleMark = async (biz: ProspectBusiness) => {
    setFeedback(null);
    if (biz.marked) {
      const res = await fetch(
        `/api/admin/prospecting/pins?osm_id=${encodeURIComponent(biz.osm_id)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        await loadPins();
        setFeedback(`"${biz.name}" desmarcado del mapa.`);
      }
    } else {
      const res = await fetch('/api/admin/prospecting/pins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(biz),
      });
      if (res.ok) {
        await loadPins();
        setFeedback(`"${biz.name}" marcado en el mapa y guardado.`);
      }
    }
  };

  const handleSendToCrm = async (biz: ProspectBusiness) => {
    setFeedback(null);
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: biz.name,
        whatsapp: biz.phone || '000000000',
        email: 'pendiente@captacion.local',
        sector: SECTORS.find((s) => s.id === biz.sector)?.label || biz.sector,
        utm_source: 'prospector_santiago',
      }),
    });

    if (res.ok) {
      await fetch('/api/admin/prospecting/pins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...biz, marked: true, sent_to_crm: true }),
      });
      await loadPins();
      onLeadCreated();
      setFeedback(`"${biz.name}" marcado y añadido al CRM de Prospectos.`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Barra unificada de Rastreo Inteligente con LLM en Santiago de Compostela */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-white/10 space-y-4">
        <div>
          <label className="text-[11px] text-slate-400 block mb-1 uppercase font-bold">
            Instrucción para el LLM (opcional si eliges sector abajo)
          </label>
          <input
            type="text"
            value={llmPrompt}
            onChange={(e) => setLlmPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSearch();
            }}
            placeholder="Ej: 'clínicas dentales sin web en el Ensanche' o deja vacío para usar el sector seleccionado"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-emerald-500/30 text-xs text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <label className="text-[11px] text-slate-400 block mb-1 uppercase font-bold">
              Sector Comercial (Santiago de Compostela)
            </label>
            <select
              value={sector}
              onChange={(e) => setSector(e.target.value as ProspectSector)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            >
              {SECTORS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1 uppercase font-bold">
              Radio desde el centro
            </label>
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            >
              <option value={2}>2 km (Centro)</option>
              <option value={4}>4 km (Santiago urbano)</option>
              <option value={8}>8 km (Comarca)</option>
              <option value={12}>12 km (Área extendida)</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              disabled={searching}
              onClick={() => void handleSearch()}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{searching ? 'Rastreando...' : 'Rastrear con LLM'}</span>
            </button>
          </div>
        </div>

        {/* Filtros rápidos y leyenda */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyNoWebsite}
                onChange={(e) => setOnlyNoWebsite(e.target.checked)}
              />
              <span>Sin web registrada</span>
            </label>
            <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyWithPhone}
                onChange={(e) => setOnlyWithPhone(e.target.checked)}
              />
              <span>Con teléfono</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`px-3 py-1 rounded-lg border cursor-pointer ${
                viewMode === 'all'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-950 border-white/10 text-slate-400'
              }`}
            >
              Resultados ({searchResults.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('marked')}
              className={`px-3 py-1 rounded-lg border cursor-pointer ${
                viewMode === 'marked'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-slate-950 border-white/10 text-slate-400'
              }`}
            >
              Marcados ({savedPins.length})
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/30 text-xs text-red-300">
          {errorMsg}
        </div>
      )}
      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-xs text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Mapa + Lista lateral */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          <ProspectingMap
            businesses={mergedBusinesses}
            selectedOsmId={selectedBiz?.osm_id ?? null}
            radiusKm={radiusKm}
            onSelect={(biz) => setSelectedOsmId(biz.osm_id)}
          />
        </div>

        {/* Lista de Negocios */}
        <aside className="p-4 rounded-2xl bg-slate-900 border border-white/10 flex flex-col h-[580px]">
          <div className="pb-3 mb-3 border-b border-white/10 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Negocios ({mergedBusinesses.length})
            </h3>
            <span className="text-[11px] text-slate-400">
              🟢 Resultado · 🟡 Marcado
            </span>
          </div>

          {mergedBusinesses.length === 0 ? (
            <p className="text-xs text-slate-400 text-center my-auto px-4">
              Selecciona un sector comercial y pulsa <strong>Buscar Negocios</strong> para explorar el mapa de Santiago de Compostela.
            </p>
          ) : (
            <div className="space-y-2 overflow-y-auto flex-1 pr-1">
              {mergedBusinesses.map((biz) => {
                const isSelected = selectedBiz?.osm_id === biz.osm_id;
                return (
                  <button
                    key={biz.osm_id}
                    type="button"
                    onClick={() => setSelectedOsmId(biz.osm_id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/15 border-emerald-500/40'
                        : 'bg-slate-950/70 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-xs text-white">{biz.name}</span>
                      {biz.marked && <Bookmark className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">{biz.address}</p>
                    {biz.ai_opportunity && (
                      <p className="text-[10px] text-emerald-300 mt-1 truncate">{biz.ai_opportunity}</p>
                    )}
                    <div className="flex items-center gap-2 mt-1.5 text-[10px]">
                      {typeof biz.distance_km === 'number' && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">
                          {biz.distance_km} km
                        </span>
                      )}
                      {!biz.website && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-semibold">
                          Sin web
                        </span>
                      )}
                      {biz.phone && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                          {biz.phone}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      {/* Tarjeta de acción a todo lo ancho con botones al lateral derecho */}
      {selectedBiz && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-white">{selectedBiz.name}</h3>
              <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">
                {selectedBiz.category_label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                {selectedBiz.address}
              </span>
              {selectedBiz.phone && (
                <span className="flex items-center gap-1 font-mono">
                  <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  {selectedBiz.phone}
                </span>
              )}
              {selectedBiz.website ? (
                <a
                  href={
                    selectedBiz.website.startsWith('http')
                      ? selectedBiz.website
                      : `https://${selectedBiz.website}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-emerald-300 hover:underline"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Ver web</span>
                </a>
              ) : (
                <span className="text-amber-300 font-semibold">Sin web registrada</span>
              )}
              {typeof selectedBiz.rating === 'number' && (
                <span className="text-amber-300 font-semibold">
                  ★ {selectedBiz.rating} ({selectedBiz.reviews_count ?? 0})
                </span>
              )}
              {selectedBiz.google_maps_url && (
                <a
                  href={selectedBiz.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-amber-300 hover:underline font-semibold"
                >
                  <span>Ficha Google Maps</span>
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleToggleMark(selectedBiz)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                selectedBiz.marked
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-slate-800 border-white/10 text-white hover:bg-slate-700'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{selectedBiz.marked ? 'Marcado en mapa' : 'Marcar en mapa'}</span>
            </button>

            {selectedBiz.sent_to_crm ? (
              <span className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>En CRM</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void handleSendToCrm(selectedBiz)}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Enviar al CRM</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
