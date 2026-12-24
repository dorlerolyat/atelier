import { StaticCanvas } from 'fabric';
import { strToU8, zipSync } from 'fflate';
import type { Doc, Page } from '@/model/doc';
import {
  DOC_PAGE_GAP,
  DOC_PAGE_HEIGHT,
  DOC_WORKSPACE_MIN_HEIGHT,
  type CanvasController,
} from '@/editor/CanvasController';
import { createFabricObjectAsync } from '@/editor/fabricAdapter';

export type ExportFormat = 'png' | 'jpg' | 'svg' | 'pdf';

export interface ExportOptions {
  format: ExportFormat;
  scale: number; // 1 = 96 DPI, 2 = 192 DPI, 3 = 288 DPI
  transparent: boolean;
  jpgQuality: number; // 0.1 to 1.0
  includeBleed: boolean; // Bleed margin for print
  pageScope: 'current' | 'all';
  currentPageId: string;
}

/** One output sheet: a rectangle of a page, in page coordinates. */
interface Sheet {
  canvas: StaticCanvas;
  top: number;
  width: number;
  height: number;
}

/**
 * Downloads a rendered blob as a file in the browser.
 */
function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function canvasToBlob(el: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    el.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to encode image'))), type, quality),
  );
}

function slug(name: string, fallback: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || fallback;
}

/**
 * Renders a page into an offscreen canvas, independent of the editor viewport,
 * selection, and page chrome. Tall document workspaces are split into sheets.
 */
async function renderPage(doc: Doc, page: Page, transparent: boolean): Promise<Sheet[]> {
  const width = page.width ?? doc.width;
  const height = page.height ?? doc.height;
  const canvas = new StaticCanvas(undefined, {
    width,
    height,
    backgroundColor: transparent ? undefined : page.background,
    renderOnAddRemove: false,
    enableRetinaScaling: false,
  });
  const objects = await Promise.all(page.elements.filter((e) => !e.hidden).map((e) => createFabricObjectAsync(e)));
  canvas.add(...objects);
  canvas.renderAll();

  if (height <= DOC_WORKSPACE_MIN_HEIGHT) return [{ canvas, top: 0, width, height }];
  const sheets: Sheet[] = [];
  for (let top = 0; top < height; top += DOC_PAGE_HEIGHT + DOC_PAGE_GAP) {
    sheets.push({ canvas, top, width, height: Math.min(DOC_PAGE_HEIGHT, height - top) });
  }
  return sheets;
}

function rasterize(sheet: Sheet, scale: number): HTMLCanvasElement {
  return sheet.canvas.toCanvasElement(scale, { left: 0, top: sheet.top, width: sheet.width, height: sheet.height });
}

/**
 * Main export coordinator supporting PNG, JPG, SVG, PDF, and Multi-page ZIP archives.
 */
export async function runExport(doc: Doc, _controller: CanvasController, options: ExportOptions): Promise<void> {
  const targetPages =
    options.pageScope === 'all'
      ? doc.pages
      : doc.pages.filter((p) => p.id === options.currentPageId || (!options.currentPageId && p === doc.pages[0]));

  const name = slug(doc.title || '', 'design');
  // Transparency only makes sense for PNG (and SVG, which has no background by default).
  const transparent = options.transparent && options.format === 'png';

  const sheets: Sheet[] = [];
  const canvases: StaticCanvas[] = [];
  for (const page of targetPages) {
    const pageSheets = await renderPage(doc, page, transparent);
    sheets.push(...pageSheets);
    if (pageSheets[0]) canvases.push(pageSheets[0].canvas);
  }

  try {
    if (options.format === 'svg') {
      // SVG is exported per page (vector output can't be cropped into sheets cleanly).
      const svgs = canvases.map((c) => c.toSVG());
      if (svgs.length === 1) {
        downloadBlob(new Blob([svgs[0]!], { type: 'image/svg+xml;charset=utf-8' }), `${name}.svg`);
      } else {
        const entries = Object.fromEntries(svgs.map((svg, i) => [`${name}-page-${i + 1}.svg`, strToU8(svg)]));
        downloadBlob(new Blob([zipSync(entries)], { type: 'application/zip' }), `${name}-svg-pages.zip`);
      }
      return;
    }

    if (options.format === 'pdf') {
      const { default: jsPDF } = await import('jspdf');
      const first = sheets[0]!;
      const orient = (w: number, h: number) => (w >= h ? 'landscape' : 'portrait');
      const pdf = new jsPDF({
        orientation: orient(first.width, first.height),
        unit: 'pt',
        format: [first.width, first.height],
      });
      sheets.forEach((sheet, i) => {
        if (i > 0) pdf.addPage([sheet.width, sheet.height], orient(sheet.width, sheet.height));
        pdf.addImage(rasterize(sheet, options.scale), 'PNG', 0, 0, sheet.width, sheet.height);
      });
      downloadBlob(pdf.output('blob'), `${name}.pdf`);
      return;
    }

    // PNG / JPG raster exports
    const mime = options.format === 'jpg' ? 'image/jpeg' : 'image/png';
    const quality = options.format === 'jpg' ? options.jpgQuality : undefined;
    if (sheets.length === 1) {
      downloadBlob(
        await canvasToBlob(rasterize(sheets[0]!, options.scale), mime, quality),
        `${name}.${options.format}`,
      );
      return;
    }
    const entries: Record<string, Uint8Array> = {};
    for (let i = 0; i < sheets.length; i++) {
      const blob = await canvasToBlob(rasterize(sheets[i]!, options.scale), mime, quality);
      entries[`${name}-page-${i + 1}.${options.format}`] = new Uint8Array(await blob.arrayBuffer());
    }
    downloadBlob(new Blob([zipSync(entries)], { type: 'application/zip' }), `${name}-${options.format}-pages.zip`);
  } finally {
    for (const c of canvases) void c.dispose();
  }
}

/**
 * Quick export for a single page.
 */
export async function exportPage(
  doc: Doc,
  controller: CanvasController,
  pageId: string,
  format: ExportFormat = 'png',
  scale = 2,
): Promise<void> {
  await runExport(doc, controller, {
    format,
    scale,
    transparent: false,
    jpgQuality: 0.92,
    includeBleed: false,
    pageScope: 'current',
    currentPageId: pageId,
  });
}

/**
 * Quick export for a single Fabric canvas object element.
 */
export async function exportSelectedElement(
  controller: CanvasController,
  elementId: string,
  name: string,
  format: 'png' | 'svg' = 'png',
  scale = 2,
): Promise<void> {
  const obj = controller.getFabricObject(elementId);
  if (!obj) return;

  const fileName = slug(name || '', 'element');
  if (format === 'svg') {
    const b = obj.getBoundingRect();
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
      `width="${b.width}" height="${b.height}" viewBox="${b.left} ${b.top} ${b.width} ${b.height}">${obj.toSVG()}</svg>`;
    downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${fileName}.svg`);
  } else {
    const blob = await canvasToBlob(obj.toCanvasElement({ multiplier: scale }), 'image/png');
    downloadBlob(blob, `${fileName}.png`);
  }
}
