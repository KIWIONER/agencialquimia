'use client';

/**
 * ==============================================================================
 * Componente: components/admin/CalendarView.tsx
 * ==============================================================================
 * Descripción:
 *  Calendario profesional de seguimiento de consultorías para el panel `/admin`.
 *  Permite visualizar citas por mes/día, actualizar estados de seguimiento,
 *  añadir notas, crear reservas manuales sin solapamiento y bloquear días.
 * ==============================================================================
 */

import { useCallback, useEffect, useMemo, useState, FormEvent } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Phone,
  Plus,
  Ban,
  CheckCircle2,
  RefreshCw,
  MessageSquare,
  Lock,
  SlidersHorizontal,
} from 'lucide-react';
import { Appointment, AppointmentStatus, BlockedDate, TimeSlot } from '@/types/appointment';
import { AvailabilitySettings } from '@/types/admin';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  confirmed: 'Confirmada',
  completed: 'Completada',
  cancelled: 'Cancelada',
  no_show: 'No presentado',
};

const STATUS_STYLES: Record<AppointmentStatus, string> = {
  confirmed: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  completed: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  cancelled: 'bg-red-500/20 text-red-300 border-red-500/40',
  no_show: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
};

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function CalendarView() {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminToken, setAdminToken] = useState('');
  const [authRequired, setAuthRequired] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);

  // Estado para formulario de nueva cita manual
  const [showNewForm, setShowNewForm] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newSector, setNewSector] = useState('');
  const [newTime, setNewTime] = useState('');
  const [saving, setSaving] = useState(false);

  // Configuración de reglas y buffers
  const [showRules, setShowRules] = useState(false);
  const [rulesSettings, setRulesSettings] = useState<AvailabilitySettings | null>(null);
  const [savingRules, setSavingRules] = useState(false);

  const monthRange = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const from = toIsoDate(year, month, 1);
    const lastDay = new Date(year, month + 1, 0).getDate();
    const to = toIsoDate(year, month, lastDay);
    return { year, month, lastDay, from, to };
  }, [currentMonth]);

  const getHeaders = useCallback((): HeadersInit => {
    const saved =
      adminToken ||
      (typeof window !== 'undefined' ? window.localStorage.getItem('agencialquimia_admin_token') || '' : '');
    return saved ? { 'Content-Type': 'application/json', 'x-admin-token': saved } : { 'Content-Type': 'application/json' };
  }, [adminToken]);

  const fetchCalendarData = useCallback(async () => {
    setLoading(true);
    setWarning(null);
    try {
      const [apptRes, availRes] = await Promise.all([
        fetch(`/api/appointments?from=${monthRange.from}&to=${monthRange.to}`, {
          headers: getHeaders(),
        }),
        fetch('/api/availability?includeBlocked=true'),
      ]);

      if (apptRes.status === 401) {
        setAuthRequired(true);
        setLoading(false);
        return;
      }

      setAuthRequired(false);
      const apptData = (await apptRes.json()) as { appointments?: Appointment[]; warning?: string };
      const availData = (await availRes.json()) as { blockedDates?: BlockedDate[] };

      setAppointments(apptData.appointments ?? []);
      setBlockedDates(availData.blockedDates ?? []);
      if (apptData.warning === 'SUPABASE_NOT_CONFIGURED') {
        setWarning('Supabase no está configurado todavía en .env.local. Configúralo para persistir citas reales.');
      }
    } catch {
      setWarning('No se pudo cargar el calendario.');
    } finally {
      setLoading(false);
    }
  }, [monthRange.from, monthRange.to, getHeaders]);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      if (active) {
        await fetchCalendarData();
      }
    };
    void loadInitial();
    return () => {
      active = false;
    };
  }, [fetchCalendarData]);

  // Cargar huecos libres cuando se abre el formulario manual para el día seleccionado
  useEffect(() => {
    if (!showNewForm) return;
    fetch(`/api/availability?date=${selectedDate}`)
      .then((r) => r.json())
      .then((d: { slots?: TimeSlot[] }) => {
        const slots = d.slots ?? [];
        setAvailableSlots(slots);
        setNewTime(slots[0]?.startTime || '');
      })
      .catch(() => setAvailableSlots([]));
  }, [showNewForm, selectedDate]);

  const handleSaveToken = (e: FormEvent) => {
    e.preventDefault();
    if (typeof window !== 'undefined' && adminToken.trim()) {
      window.localStorage.setItem('agencialquimia_admin_token', adminToken.trim());
    }
    void fetchCalendarData();
  };

  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    const res = await fetch('/api/appointments', {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      await fetchCalendarData();
    }
  };

  const handleToggleBlockDay = async () => {
    const isBlocked = blockedDates.some((b) => b.blocked_date === selectedDate);
    const res = isBlocked
      ? await fetch(`/api/availability?date=${selectedDate}`, {
          method: 'DELETE',
          headers: getHeaders(),
        })
      : await fetch('/api/availability', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({ blockedDate: selectedDate, reason: 'Bloqueado desde Admin' }),
        });

    if (res.ok) {
      await fetchCalendarData();
    }
  };

  const handleToggleRules = async () => {
    const next = !showRules;
    setShowRules(next);
    if (next && !rulesSettings) {
      const res = await fetch('/api/admin/availability-rules', { headers: getHeaders() });
      if (res.ok) {
        const data = (await res.json()) as { settings: AvailabilitySettings };
        setRulesSettings(data.settings);
      }
    }
  };

  const handleSaveRules = async () => {
    if (!rulesSettings) return;
    setSavingRules(true);
    try {
      const res = await fetch('/api/admin/availability-rules', {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({
          rules: rulesSettings.rules,
          buffer_minutes: rulesSettings.buffer_minutes,
          max_daily_appointments: rulesSettings.max_daily_appointments,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { settings: AvailabilitySettings };
        setRulesSettings(data.settings);
        setShowRules(false);
      }
    } finally {
      setSavingRules(false);
    }
  };

  const handleCreateManualBooking = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim() || !newTime) return;
    setSaving(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          clientName: newName.trim(),
          clientPhone: newPhone.trim(),
          businessSector: newSector.trim() || undefined,
          appointmentDate: selectedDate,
          startTime: newTime,
          notifyWhatsApp: true,
        }),
      });
      if (res.ok) {
        setShowNewForm(false);
        setNewName('');
        setNewPhone('');
        setNewSector('');
        await fetchCalendarData();
      }
    } finally {
      setSaving(false);
    }
  };

  // Celdas del calendario mensual (empezando en lunes)
  const calendarCells = useMemo(() => {
    const firstDayJs = new Date(monthRange.year, monthRange.month, 1).getDay();
    const leadingEmpty = (firstDayJs + 6) % 7;
    const cells: (number | null)[] = Array(leadingEmpty).fill(null);
    for (let d = 1; d <= monthRange.lastDay; d++) {
      cells.push(d);
    }
    return cells;
  }, [monthRange]);

  const appointmentsByDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const appt of appointments) {
      const list = map.get(appt.appointment_date) ?? [];
      list.push(appt);
      map.set(appt.appointment_date, list);
    }
    return map;
  }, [appointments]);

  const selectedDayAppointments = appointmentsByDate.get(selectedDate) ?? [];
  const isSelectedDayBlocked = blockedDates.some((b) => b.blocked_date === selectedDate);

  const monthTitle = new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
  }).format(currentMonth);

  if (authRequired) {
    return (
      <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 max-w-md mx-auto space-y-4">
        <div className="flex items-center gap-2 text-emerald-400 font-bold">
          <Lock className="w-5 h-5" />
          <span>Acceso protegido al Calendario</span>
        </div>
        <p className="text-sm text-slate-400">
          Introduce el token administrativo (`ADMIN_ACCESS_TOKEN`) para gestionar las consultorías.
        </p>
        <form onSubmit={handleSaveToken} className="space-y-3">
          <input
            type="password"
            value={adminToken}
            onChange={(e) => setAdminToken(e.target.value)}
            placeholder="Token administrativo..."
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            Desbloquear Calendario
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {warning && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm">
          {warning}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          Gestiona consultorías confirmadas, bloqueos de días y márgenes entre reuniones.
        </p>
        <button
          type="button"
          onClick={() => void handleToggleRules()}
          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-emerald-300 flex items-center gap-2 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{showRules ? 'Ocultar Reglas y Buffers' : 'Configurar Horarios y Buffers'}</span>
        </button>
      </div>

      {showRules && rulesSettings && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-emerald-500/30 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-300 block mb-1">
                Buffer entre citas (minutos de margen)
              </label>
              <select
                value={rulesSettings.buffer_minutes}
                onChange={(e) =>
                  setRulesSettings({ ...rulesSettings, buffer_minutes: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-xs text-white"
              >
                <option value={0}>0 min (sin margen)</option>
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-300 block mb-1">
                Máximo de consultorías por día
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={rulesSettings.max_daily_appointments}
                onChange={(e) =>
                  setRulesSettings({
                    ...rulesSettings,
                    max_daily_appointments: Number(e.target.value) || 1,
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/10 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {rulesSettings.rules.map((rule, idx) => {
              const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
              return (
                <div
                  key={`${rule.day_of_week}-${idx}`}
                  className="p-2.5 rounded-xl bg-slate-950 border border-white/10 flex items-center justify-between gap-2 text-xs"
                >
                  <label className="flex items-center gap-2 text-slate-200 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rule.is_active}
                      onChange={(e) => {
                        const nextRules = [...rulesSettings.rules];
                        nextRules[idx] = { ...rule, is_active: e.target.checked };
                        setRulesSettings({ ...rulesSettings, rules: nextRules });
                      }}
                    />
                    <span>{dayNames[rule.day_of_week]}</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="time"
                      value={rule.start_time}
                      onChange={(e) => {
                        const nextRules = [...rulesSettings.rules];
                        nextRules[idx] = { ...rule, start_time: e.target.value };
                        setRulesSettings({ ...rulesSettings, rules: nextRules });
                      }}
                      className="px-2 py-1 rounded bg-slate-900 border border-white/10 text-white"
                    />
                    <span className="text-slate-500">-</span>
                    <input
                      type="time"
                      value={rule.end_time}
                      onChange={(e) => {
                        const nextRules = [...rulesSettings.rules];
                        nextRules[idx] = { ...rule, end_time: e.target.value };
                        setRulesSettings({ ...rulesSettings, rules: nextRules });
                      }}
                      className="px-2 py-1 rounded bg-slate-900 border border-white/10 text-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={savingRules}
            onClick={() => void handleSaveRules()}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            {savingRules ? 'Guardando reglas...' : 'Guardar Reglas de Agenda'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Cuadrícula Mensual (2 columnas en xl) */}
        <section className="xl:col-span-2 p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <CalendarIcon className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-bold text-white capitalize">{monthTitle}</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void fetchCalendarData()}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Actualizar"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth(new Date(monthRange.year, monthRange.month - 1, 1))
                }
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                aria-label="Mes anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDate(todayIso);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300 cursor-pointer"
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth(new Date(monthRange.year, monthRange.month + 1, 1))
                }
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                aria-label="Mes siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1.5 sm:py-2">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {calendarCells.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="h-14 sm:h-20 rounded-xl bg-slate-950/30" />;
              }

              const iso = toIsoDate(monthRange.year, monthRange.month, day);
              const dayAppts = (appointmentsByDate.get(iso) ?? []).filter(
                (a) => a.status !== 'cancelled'
              );
              const isSelected = iso === selectedDate;
              const isToday = iso === todayIso;
              const isBlocked = blockedDates.some((b) => b.blocked_date === iso);

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    setSelectedDate(iso);
                    setShowNewForm(false);
                  }}
                  className={`h-14 sm:h-20 p-1 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/15 border-emerald-500/50 ring-1 ring-inset ring-emerald-400/30'
                      : isBlocked
                      ? 'bg-amber-950/20 border-amber-500/25 hover:border-amber-400/40'
                      : 'bg-slate-950/70 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold ${
                        isToday
                          ? 'px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950'
                          : 'text-slate-200'
                      }`}
                    >
                      {day}
                    </span>
                    {isBlocked && <Ban className="w-3.5 h-3.5 text-red-400" />}
                  </div>

                  {dayAppts.length > 0 && (
                    <div className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 px-1.5 py-0.5 rounded truncate">
                      {dayAppts.length} {dayAppts.length === 1 ? 'cita' : 'citas'}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Panel Lateral del Día Seleccionado */}
        <aside className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 flex flex-col">
          <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-800">
            <div>
              <span className="text-xs font-mono text-emerald-400 uppercase">Agenda del día</span>
              <h3 className="text-lg font-bold text-white mt-0.5">{selectedDate}</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowNewForm((prev) => !prev)}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva</span>
              </button>
              <button
                type="button"
                onClick={() => void handleToggleBlockDay()}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  isSelectedDayBlocked
                    ? 'bg-slate-800 border-amber-500/40 text-amber-300 hover:bg-slate-700'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 hover:border-slate-500'
                }`}
              >
                {isSelectedDayBlocked ? 'Desbloquear' : 'Bloquear día'}
              </button>
            </div>
          </div>

          {/* Formulario rápido de cita manual */}
          {showNewForm && (
            <form
              onSubmit={handleCreateManualBooking}
              className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-3"
            >
              <p className="text-xs font-bold text-emerald-300 uppercase">
                Reservar consultoría manual
              </p>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nombre del cliente"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
              />
              <input
                type="tel"
                required
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="WhatsApp (ej. 604051111)"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
              />
              <input
                type="text"
                value={newSector}
                onChange={(e) => setNewSector(e.target.value)}
                placeholder="Sector (opcional)"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
              />
              <select
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
              >
                {availableSlots.length === 0 ? (
                  <option value="">Sin horas disponibles</option>
                ) : (
                  availableSlots.map((slot) => (
                    <option key={slot.startTime} value={slot.startTime}>
                      {slot.startTime} - {slot.endTime}
                    </option>
                  ))
                )}
              </select>
              <button
                type="submit"
                disabled={saving || availableSlots.length === 0}
                className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs cursor-pointer"
              >
                {saving ? 'Guardando...' : 'Confirmar y enviar WhatsApps'}
              </button>
            </form>
          )}

          {/* Lista de consultorías del día */}
          <div className="space-y-3 flex-1 overflow-y-auto">
            {selectedDayAppointments.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">
                No hay consultorías registradas para esta fecha.
              </p>
            ) : (
              selectedDayAppointments.map((appt) => (
                <div
                  key={appt.id}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-xs font-bold">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {appt.start_time.slice(0, 5)} - {appt.end_time.slice(0, 5)}
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-sm mt-1">{appt.client_name}</h4>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        STATUS_STYLES[appt.status]
                      }`}
                    >
                      {STATUS_LABELS[appt.status]}
                    </span>
                  </div>

                  <div className="text-xs text-slate-300 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono">{appt.client_phone}</span>
                    </div>
                    {appt.business_sector && (
                      <p className="text-slate-400">Sector: {appt.business_sector}</p>
                    )}
                    <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />
                        {appt.source === 'whatsapp'
                          ? 'WhatsApp'
                          : appt.source === 'web_chat'
                          ? 'Chat Web'
                          : 'Manual'}
                      </span>
                      <span className="flex items-center gap-1">
                        <CheckCircle2
                          className={`w-3 h-3 ${
                            appt.whatsapp_client_notified ? 'text-emerald-400' : 'text-slate-600'
                          }`}
                        />
                        WA Cliente
                      </span>
                      <span className="flex items-center gap-1">
                        <CheckCircle2
                          className={`w-3 h-3 ${
                            appt.whatsapp_admin_notified ? 'text-emerald-400' : 'text-slate-600'
                          }`}
                        />
                        WA Equipo
                      </span>
                    </div>
                  </div>

                  <select
                    value={appt.status}
                    onChange={(e) =>
                      void handleStatusChange(appt.id, e.target.value as AppointmentStatus)
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 cursor-pointer"
                    aria-label={`Estado de la cita con ${appt.client_name}`}
                  >
                    <option value="confirmed">Confirmada</option>
                    <option value="completed">Completada</option>
                    <option value="cancelled">Cancelada (libera horario)</option>
                    <option value="no_show">No presentado</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
