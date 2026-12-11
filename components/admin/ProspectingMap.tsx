'use client';

/**
 * ==============================================================================
 * Componente: components/admin/ProspectingMap.tsx
 * ==============================================================================
 * Descripción:
 *  Mapa interactivo (Leaflet) centrado en Santiago de Compostela
 *  (42.8782, -8.5448) para visualizar y marcar negocios locales por sector.
 *  Incluye `ResizeObserver` + `invalidateSize()` y cambio entre mapa oscuro
 *  (CartoDB) y mapa estándar (OpenStreetMap).
 * ==============================================================================
 */

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { ProspectBusiness } from '@/types/admin';

interface ProspectingMapProps {
  businesses: ProspectBusiness[];
  selectedOsmId: string | null;
  radiusKm?: number;
  onSelect: (biz: ProspectBusiness) => void;
}

const SANTIAGO_CENTER: [number, number] = [42.8782, -8.5448];

export default function ProspectingMap({
  businesses,
  selectedOsmId,
  radiusKm = 4,
  onSelect,
}: ProspectingMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [tileStyle, setTileStyle] = useState<'osm' | 'dark'>('osm');

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: SANTIAGO_CENTER,
      zoom: 14,
      zoomControl: true,
    });

    tileLayerRef.current = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Garantizar que Leaflet recalcule dimensiones tras el montaje dinámico
    const timer = setTimeout(() => map.invalidateSize(), 150);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(el);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Aplicar filtro de modo oscuro directamente sobre el tilePane de Leaflet
  useEffect(() => {
    const pane = mapRef.current?.getPane('tilePane');
    if (!pane) return;
    pane.style.filter =
      tileStyle === 'dark'
        ? 'invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%)'
        : 'none';
  }, [tileStyle]);

  // Actualizar marcadores cuando cambian los negocios o la selección
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Círculo visual del radio de búsqueda seleccionado
    L.circle(SANTIAGO_CENTER, {
      radius: radiusKm * 1000,
      color: '#10b981',
      weight: 1.5,
      opacity: 0.45,
      fillColor: '#10b981',
      fillOpacity: 0.05,
      interactive: false,
    }).addTo(group);

    for (const biz of businesses) {
      const isSelected = biz.osm_id === selectedOsmId;
      const color = biz.marked ? '#f59e0b' : '#10b981';

      const marker = L.circleMarker([biz.lat, biz.lon], {
        radius: isSelected ? 10 : biz.marked ? 8 : 6,
        color: isSelected ? '#ffffff' : color,
        weight: isSelected ? 2.5 : 1.5,
        fillColor: color,
        fillOpacity: biz.marked ? 0.95 : 0.75,
      });

      marker.bindPopup(
        `<div style="font-family:sans-serif;min-width:160px;color:#0f172a;">
          <strong style="font-size:13px;">${biz.name}</strong><br/>
          <span style="font-size:11px;color:#475569;">${biz.address}</span>
          ${biz.phone ? `<br/><span style="font-size:11px;">📞 ${biz.phone}</span>` : ''}
        </div>`
      );

      marker.on('click', () => {
        onSelect(biz);
      });

      marker.addTo(group);

      if (isSelected) {
        map.panTo([biz.lat, biz.lon], { animate: true });
      }
    }
  }, [businesses, selectedOsmId, radiusKm, onSelect]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setTileStyle((prev) => (prev === 'osm' ? 'dark' : 'osm'))}
        className="absolute top-3 right-3 z-[400] px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-[11px] font-semibold text-white shadow cursor-pointer"
      >
        {tileStyle === 'osm' ? 'Modo Oscuro' : 'Mapa Callejero'}
      </button>
      <div
        ref={containerRef}
        style={{ height: '580px', width: '100%' }}
        className="rounded-2xl border border-white/10 overflow-hidden bg-slate-900 z-0"
      />
    </div>
  );
}
