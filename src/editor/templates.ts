import type { Doc } from '@/model/doc';
import { externalizeImages } from '@/platform/assets';
import { notify } from '@/platform/notify';
import type { Template } from '@/templates/types';
import { templateToDoc } from '@/templates/utils';
import { activePage, useEditor } from './store';

const previews = new Map<string, Doc>();

/** One lasting copy of each template for drawing its thumbnail. */
export function templatePreview(t: Template): Doc {
  let doc = previews.get(t.id);
  if (!doc) previews.set(t.id, (doc = templateToDoc(t)));
  return doc;
}

/** Start a new design from a template. */
export async function openTemplate(t: Template): Promise<void> {
  useEditor.getState().openDoc(await externalizeImages(templateToDoc(t)));
}

/**
 * Put a template into the open design: over the current page, or after it.
 * Either way it is one step to undo.
 */
export async function placeTemplate(t: Template, where: 'replace' | 'after'): Promise<void> {
  const { pages } = await externalizeImages(templateToDoc(t));
  const state = useEditor.getState();
  const page = activePage(state);
  if (!page) return;
  const covered = where === 'replace' && page.elements.length > 0;
  state.commit((doc, current) => {
    const at = doc.pages.indexOf(current);
    const alone = doc.pages.length === 1;
    doc.pages.splice(where === 'replace' ? at : at + 1, where === 'replace' ? 1 : 0, ...pages);
    if (where === 'replace' && alone) {
      Object.assign(doc, { width: t.width, height: t.height, unit: t.unit });
      if (doc.title.startsWith('Untitled')) doc.title = t.name;
    }
  });
  state.setActivePage(pages[0]!.id);
  if (covered) notify('Template added in place of this page. Undo brings your page back.');
}
