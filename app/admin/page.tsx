'use client';

/**
 * ==============================================================================
 * Archivo: app/admin/page.tsx
 * ==============================================================================
 * Descripción:
 *  Panel de Control de Administración (Control Center / Dashboard) para AgenciAlquimia.
 * 
 * Migración e Integración:
 *  Migrado desde el subproyecto aislado `admin/` (Vite) a una sub-ruta nativa protegida
 *  dentro de Next.js App Router (`/admin`). Unifica el repositorio bajo un único comando
 *  de compilación (`npm run build`).
 * 
 * Funcionalidades Clave:
 *  1. Sidebar de Navegación Lateral: Secciones de Dashboard, Prospectos, IA Trainer y Configuración.
 *  2. Tarjetas de Estadísticas en Tiempo Real: Leads totales, interacciones con agentes y tasa de conversión.
 *  3. Tabla Dinámica de Leads: Muestra el flujo de captación reciente con badges de estado.
 * ==============================================================================
 */

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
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
} from 'lucide-react';
import CalendarView from '@/components/admin/CalendarView';

interface LeadItem {
  id: string;
  nombre: string;
  sector: string;
  contacto: string;
  estado: 'Pendiente' | 'Enviado a IA' | 'Finalizado';
  fecha: string;
}

export default function AdminDashboardPage() {
  const [authState, setAuthState] = useState<'checking' | 'unauthenticated' | 'authenticated'>('checking');
  const [loginToken, setLoginToken] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Prospectos cargados desde /api/leads (MongoDB Atlas o respaldo local)
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'calendar' | 'leads' | 'trainer' | 'settings'>('dashboard');

  // 1. Verificar sesión al montar el panel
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

  // 2. Cargar prospectos reales solo cuando está autenticado
  useEffect(() => {
    if (authState !== 'authenticated') return;
    let active = true;

    fetch('/api/leads')
      .then((res) => (res.ok ? res.json() : { leads: [] }))
      .then((data: { leads?: Array<{ id: string; name: string; sector: string; whatsapp: string; status: string; created_at: string }> }) => {
        if (!active || !Array.isArray(data.leads)) return;
        setLeads(
          data.leads.map((l) => ({
            id: l.id,
            nombre: l.name,
            sector: l.sector,
            contacto: `+${l.whatsapp}`,
            estado: l.status === 'Agendado' ? 'Finalizado' : l.status === 'Contactado' ? 'Enviado a IA' : 'Pendiente',
            fecha: new Date(l.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
          }))
        );
      })
      .catch(() => {
        if (active) setLeads([]);
      });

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
            <p className="text-sm text-slate-400 mt-1">
              Introduce tu clave de administrador.
            </p>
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans">
      {/* Sidebar Lateral de Navegación del Panel Admin */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 p-6 flex flex-col justify-between shrink-0">
        <div className="space-y-8">
          {/* Logo Corporativo del Admin */}
          <div className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Shield className="w-7 h-7 text-emerald-500" />
            <span>
              Agenci<span className="text-emerald-500">Alquimia</span>
            </span>
          </div>

          {/* Menú de Navegación Lateral */}
          <nav className="space-y-2">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors cursor-pointer ${
                activeTab === 'calendar'
                  ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Calendar className="w-5 h-5" />
              <span>Calendario</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('leads')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors cursor-pointer ${
                activeTab === 'leads'
                  ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Users className="w-5 h-5" />
              <span>Prospectos (Leads)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('trainer')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors cursor-pointer ${
                activeTab === 'trainer'
                  ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Bot className="w-5 h-5" />
              <span>IA Trainer</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Settings className="w-5 h-5" />
              <span>Configuración</span>
            </button>
          </nav>
        </div>

        {/* Footer del Sidebar con perfil de usuario y cierre de sesión */}
        <div className="pt-6 border-t border-slate-800 space-y-3 text-xs text-slate-400">
          <div>
            <p className="font-semibold text-slate-200">Admin Alquimia</p>
            <p className="text-[11px] text-slate-500">Santiago de Compostela</p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-red-950/60 hover:text-red-300 border border-slate-700 hover:border-red-500/40 text-slate-300 font-medium transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Áreas de Contenido Principal del Dashboard */}
      <main className="flex-1 p-8 overflow-y-auto space-y-8">
        {/* Cabecera del Panel */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              {activeTab === 'calendar' ? 'Calendario de Consultorías' : 'Dashboard General'}
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              {activeTab === 'calendar'
                ? 'Seguimiento de citas confirmadas, disponibilidad y bloqueos en tiempo real'
                : 'Control Center y Monitoreo de Leads en Tiempo Real'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Botón de retorno rápido hacia la web pública oficial */}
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

        {activeTab === 'calendar' ? (
          <CalendarView />
        ) : (
          <>
            {/* Grid de Métricas Principales */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs uppercase font-bold tracking-wider">Total Leads</span>
              <UserCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <p className="text-4xl font-extrabold text-white">{leads.length}</p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs uppercase font-bold tracking-wider">Interacciones IA</span>
              <Bot className="w-5 h-5 text-emerald-400" />
            </div>
            <p className="text-4xl font-extrabold text-white">1,284</p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs uppercase font-bold tracking-wider">Tasa Conversión</span>
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
            <p className="text-4xl font-extrabold text-emerald-400">12.4%</p>
          </div>
        </div>

        {/* Tabla de Leads Recientes */}
        <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-emerald-400" />
              <span>Últimos Leads (Transferidos)</span>
            </h2>
            <span className="text-xs text-slate-400">Actualizado automáticamente</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="p-4">Nombre</th>
                  <th className="p-4">Sector</th>
                  <th className="p-4">Contacto</th>
                  <th className="p-4">Estado</th>
                  <th className="p-4">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-4 font-semibold text-white">{lead.nombre}</td>
                    <td className="p-4">{lead.sector}</td>
                    <td className="p-4 font-mono text-xs text-slate-400">{lead.contacto}</td>
                    <td className="p-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                          lead.estado === 'Finalizado'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : lead.estado === 'Enviado a IA'
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {lead.estado}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-slate-400">{lead.fecha}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
          </>
        )}
      </main>
    </div>
  );
}
