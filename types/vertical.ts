/**
 * ==============================================================================
 * Tipos: types/vertical.ts
 * ==============================================================================
 * Descripción:
 *  Contratos TypeScript estrictos para las páginas verticales por sector
 *  (/servicios/clinicas, /servicios/restaurantes, /servicios/comercios).
 *  Exige contenido único por sector (casos de uso, flujo conversacional,
 *  métricas, objeciones y FAQs) para evitar doorway pages.
 * ==============================================================================
 */

export type VerticalSlug = 'clinicas' | 'restaurantes' | 'comercios';

export interface VerticalUseCase {
  title: string;
  problem: string;
  solution: string;
  impact: string;
}

export interface VerticalConversationMessage {
  sender: 'client' | 'agent';
  text: string;
  meta?: string;
}

export interface VerticalConversationFlow {
  channelLabel: string;
  syncLabel: string;
  messages: VerticalConversationMessage[];
}

export interface VerticalMetric {
  value: string;
  label: string;
  detail: string;
}

export interface VerticalObjection {
  objection: string;
  answer: string;
}

export interface VerticalFaq {
  question: string;
  answer: string;
}

export interface VerticalDemoRef {
  title: string;
  description: string;
  url?: string;
  badge: string;
}

export interface VerticalDetail {
  slug: VerticalSlug;
  shortName: string;
  badge: string;
  h1: string;
  heroSubtitle: string;
  localPromise: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  serviceType: string;
  useCases: VerticalUseCase[];
  conversationFlow: VerticalConversationFlow;
  metrics: VerticalMetric[];
  objections: VerticalObjection[];
  demo: VerticalDemoRef;
  relatedServiceSlugs: string[];
  faqs: VerticalFaq[];
}
