import { StaticCanvas, type FabricObject } from 'fabric';
import { pageSheets, pageSize, type Element, type Page, type Size } from '@/model/doc';
import { loadFont } from '@/model/fonts';
import { createFabricObjectAsync, toFill } from '@/editor/fabricAdapter';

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
export async function renderPage(
  doc: Size,
  page: Page,
  { transparent = false, emptyFrames = false }: { transparent?: boolean; emptyFrames?: boolean } = {},
): Promise<RenderedPage> {
  const size = pageSize(doc, page);
  const visible = page.elements.filter(
    // Frames still waiting for a photo are editing aids, not part of the finished design.
    (e) => !e.hidden && (emptyFrames || e.type !== 'image' || !!e.src),
  );
  await loadElementFonts(visible);
  const items = await Promise.all(visible.map(async (el) => ({ el, obj: await createFabricObjectAsync(el) })));
  const canvas = new StaticCanvas(undefined, {
    ...size,
    backgroundColor: transparent
      ? undefined
      : toFill(page.background, page.gradient, size.width, pageSheets(doc, page)[0]!.height),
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

/** Page area an object paints, including its shadow and outline. */
export function paintedBox(obj: FabricObject): { left: number; top: number; width: number; height: number } {
  const box = obj.getBoundingRect();
  const { blur = 0, offsetX = 0, offsetY = 0 } = obj.shadow ?? {};
  const pad = 2 + blur * 2 + (obj.type === 'textbox' ? obj.strokeWidth : 0);
  const left = box.left - pad + Math.min(0, offsetX);
  const top = box.top - pad + Math.min(0, offsetY);
  return {
    left,
    top,
    width: box.width + pad * 2 + Math.abs(offsetX),
    height: box.height + pad * 2 + Math.abs(offsetY),
  };
}

/** A picture of some objects on a transparent background, cropped to `box`. */
export function rasterizeArea(
  objects: FabricObject[],
  box: { left: number; top: number; width: number; height: number },
  scale: number,
): HTMLCanvasElement {
  const canvas = objects[0]?.canvas;
  if (!canvas) throw new Error('Nothing to draw');
  const { backgroundColor, viewportTransform, clipPath } = canvas;
  // Use page coordinates even if the live editor is zoomed, scrolled or clipped to the page.
  canvas.backgroundColor = '';
  canvas.viewportTransform = [1, 0, 0, 1, 0, 0];
  canvas.clipPath = undefined;
  try {
    const wanted = new Set<unknown>(objects);
    return canvas.toCanvasElement(scale, { ...box, filter: (o) => wanted.has(o) });
  } finally {
    canvas.backgroundColor = backgroundColor;
    canvas.viewportTransform = viewportTransform;
    canvas.clipPath = clipPath;
    canvas.calcViewportBoundaries();
  }
}

/** SVG markup showing an object as a picture, for anything the output format can't express. */
export function rasterToSvg(obj: FabricObject, scale: number, opaque = false): string {
  const box = opaque ? obj.getBoundingRect() : paintedBox(obj);
  const canvas = rasterizeArea([obj], box, scale);
  const src = opaque ? canvas.toDataURL('image/jpeg', 0.92) : canvas.toDataURL('image/png');
  return `<image x="${box.left}" y="${box.top}" width="${box.width}" height="${box.height}" preserveAspectRatio="none" xlink:href="${src}"/>`;
}
