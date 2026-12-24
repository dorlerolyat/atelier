import type { FabricObject, Textbox } from 'fabric';
import type { jsPDF } from 'jspdf';
import type { Doc, Element, ImageElement, Page } from '@/model/doc';
import { resolveFace, type FontFace } from '@/model/fonts';
import { fetchFontFile } from './fontFiles';
import { dataUrlToBlob, getAsset, inlinePictures } from './assets';
import { rasterToSvg, renderPage, type RenderedPage } from './render';
import { woffToTtf } from './woff';

/** Page pixels are 96 per inch; PDF points are 72. */
const PT_PER_PX = 72 / 96;
const BLEED_PX = 12; // 1/8 inch, the usual US print bleed
const MARK_GAP_PX = 6;
const MARK_LENGTH_PX = 18;

export interface PdfOptions {
  bleed: boolean;
  /** Pixel density for the elements that can't be drawn as vectors. */
  rasterScale: number;
}

interface FontVariant {
  alias: string;
  hasGlyph(codePoint: number): boolean;
}

/** Embeds bundled fonts into one PDF, each face and subset once. */
class PdfFonts {
  private variants = new Map<string, Promise<FontVariant | null>>();
  private pdf: jsPDF;

  constructor(pdf: jsPDF) {
    this.pdf = pdf;
  }

  private load(face: FontFace, subset: 'latin' | 'latin-ext'): Promise<FontVariant | null> {
    const alias = `${face.font.id}-${subset}-${face.weight}-${face.style}`;
    let hit = this.variants.get(alias);
    if (!hit) {
      hit = fetchFontFile(face, subset).then((woff) => {
        if (!woff) return null;
        this.pdf.addFileToVFS(`${alias}.ttf`, toBase64(woffToTtf(woff)));
        this.pdf.addFont(`${alias}.ttf`, alias, 'normal');
        this.pdf.setFont(alias, 'normal');
        const { metadata } = this.pdf.getFont() as unknown as {
          metadata: { characterToGlyph(code: number): number | undefined };
        };
        return { alias, hasGlyph: (cp) => !!metadata.characterToGlyph(cp) };
      });
      this.variants.set(alias, hit);
    }
    return hit;
  }

  /** Picks an embedded font per character, or null if some character has none. */
  async forText(face: FontFace, text: string): Promise<((char: string) => string) | null> {
    const latin = await this.load(face, 'latin');
    const chars = [...new Set(text)].filter((c) => c.trim());
    const outside = chars.filter((c) => !latin?.hasGlyph(c.codePointAt(0)!));
    const ext = outside.length ? await this.load(face, 'latin-ext') : null;
    if (!latin || outside.some((c) => c.length > 2 || !ext?.hasGlyph(c.codePointAt(0)!))) return null;
    const useExt = new Set(outside);
    return (c) => (useExt.has(c) ? ext!.alias : latin.alias);
  }
}

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Text as SVG with every character at the position the canvas drew it. PDF
 * writers don't kern, so letting them set whole lines would shift the layout.
 */
function textToSvg(obj: Textbox, fontFor: (char: string) => string): string {
  const out: string[] = [];
  const fill = String(obj.fill);
  let top = -obj.height / 2;
  obj._textLines.forEach((line, i) => {
    const lineHeight = obj.getHeightOfLine(i);
    const left = -obj.width / 2 + obj._getLineLeftOffset(i);
    const ascent = (lineHeight / obj.lineHeight) * (1 - obj._fontSizeFraction);
    line.forEach((char, c) => {
      if (!char.trim()) return;
      const x = left + obj.__charBounds[i]![c]!.left;
      out.push(
        `<text x="${x.toFixed(3)}" y="${(top + ascent).toFixed(3)}" font-family="${fontFor(char)}" ` +
          `font-size="${obj.fontSize}" fill="${esc(fill)}">${esc(char)}</text>`,
      );
    });
    if (obj.underline && line.length) {
      const y = top + ascent + obj.fontSize * 0.1;
      const h = obj.fontSize * 0.0667;
      out.push(`<rect x="${left}" y="${y}" width="${obj.getLineWidth(i)}" height="${h}" fill="${esc(fill)}"/>`);
    }
    top += lineHeight;
  });
  const matrix = obj.calcTransformMatrix().join(' ');
  return `<g transform="matrix(${matrix})" opacity="${obj.opacity}">${out.join('')}</g>`;
}

async function pictureToSvg(el: ImageElement, obj: FabricObject, scale: number): Promise<string> {
  const src = el.cutoutSrc || el.src;
  const type = (await getAsset(src))?.blob.type ?? (src.startsWith('data:') ? dataUrlToBlob(src).type : '');
  const f = el.filters;
  const untouched = !(f.brightness || f.contrast || f.saturation || f.blur || el.crop || el.mask || el.cornerRadius);
  // Whole, unedited photos go in as they are, at full quality. PDF only holds these two formats.
  if (untouched && !el.shadow && (type === 'image/jpeg' || type === 'image/png')) return inlinePictures(obj.toSVG());
  const opaque =
    type === 'image/jpeg' && !el.mask && !el.cornerRadius && !el.shadow && el.rotation === 0 && el.opacity === 1;
  return rasterToSvg(obj, scale, opaque);
}

async function elementToSvg(el: Element, obj: FabricObject, fonts: PdfFonts, scale: number): Promise<string> {
  if (el.type === 'image') return pictureToSvg(el, obj, scale);
  if (el.type === 'text') {
    const face = resolveFace(el.fontFamily, el.fontWeight, el.fontStyle);
    const fontFor = !el.gradient && face && (await fonts.forText(face, el.text));
    if (!fontFor) return rasterToSvg(obj, scale);
    const letters = textToSvg(obj as Textbox, fontFor);
    if (!el.shadow && !el.outline?.width) return letters;
    // Shadow and outline become a picture underneath; the letters on top stay real text.
    return rasterToSvg(obj, scale) + (el.opacity === 1 ? letters : '');
  }
  if (el.shadow || el.type === 'document') return rasterToSvg(obj, scale);
  return obj.toSVG();
}

