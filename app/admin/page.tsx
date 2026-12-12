'use client';

/**
 * ==============================================================================
 * Archivo: app/admin/page.tsx
 * ==============================================================================
 * Descripción:
 *  Panel de Control Administrativo End-to-End (Command Center) para AgenciAlquimia.
 *  Protegido por cookie `HttpOnly` (`ADMIN_ACCESS_TOKEN`), integra:
 *   - Dashboard General (métricas consolidadas en tiempo real)
 *   - Calendario de Consultorías + Reglas y Buffers (`CalendarView`)
 *   - CRM & Pipeline Comercial (`LeadsPipeline`)
 *   - Cartera de Clientes Activos & MRR (`ClientsMrrView`)
 *   - IA Trainer & Gestor Visual de Qdrant (`AiTrainerView`)
 *   - Centro de Control Técnico & Feature Flags (`SystemSettingsView`)
 * ==============================================================================
 */

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import 'leaflet/dist/leaflet.css';
import {
  Users,
  Bot,
  TrendingUp,
  Shield,
  Settings,
  LayoutDashboard,
  Database,
  UserCheck,
  ArrowLeft,
  Calendar,
  Lock,
  LogOut,
  Briefcase,
  Menu,
  X,
  MapPin,
  Terminal,
} from 'lucide-react';
import CalendarView from '@/components/admin/CalendarView';
import LeadsPipeline from '@/components/admin/LeadsPipeline';
import ClientsMrrView from '@/components/admin/ClientsMrrView';
import AiTrainerView from '@/components/admin/AiTrainerView';
import SystemSettingsView from '@/components/admin/SystemSettingsView';
import ProspectorView from '@/components/admin/ProspectorView';
import TelemetryView from '@/components/admin/TelemetryView';
import { LeadRecord } from '@/types/admin';

type AdminTab = 'dashboard' | 'calendar' | 'leads' | 'prospector' | 'clients' | 'trainer' | 'telemetry' | 'settings';

const TAB_TITLES: Record<AdminTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard General',
    subtitle: 'Visión consolidada de Leads, Consultorías y MRR en tiempo real',
  },
  calendar: {
    title: 'Calendario de Consultorías',
    subtitle: 'Seguimiento de citas confirmadas, bloqueos y buffers de agenda',
  },
  leads: {
    title: 'CRM & Pipeline Comercial',
    subtitle: 'Cualificación B2B, ficha 360° y conversión a clientes activos',
  },
  prospector: {
    title: 'Prospector Santiago de Compostela',
    subtitle: 'Búsqueda de negocios por sector comercial y marcado en mapa',
  },
  clients: {
    title: 'Clientes Activos & MRR',
    subtitle: 'Cartera recurrente, facturación estimada y checklist de onboarding',
  },
  trainer: {
    title: 'IA Trainer & Qdrant RAG',
    subtitle: 'Editor de conocimiento oficial, vectorización y auditoría de chats',
  },
  telemetry: {
    title: 'Telemetría & Logs',
    subtitle: 'Trazabilidad de rastreos en Santiago, latencias y errores del sistema',
  },
  settings: {
    title: 'Centro de Control Técnico',
    subtitle: 'Salud de integraciones en vivo e interruptor del agente web',
  },
};

