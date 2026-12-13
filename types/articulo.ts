/**
 * ==============================================================================
 * Tipos: types/articulo.ts
 * ==============================================================================
 * Descripción:
 *  Contrato tipado para los artículos técnicos del blog (/blog y /blog/[slug]).
 * ==============================================================================
 */

import type { VerticalSlug } from './vertical';

export interface ArticleSection {
  id: string;
  heading: string;
  paragraphs: string[];
  codeBlock?: {
    language: string;
    code: string;
  };
}

export interface ArticleDetail {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  readingTimeMinutes: number;
  publishedAt: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  executiveSummary: string;
  sections: ArticleSection[];
  relatedVerticalSlug: VerticalSlug;
  relatedCaseSlug: string;
}