function backgroundToSvg(page: Page, view: number[], sheet: { top: number; height: number }, width: number): string {
  const at = `x="${view[0]}" y="${view[1]}" width="${view[2]}" height="${view[3]}"`;
  if (!page.gradient) return `<rect ${at} fill="${esc(page.background)}"/>`;
  const { type, angle, stops } = page.gradient;
  const [cx, cy] = [width / 2, sheet.top + sheet.height / 2];
  const a = (angle * Math.PI) / 180;
  const [dx, dy] = [Math.cos(a), Math.sin(a)];
  const half = (Math.abs(width * dx) + Math.abs(sheet.height * dy)) / 2;
  const marks = stops.map((s) => `<stop offset="${s.offset}" stop-color="${esc(s.color)}"/>`).join('');
  const def =
    type === 'radial'
      ? `<radialGradient id="page-bg" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${Math.hypot(width, sheet.height) / 2}">${marks}</radialGradient>`
      : `<linearGradient id="page-bg" gradientUnits="userSpaceOnUse" x1="${cx - dx * half}" y1="${cy - dy * half}" x2="${cx + dx * half}" y2="${cy + dy * half}">${marks}</linearGradient>`;
  return `<defs>${def}</defs><rect ${at} fill="url(#page-bg)"/>`;
}

function drawCropMarks(pdf: jsPDF, margin: number, w: number, h: number): void {
  const inner = (BLEED_PX + MARK_GAP_PX) * PT_PER_PX;
  const outer = inner + MARK_LENGTH_PX * PT_PER_PX;
  // Hide anything that spills past the bleed, then draw the marks on clean paper.
  const paper = margin - BLEED_PX * PT_PER_PX;
  const [fullW, fullH] = [w + margin * 2, h + margin * 2];
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, fullW, paper, 'F');
  pdf.rect(0, fullH - paper, fullW, paper, 'F');
  pdf.rect(0, 0, paper, fullH, 'F');
  pdf.rect(fullW - paper, 0, paper, fullH, 'F');

  pdf.setDrawColor(0, 0, 0);
  pdf.setLineWidth(0.25);
  for (const x of [margin, margin + w]) {
    pdf.line(x, margin - outer, x, margin - inner);
    pdf.line(x, margin + h + inner, x, margin + h + outer);
  }
  for (const y of [margin, margin + h]) {
    pdf.line(margin - outer, y, margin - inner, y);
    pdf.line(margin + w + inner, y, margin + w + outer, y);
  }
}

/** Writes pages as a PDF with real text and shapes, at their true physical size. */
export async function createPdf(doc: Doc, pages: Page[], { bleed, rasterScale }: PdfOptions): Promise<Blob> {
  const [{ jsPDF }, { svg2pdf }] = await Promise.all([import('jspdf'), import('svg2pdf.js')]);
  const marginPx = bleed ? BLEED_PX + MARK_GAP_PX + MARK_LENGTH_PX + 6 : 0;
  const margin = marginPx * PT_PER_PX;
  let pdf: jsPDF | null = null;
  let fonts: PdfFonts | null = null;

  for (const page of pages) {
    const rendered: RenderedPage = await renderPage(doc, page);
    try {
      const { width } = rendered.size;
      for (const sheet of rendered.sheets) {
        const [w, h] = [width * PT_PER_PX, sheet.height * PT_PER_PX];
        const format = [w + margin * 2, h + margin * 2];
        const orientation = w >= h ? 'landscape' : 'portrait';
        if (pdf) pdf.addPage(format, orientation);
        else pdf = new jsPDF({ unit: 'pt', format, orientation, compress: true, putOnlyUsedFonts: true });
        fonts ??= new PdfFonts(pdf);

        const parts: string[] = [];
        for (const { el, obj } of rendered.items) {
          const box = obj.getBoundingRect();
          if (box.top > sheet.top + sheet.height + marginPx || box.top + box.height < sheet.top - marginPx) continue;
          parts.push(await elementToSvg(el, obj, fonts, rasterScale));
        }
        const view = [-marginPx, sheet.top - marginPx, width + marginPx * 2, sheet.height + marginPx * 2];
        const svg =
          `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${view.join(' ')}">` +
          backgroundToSvg(page, view, sheet, width) +
          `${parts.join('')}</svg>`;
        const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
        await svg2pdf(root, pdf, { x: 0, y: 0, width: format[0], height: format[1] });
        if (bleed) {
          drawCropMarks(pdf, margin, w, h);
          setPrintBoxes(pdf, margin, w, h);
        }
      }
    } finally {
      void rendered.canvas.dispose();
    }
  }
  if (!pdf) throw new Error('There are no pages to export.');
  pdf.setProperties({ title: doc.title, creator: 'Atelier' });
  return pdf.output('blob');
}

/** Tell print shops where the finished page and its bleed are. */
function setPrintBoxes(pdf: jsPDF, margin: number, w: number, h: number): void {
  const box = (grow: number) => ({
    bottomLeftX: margin - grow,
    bottomLeftY: margin - grow,
    topRightX: margin + w + grow,
    topRightY: margin + h + grow,
  });
  const { pageContext } = pdf.getCurrentPageInfo() as unknown as { pageContext: Record<string, unknown> };
  pageContext.trimBox = box(0);
  pageContext.bleedBox = box(BLEED_PX * PT_PER_PX);
}
