import { StaticCanvas, type FabricObject } from 'fabric';
import { pageSheets, pageSize, type Element, type Page, type Size } from '@/model/doc';
import { loadFont } from '@/model/fonts';
import { createFabricObjectAsync } from '@/editor/fabricAdapter';

/** Load every font a set of elements needs, so text is measured and drawn correctly. */
export async function loadElementFonts(elements: Element[]): Promise<void> {
  await Promise.all(elements.flatMap((e) => (e.type === 'text' ? [loadFont(e)] : [])));
}

export interface RenderedPage {
  canvas: StaticCanvas;
  size: Size;
  sheets: { top: number; height: number }[];
  /** Visible elements with their drawn objects, bottom to top. */
  items: { el: Element; obj: FabricObject }[];
}

/** Draws a page offscreen, independent of the editor's zoom, selection and chrome. */
export async function renderPage(doc: Size, page: Page, transparent = false): Promise<RenderedPage> {
  const size = pageSize(doc, page);
  const visible = page.elements.filter((e) => !e.hidden);
  await loadElementFonts(visible);
  const items = await Promise.all(visible.map(async (el) => ({ el, obj: await createFabricObjectAsync(el) })));
  const canvas = new StaticCanvas(undefined, {
    ...size,
    backgroundColor: transparent ? undefined : page.background,
    renderOnAddRemove: false,
    enableRetinaScaling: false,
  });
  canvas.add(...items.map((i) => i.obj));
  canvas.renderAll();
  return { canvas, size, sheets: pageSheets(doc, page), items };
}

export function rasterizeSheets({ canvas, size, sheets }: RenderedPage, scale: number): HTMLCanvasElement[] {
  return sheets.map((s) => canvas.toCanvasElement(scale, { left: 0, top: s.top, width: size.width, height: s.height }));
}

/** Render a page straight to bitmaps, one per sheet. */
export async function renderPageSheets(doc: Size, page: Page, scale: number): Promise<HTMLCanvasElement[]> {
  const rendered = await renderPage(doc, page);
  try {
    return rasterizeSheets(rendered, scale);
  } finally {
    void rendered.canvas.dispose();
  }
}
