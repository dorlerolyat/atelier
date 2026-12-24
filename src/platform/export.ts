import { zipSync } from 'fflate';
import type { Doc, TextElement } from '@/model/doc';
import { resolveFace } from '@/model/fonts';
import type { CanvasController } from '@/editor/CanvasController';
import { blobToDataUrl, inlinePictures } from './assets';
import { fetchFontFile } from './fontFiles';
import { paintedBox, rasterToSvg, rasterizeArea, rasterizeSheets, renderPage, type RenderedPage } from './render';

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
 * Main export coordinator supporting PNG, JPG, SVG, PDF, and Multi-page ZIP archives.
 */
export async function runExport(doc: Doc, _controller: CanvasController, options: ExportOptions): Promise<void> {
  const targetPages =
    options.pageScope === 'all'
      ? doc.pages
      : doc.pages.filter((p) => p.id === options.currentPageId || (!options.currentPageId && p === doc.pages[0]));

  const name = slug(doc.title || '', 'design');

  if (options.format === 'pdf') {
    const { createPdf } = await import('./pdf');
    const pdf = await createPdf(doc, targetPages, { bleed: options.includeBleed, rasterScale: options.scale });
    downloadBlob(pdf, `${name}.pdf`);
    return;
  }

  const files: Blob[] = [];
  for (const page of targetPages) {
    // Transparency only makes sense for PNG.
    const rendered = await renderPage(doc, page, { transparent: options.transparent && options.format === 'png' });
    try {
      if (options.format === 'svg') {
        files.push(new Blob([await toStandaloneSvg(rendered)], { type: 'image/svg+xml;charset=utf-8' }));
        continue;
      }
      const jpg = options.format === 'jpg';
      for (const canvas of rasterizeSheets(rendered, options.scale)) {
        files.push(await canvasToBlob(canvas, jpg ? 'image/jpeg' : 'image/png', jpg ? options.jpgQuality : undefined));
      }
    } finally {
      void rendered.canvas.dispose();
    }
  }

  if (files.length === 1) {
    downloadBlob(files[0]!, `${name}.${options.format}`);
    return;
  }
  const entries: Record<string, Uint8Array> = {};
  for (const [i, file] of files.entries()) {
    entries[`${name}-page-${i + 1}.${options.format}`] = new Uint8Array(await file.arrayBuffer());
  }
  downloadBlob(new Blob([zipSync(entries)], { type: 'application/zip' }), `${name}-${options.format}-pages.zip`);
}

/** SVG with its fonts inside, so it looks the same on devices that don't have them. */
async function toStandaloneSvg({ canvas, items }: RenderedPage): Promise<string> {
  const rules = new Map<string, string>();
  for (const { el } of items) {
    const face = el.type === 'text' ? resolveFace(el.fontFamily, el.fontWeight, el.fontStyle) : undefined;
    if (!face) continue;
    for (const subset of ['latin', 'latin-ext'] as const) {
      const key = `${face.font.id}-${subset}-${face.weight}-${face.style}`;
      // eslint-disable-next-line no-control-regex
      if (rules.has(key) || (subset === 'latin-ext' && !/[^\u0000-\u00ff]/.test((el as TextElement).text))) continue;
      const woff = await fetchFontFile(face, subset);
      if (!woff) continue;
      const data = await blobToDataUrl(new Blob([woff as BlobPart], { type: 'font/woff' }));
      const range = subset === 'latin-ext' ? 'unicode-range:U+0100-02FF,U+1E00-1EFF,U+20A0-20CF;' : '';
      rules.set(
        key,
        `@font-face{font-family:'${face.font.name}';font-weight:${face.weight};font-style:${face.style};${range}src:url(${data}) format('woff')}`,
      );
    }
  }
  for (const { el, obj } of items) {
    // SVG clips a picture's shadow along with the picture, so draw the two together.
    if (el.type === 'image' && el.shadow && (el.crop || el.mask || el.cornerRadius)) {
      const drawn = rasterToSvg(obj, 2);
      obj.toSVG = () => drawn;
    }
  }
  const svg = await inlinePictures(canvas.toSVG());
  return rules.size ? svg.replace(/<defs>/, `<defs><style>${[...rules.values()].join('')}</style>`) : svg;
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
    const svg = await inlinePictures(
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
        `width="${b.width}" height="${b.height}" viewBox="${b.left} ${b.top} ${b.width} ${b.height}">${obj.toSVG()}</svg>`,
    );
    downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${fileName}.svg`);
  } else {
    const blob = await canvasToBlob(rasterizeArea([obj], paintedBox(obj), scale), 'image/png');
    downloadBlob(blob, `${fileName}.png`);
  }
}
