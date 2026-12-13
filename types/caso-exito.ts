/**
 * ==============================================================================
 * Tipos: types/caso-exito.ts
 * ==============================================================================
 * Descripción:
 *  Contrato tipado para las fichas técnicas de casos de éxito en producción
 *  (/casos-de-exito y /casos-de-exito/[slug]).
 * ==============================================================================
 */

import type { VerticalSlug } from './vertical';

export interface CaseStudyMetric {
  value: string;
  label: string;
}

export interface CaseStudyArchitecture {
  frontend: string;
  backend: string;
  aiAndRag: string;
  storageAndInfra: string;
}

export interface CaseStudyDetail {
  slug: string;
  title: string;
  shortTitle: string;
  sector: string;
  badge: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  summary: string;
  problem: string;
  solution: string;
  architecture: CaseStudyArchitecture;
  securityDecisions: string[];
  metrics: CaseStudyMetric[];
  demoUrl?: string;
  relatedVerticalSlug: VerticalSlug;
  relatedServiceSlug: string;
  relatedArticleSlug: string;
  publishedAt: string;
}