export default function AdminDashboardPage() {
  const [authState, setAuthState] = useState<'checking' | 'unauthenticated' | 'authenticated'>('checking');
  const [loginToken, setLoginToken] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [mrrTotal, setMrrTotal] = useState(0);
  const [activeClientsCount, setActiveClientsCount] = useState(0);
  const [appointmentsCount, setAppointmentsCount] = useState(0);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const refreshAdminOverview = useCallback(async () => {
    const [leadsRes, clientsRes, apptsRes] = await Promise.all([
      fetch('/api/leads').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/admin/clients').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/appointments').then((r) => (r.ok ? r.json() : null)),
    ]);

    if (leadsRes?.leads) setLeads(leadsRes.leads);
    if (clientsRes?.summary) {
      setMrrTotal(clientsRes.summary.totalMrr ?? 0);
      setActiveClientsCount(clientsRes.summary.activeCount ?? 0);
    }
    if (Array.isArray(apptsRes?.appointments)) {
      setAppointmentsCount(
        apptsRes.appointments.filter((a: { status: string }) => a.status !== 'cancelled').length
      );
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth')
      .then((res) => res.json())
      .then((data: { authenticated?: boolean }) => {
        if (!active) return;
        setAuthState(data.authenticated ? 'authenticated' : 'unauthenticated');
      })
      .catch(() => {
        if (active) setAuthState('unauthenticated');
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authState !== 'authenticated') return;
    let active = true;

    Promise.all([
      fetch('/api/leads').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/admin/clients').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/appointments').then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([leadsRes, clientsRes, apptsRes]) => {
        if (!active) return;
        if (leadsRes?.leads) setLeads(leadsRes.leads);
        if (clientsRes?.summary) {
          setMrrTotal(clientsRes.summary.totalMrr ?? 0);
          setActiveClientsCount(clientsRes.summary.activeCount ?? 0);
        }
        if (Array.isArray(apptsRes?.appointments)) {
          setAppointmentsCount(
            apptsRes.appointments.filter((a: { status: string }) => a.status !== 'cancelled').length
          );
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [authState]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: loginToken }),
      });
      const data = (await res.json().catch(() => ({}))) as { authenticated?: boolean; error?: string };
      if (!res.ok || !data.authenticated) {
        setLoginError(data.error || 'No se pudo iniciar sesión.');
        return;
      }
      setLoginToken('');
      setAuthState('authenticated');
    } catch {
      setLoginError('Error de conexión al validar la clave.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem('agencialquimia_prospector_hot_state_v1');
    }
    setLeads([]);
    setAuthState('unauthenticated');
  };

  if (authState === 'checking') {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center font-sans">
        <div className="flex items-center gap-3 text-sm">
          <Shield className="w-5 h-5 text-emerald-400 animate-pulse" />
          <span>Verificando acceso administrativo...</span>
        </div>
      </div>
    );
  }

  if (authState === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md p-8 rounded-3xl bg-slate-900 border border-emerald-500/30 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-xl font-bold text-white">
              <Shield className="w-7 h-7 text-emerald-500" />
              <span>
                Agenci<span className="text-emerald-500">Alquimia</span>
              </span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-950 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
              <Lock className="w-3 h-3" />
              Acceso Restringido
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-white">Panel Administrativo</h1>
            <p className="text-sm text-slate-400 mt-1">Introduce tu clave de administrador.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="admin-token-input" className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Clave de Acceso
              </label>
              <input
                id="admin-token-input"
                type="password"
                required
                autoFocus
                value={loginToken}
                onChange={(e) => setLoginToken(e.target.value)}
                placeholder="••••••••••••••••••••••••"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-500 focus:outline-none text-white text-sm"
              />
            </div>

            {loginError && (
              <p className="text-xs text-red-400 bg-red-950/50 border border-red-500/30 rounded-lg px-3 py-2">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
            >
              {loggingIn ? 'Verificando...' : 'Entrar al Panel'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-800 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-300 transition-colors no-underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver a la Web Oficial</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'calendar', label: 'Calendario', icon: <Calendar className="w-5 h-5" /> },
    { id: 'leads', label: 'Prospectos (CRM)', icon: <Users className="w-5 h-5" /> },
    { id: 'prospector', label: 'Mapa Santiago', icon: <MapPin className="w-5 h-5" /> },
    { id: 'clients', label: 'Clientes & MRR', icon: <Briefcase className="w-5 h-5" /> },
    { id: 'trainer', label: 'IA Trainer', icon: <Bot className="w-5 h-5" /> },
    { id: 'telemetry', label: 'Telemetría', icon: <Terminal className="w-5 h-5" /> },
    { id: 'settings', label: 'Configuración', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans">
      {/* Sidebar Lateral de Navegación del Panel Admin (colapsable en móvil) */}
      <aside className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 p-4 sm:p-6 flex flex-col justify-between shrink-0">
        <div className="space-y-4 md:space-y-8">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <Shield className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-500" />
              <span>
                Agenci<span className="text-emerald-500">Alquimia</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileNavOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-xl bg-slate-800/80 text-slate-200 hover:bg-slate-700 border border-slate-700 cursor-pointer"
              aria-label={isMobileNavOpen ? 'Cerrar menú administrativo' : 'Abrir menú administrativo'}
              aria-expanded={isMobileNavOpen}
            >
              {isMobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          <nav className={`${isMobileNavOpen ? 'block' : 'hidden'} md:block space-y-1.5`}>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div
          className={`${
            isMobileNavOpen ? 'block' : 'hidden'
          } md:block pt-4 md:pt-6 mt-4 md:mt-6 border-t border-slate-800 space-y-3 text-xs text-slate-400`}
        >
          <div>
            <p className="font-semibold text-slate-200">Admin Alquimia</p>
            <p className="text-[11px] text-slate-500">Santiago de Compostela</p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 hover:text-white border border-slate-700 hover:border-slate-500 text-slate-300 font-medium transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Área de Contenido Principal */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto space-y-6 sm:space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-slate-800">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-white">
              {TAB_TITLES[activeTab].title}
            </h1>
            <p className="text-slate-400 text-xs sm:text-sm mt-1">{TAB_TITLES[activeTab].subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-emerald-500/50 text-slate-200 hover:text-emerald-300 text-xs font-semibold flex items-center gap-2 transition-colors no-underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Ir a la Web Oficial</span>
            </Link>
            <div className="px-4 py-2 rounded-full bg-emerald-950 border border-emerald-500/40 text-emerald-400 text-xs font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Sistema Operativo Estable</span>
            </div>
          </div>
        </header>

        {activeTab === 'calendar' && <CalendarView />}
        {activeTab === 'leads' && (
          <LeadsPipeline
            leads={leads}
            onRefresh={refreshAdminOverview}
            onConvertedToClient={() => {
              void refreshAdminOverview();
              setActiveTab('clients');
            }}
          />
        )}
        {activeTab === 'prospector' && (
          <ProspectorView onLeadCreated={() => void refreshAdminOverview()} />
        )}
        {activeTab === 'clients' && <ClientsMrrView />}
        {activeTab === 'trainer' && <AiTrainerView />}
        {activeTab === 'telemetry' && <TelemetryView />}
        {activeTab === 'settings' && <SystemSettingsView />}

        {activeTab === 'dashboard' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-slate-900 border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs uppercase font-bold tracking-wider">Total Leads</span>
                  <UserCheck className="w-5 h-5 text-emerald-400" />
                </div>
                <p className="text-4xl font-extrabold text-white">{leads.length}</p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900 border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs uppercase font-bold tracking-wider">Consultorías Activas</span>
                  <Calendar className="w-5 h-5 text-emerald-400" />
                </div>
                <p className="text-4xl font-extrabold text-white">{appointmentsCount}</p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900 border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs uppercase font-bold tracking-wider">
                    MRR ({activeClientsCount} clientes)
                  </span>
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                </div>
                <p className="text-4xl font-extrabold text-emerald-400">
                  {mrrTotal.toLocaleString('es-ES')}€
                </p>
              </div>
            </div>

            <section className="p-6 rounded-2xl bg-slate-900 border border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Database className="w-5 h-5 text-emerald-400" />
                  <span>Últimos Leads Recibidos</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('leads')}
                  className="text-xs text-emerald-400 hover:underline cursor-pointer"
                >
                  Abrir CRM completo →
                </button>
              </div>

              {leads.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">
                  No hay leads registrados todavía.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-300">
                    <thead className="bg-slate-950 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
                      <tr>
                        <th className="p-4">Nombre</th>
                        <th className="p-4">Sector</th>
                        <th className="p-4">Contacto</th>
                        <th className="p-4">Etapa</th>
                        <th className="p-4">Fecha</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {leads.slice(0, 8).map((lead) => (
                        <tr key={lead.id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="p-4 font-semibold text-white">{lead.name}</td>
                          <td className="p-4">{lead.sector}</td>
                          <td className="p-4 font-mono text-xs text-slate-400">+{lead.whatsapp}</td>
                          <td className="p-4">
                            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              {lead.pipeline_stage.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="p-4 text-xs text-slate-400">
                            {new Date(lead.created_at).toLocaleDateString('es-ES', {
                              day: '2-digit',
                              month: 'short',
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
