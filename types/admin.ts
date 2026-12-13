/**
 * ==============================================================================
 * Archivo: types/admin.ts
 * ==============================================================================
 * Descripción:
 *  Contratos TypeScript estrictos para el Panel Administrativo End-to-End:
 *  CRM/Pipeline, Reglas de Agenda, Cartera de Clientes/MRR, IA Trainer (Qdrant)
 *  y Configuración Global del Sistema.
 * ==============================================================================
 */

/** Etapas del Pipeline Comercial B2B */
export type LeadPipelineStage =
  | 'nuevo_lead'
  | 'consultoria_agendada'
  | 'diagnostico_hecho'
  | 'propuesta_enviada'
  | 'cliente_activo'
  | 'descartado';

/** Registro completo de un prospecto/lead en MongoDB */
export interface LeadRecord {
  id: string;
  name: string;
  whatsapp: string;
  email: string;
  sector: string;
  status: 'Pendiente' | 'Contactado' | 'Agendado';
  pipeline_stage: LeadPipelineStage;
  estimated_setup: number;
  estimated_mrr: number;
  pain_point: string;
  current_stack: string;
  notes: string;
  utm_source: string;
  created_at: string;
  updated_at: string;
}

/** Regla semanal editable desde /admin */
export interface WeeklyAvailabilityRule {
  day_of_week: number; // 0 (Dom) - 6 (Sáb)
  start_time: string;  // HH:MM
  end_time: string;    // HH:MM
  slot_duration_minutes: number;
  is_active: boolean;
}

/** Configuración inteligente de agenda (reglas + buffers + tope diario) */
export interface AvailabilitySettings {
  id: 'default';
  rules: WeeklyAvailabilityRule[];
  buffer_minutes: number;
  max_daily_appointments: number;
  updated_at: string;
}

/** Planes comerciales de AgenciAlquimia */
export type ClientPlan = 'Esencial' | 'Operacional' | 'Ecosistema';

/** Estado de suscripción de un cliente activo */
export type ClientStatus = 'activo' | 'pausado' | 'baja';

/** Paso individual del checklist de Onboarding */
export interface OnboardingStep {
  key: string;
  label: string;
  done: boolean;
}

/** Línea de actuación / evolución vinculada a un proyecto cliente */
export interface ProjectActionLine {
  id: string;
  title: string;
  done: boolean;
}

/** Registro de cliente activo en cartera */
export interface ClientRecord {
  id: string;
  lead_id: string | null;
  company_name: string;
  contact_name: string;
  whatsapp: string;
  email: string;
  sector: string;
  plan: ClientPlan;
  setup_paid: number;
  mrr_amount: number;
  billing_day: number;
  domain: string;
  github_repo?: string;
  active_services?: string[];
  action_lines?: ProjectActionLine[];
  status: ClientStatus;
  onboarding_steps: OnboardingStep[];
  notes: string;
  created_at: string;
  updated_at: string;
}

/** Documento maestro editable de conocimiento para Qdrant RAG */
export interface KnowledgeDocRecord {
  id: string;
  slug: string;
  title: string;
  category: string;
  content: string;
  active: boolean;
  updated_at: string;
}

/** Configuración global operativa del sistema */
export interface SystemSettingsRecord {
  id: 'global';
  chat_enabled: boolean;
  maintenance_message: string;
  updated_at: string;
}

/** Sectores comerciales soportados en el Prospector de Santiago de Compostela */
export type ProspectSector =
  | 'restauracion'
  | 'salud_clinicas'
  | 'wellness_estetica'
  | 'inmobiliaria'
  | 'retail_comercio'
  | 'fruteria'
  | 'formacion_academias'
  | 'talleres_servicios';

/** Negocio localizado en el área de Santiago de Compostela */
export interface ProspectBusiness {
  osm_id: string;
  name: string;
  sector: ProspectSector;
  category_label: string;
  address: string;
  phone: string;
  website: string;
  lat: number;
  lon: number;
  marked: boolean;
  sent_to_crm: boolean;
  notes: string;
  ai_opportunity?: string;
  rating?: number;
  reviews_count?: number;
  distance_km?: number;
  google_maps_url?: string;
  data_source?: 'google_places' | 'openstreetmap';
  updated_at: string;
}

/** Nivel de severidad de un evento de telemetría */
export type TelemetryLevel = 'info' | 'warn' | 'error';

/** Módulo de origen del evento */
export type TelemetrySource =
  | 'prospector'
  | 'chat'
  | 'booking'
  | 'whatsapp'
  | 'rag'
  | 'auth'
  | 'system';

/** Registro persistido de telemetría y logs */
export interface TelemetryLogRecord {
  id: string;
  level: TelemetryLevel;
  source: TelemetrySource;
  event: string;
  message: string;
  duration_ms?: number;
  meta?: Record<string, unknown>;
  created_at: string;
}
