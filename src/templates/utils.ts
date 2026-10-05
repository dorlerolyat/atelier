import { DOC_VERSION } from '@/model/doc';
import type { Doc, Page } from '@/model/doc';
import { newId } from '@/model/factory';
import type { Template } from './types';

/**
 * Creates a brand new Doc instance populated with the template's dimensions, background, and elements.
 * Generates fresh IDs for the document, page, and every element inside it.
 */
export function templateToDoc(t: Template): Doc {
  const now = Date.now();
  const pageId = newId();

  const clonedElements = t.elements.map((el) => ({
    ...el,
    id: newId(),
  }));

  return {
    id: newId(),
    version: DOC_VERSION,
    title: t.name,
    width: t.width,
    height: t.height,
    unit: t.unit,
    createdAt: now,
    updatedAt: now,
    pages: [
      {
        id: pageId,
        background: t.background,
        elements: clonedElements,
      },
    ],
  };
}

/**
 * Creates a new Page from a template (for appending as a page to an existing document).
 */
export function templateToPage(t: Template): Page {
  return {
    id: newId(),
    background: t.background,
    elements: t.elements.map((el) => ({ ...el, id: newId() })),
  };
}
