import { DOC_VERSION, type Doc, type Page } from '@/model/doc';
import { newId } from '@/model/factory';
import type { Template } from './types';

/** Fresh copies of a template's pages, sized explicitly so they fit into any design. */
export function templatePages(t: Template): Page[] {
  return t.pages.map((p) => ({
    id: newId(),
    background: p.background,
    gradient: p.gradient ?? null,
    width: t.width,
    height: t.height,
    elements: p.elements.map((el) => ({ ...structuredClone(el), id: newId() })),
  }));
}

/** A new design made from a template. */
export function templateToDoc(t: Template): Doc {
  const now = Date.now();
  return {
    id: newId(),
    version: DOC_VERSION,
    title: t.name,
    width: t.width,
    height: t.height,
    unit: t.unit,
    createdAt: now,
    updatedAt: now,
    pages: templatePages(t),
  };
}

export function searchTemplates(templates: Template[], query: string, category?: string): Template[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return templates.filter((t) => {
    const about = `${t.name} ${t.category} ${t.tags.join(' ')}`.toLowerCase();
    return (!category || t.category === category) && words.every((w) => about.includes(w));
  });
}
