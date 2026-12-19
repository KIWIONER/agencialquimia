/**
 * ==============================================================================
 * Archivo: lib/security/schemas.ts
 * ==============================================================================
 * Descripción:
 *  Esquemas estrictos Zod (`.strict()`) para validación de entrada HTTP en las
 *  rutas públicas y administrativas de AgenciAlquimia, rechazando campos extra.
 * ==============================================================================
 */

import { z } from 'zod';

export const ChatPayloadSchema = z
  .object({
    message: z.string().trim().min(1, 'Mensaje vacío.').max(800, 'Máximo 800 caracteres.'),
    // Aceptados únicamente por retrocompatibilidad con clientes antiguos; el servidor
    // ignora ambos y usa la cookie HttpOnly firmada + historial persistido en servidor.
    sessionId: z.string().trim().max(128).optional(),
    history: z
      .array(
        z
          .object({
            role: z.enum(['user', 'assistant']),
            content: z.string().max(2000),
          })
          .strict()
      )
      .max(12)
      .optional(),
  })
  .strict();

export const LeadPayloadSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    whatsapp: z.string().trim().min(6).max(30),
    email: z.string().trim().email().max(160),
    sector: z.string().trim().min(1).max(80),
    utm_source: z.string().trim().max(80).optional(),
  })
  .strict();

export const AppointmentCreateSchema = z
  .object({
    clientName: z.string().trim().min(1).max(120),
    clientPhone: z.string().trim().min(6).max(30),
    clientEmail: z.string().trim().email().max(160).optional().or(z.literal('')),
    businessSector: z.string().trim().max(80).optional(),
    appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startTime: z.string().regex(/^\d{2}:\d{2}$/),
    notes: z.string().max(1000).optional(),
    notifyWhatsApp: z.boolean().optional(),
  })
  .strict();

const ProjectActionLineSchema = z
  .object({
    id: z.string().min(1).max(64),
    title: z.string().trim().min(1).max(200),
    done: z.boolean(),
  })
  .strict();

const OnboardingStepSchema = z
  .object({
    key: z.string().min(1).max(64),
    label: z.string().min(1).max(160),
    done: z.boolean(),
  })
  .strict();

export const ClientCreateSchema = z
  .object({
    lead_id: z.string().nullable().optional(),
    company_name: z.string().trim().min(1).max(140),
    contact_name: z.string().trim().min(1).max(120),
    whatsapp: z.string().trim().max(30).optional(),
    email: z.string().trim().max(160).optional(),
    sector: z.string().trim().max(80).optional(),
    plan: z.enum(['Esencial', 'Operacional', 'Ecosistema']).optional(),
    setup_paid: z.number().min(0).max(100000).optional(),
    mrr_amount: z.number().min(0).max(50000).optional(),
    billing_day: z.number().int().min(1).max(28).optional(),
    domain: z.string().trim().max(200).optional(),
    github_repo: z.string().trim().max(200).optional(),
    active_services: z.array(z.string().max(80)).max(20).optional(),
    action_lines: z.array(ProjectActionLineSchema).max(50).optional(),
    notes: z.string().max(2000).optional(),
  })
  .strict();

export const ClientPatchSchema = z
  .object({
    id: z.string().min(1).max(128),
    status: z.enum(['activo', 'pausado', 'baja']).optional(),
    plan: z.enum(['Esencial', 'Operacional', 'Ecosistema']).optional(),
    mrr_amount: z.number().min(0).max(50000).optional(),
    domain: z.string().trim().max(200).optional(),
    github_repo: z.string().trim().max(200).optional(),
    active_services: z.array(z.string().max(80)).max(20).optional(),
    action_lines: z.array(ProjectActionLineSchema).max(50).optional(),
    onboarding_steps: z.array(OnboardingStepSchema).max(20).optional(),
    notes: z.string().max(2000).optional(),
  })
  .strict();
