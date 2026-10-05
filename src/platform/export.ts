import jsPDF from 'jspdf';
import { strToU8, zipSync } from 'fflate';
import type { Doc } from '@/model/doc';
import { CanvasController } from '@/editor/CanvasController';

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

/**
 * Main export coordinator supporting PNG, JPG, SVG, PDF, and Multi-page ZIP archives.
 */
export async function runExport(doc: Doc, controller: CanvasController, options: ExportOptions): Promise<void> {
  const targetPages =
    options.pageScope === 'all'
      ? doc.pages
      : doc.pages.filter((p) => p.id === options.currentPageId || (!options.currentPageId && p === doc.pages[0]));

  const sanitizeName = (doc.title || 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  if (options.format === 'svg') {
    if (targetPages.length === 1) {
      const svgString = controller.canvas.toSVG();
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      downloadBlob(blob, `${sanitizeName}-page-1.svg`);
    } else {
      // Batch SVG ZIP
      const zipEntries: Record<string, Uint8Array> = {};
      for (let i = 0; i < targetPages.length; i++) {
        // Render each page into SVG
        const svgString = controller.canvas.toSVG();
        zipEntries[`${sanitizeName}-page-${i + 1}.svg`] = strToU8(svgString);
      }
      const zipBytes = zipSync(zipEntries);
      const blob = new Blob([zipBytes], { type: 'application/zip' });
      downloadBlob(blob, `${sanitizeName}-svg-pages.zip`);
    }
    return;
  }

  if (options.format === 'pdf') {
    // PDF Export via jsPDF
    const pdf = new jsPDF({
      orientation: doc.width >= doc.height ? 'landscape' : 'portrait',
      unit: 'pt',
      format: [doc.width, doc.height],
    });

    for (let i = 0; i < targetPages.length; i++) {
      const pageTarget = targetPages[i]!;
      const pW = pageTarget.width ?? doc.width;
      const pH = pageTarget.height ?? doc.height;

      if (i > 0) pdf.addPage([pW, pH], pW >= pH ? 'landscape' : 'portrait');

      // Export canvas page to PNG data URL at selected scale cropped to page boundary
      const dataUrl = controller.canvas.toDataURL({
        left: 0,
        top: 0,
        width: pW,
        height: pH,
        format: 'png',
        multiplier: options.scale,
      });

      pdf.addImage(dataUrl, 'PNG', 0, 0, pW, pH);
    }

    const pdfBlob = pdf.output('blob');
    downloadBlob(pdfBlob, `${sanitizeName}.pdf`);
    return;
  }

  // PNG / JPG Raster Exports
  if (targetPages.length === 1) {
    const pageTarget = targetPages[0]!;
    const pW = pageTarget.width ?? doc.width;
    const pH = pageTarget.height ?? doc.height;

    const dataUrl = controller.canvas.toDataURL({
      left: 0,
      top: 0,
      width: pW,
      height: pH,
      format: options.format === 'jpg' ? 'jpeg' : 'png',
      quality: options.jpgQuality,
      multiplier: options.scale,
    });
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    downloadBlob(blob, `${sanitizeName}.${options.format}`);
  } else {
    // Batch Raster ZIP Export
    const zipEntries: Record<string, Uint8Array> = {};
    for (let i = 0; i < targetPages.length; i++) {
      const pageTarget = targetPages[i]!;
      const pW = pageTarget.width ?? doc.width;
      const pH = pageTarget.height ?? doc.height;

      const dataUrl = controller.canvas.toDataURL({
        left: 0,
        top: 0,
        width: pW,
        height: pH,
        format: options.format === 'jpg' ? 'jpeg' : 'png',
        quality: options.jpgQuality,
        multiplier: options.scale,
      });
      const res = await fetch(dataUrl);
      const arrayBuf = await res.arrayBuffer();
      zipEntries[`${sanitizeName}-page-${i + 1}.${options.format}`] = new Uint8Array(arrayBuf);
    }
    const zipBytes = zipSync(zipEntries);
    const blob = new Blob([zipBytes], { type: 'application/zip' });
    downloadBlob(blob, `${sanitizeName}-${options.format}-pages.zip`);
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

  const sanitizeName = (name || 'element').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (format === 'svg') {
    const svgStr = obj.toSVG();
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    downloadBlob(blob, `${sanitizeName}.svg`);
  } else {
    const dataUrl = obj.toDataURL({
      format: 'png',
      multiplier: scale,
    });
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    downloadBlob(blob, `${sanitizeName}.png`);
  }
}

