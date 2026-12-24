/**
 * Atelier document model.
 *
 * This is the source of truth and the on-disk format. It is deliberately
 * independent of Fabric.js so files stay stable even if the rendering engine
 * changes. Geometry convention: (x, y) is the top-left of the *unrotated*
 * box, in page pixels; `rotation` is in degrees around the box center.
 */
import type { Unit } from './presets';

export const DOC_VERSION = 2;

/** Canvas pixels per inch used to convert print units into page pixels. */
export const PX_PER_INCH = 96;

export type ElementId = string;

interface BaseElement {
  id: ElementId;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  hidden: boolean;
}

export type ShapeKind = 'rect' | 'ellipse' | 'triangle';

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shape: ShapeKind;
  fill: string;
  stroke: string | null;
  strokeWidth: number;
  cornerRadius: number;
}

export type TextAlign = 'left' | 'center' | 'right' | 'justify';

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  fontStyle: 'normal' | 'italic';
  underline: boolean;
  color: string;
  align: TextAlign;
  lineHeight: number;
  letterSpacing: number;
}

export interface ImageFilters {
  brightness: number; // -1 to 1 (0 = default)
  contrast: number; // -1 to 1 (0 = default)
  saturation: number; // -1 to 1 (0 = default)
  blur: number; // 0 to 1 (0 = default)
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string; // base64 or blob URL
  filters: ImageFilters;
  flipX: boolean;
  flipY: boolean;
  cornerRadius: number;
}

export interface SvgElement extends BaseElement {
  type: 'svg';
  svgString: string;
  fill: string;
  stroke: string | null;
  strokeWidth: number;
}

export interface DocumentElement extends BaseElement {
  type: 'document';
  fileName: string;
  fileType: 'pdf' | 'docx' | 'md' | 'txt';
  pages: string[];
  currentPageIndex: number;
}

export type Element = ShapeElement | TextElement | ImageElement | SvgElement | DocumentElement;
export type ElementType = Element['type'];

export interface Page {
  id: string;
  name?: string;
  background: string;
  width?: number;
  height?: number;
  /** Set on imported documents: the page is a vertical strip of paper sheets. */
  flow?: PageFlow;
  elements: Element[];
}

export interface PageFlow {
  sheetHeight: number;
  /** Empty space between two sheets. */
  gap: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Real size of a page. Pages can override the document size. */
export function pageSize(doc: Size, page: Pick<Page, 'width' | 'height'>): Size {
  return { width: page.width ?? doc.width, height: page.height ?? doc.height };
}

/** Top offset and height of every sheet: one for a normal page, several for a flow. */
export function pageSheets(
  doc: Size,
  page: Pick<Page, 'width' | 'height' | 'flow'>,
): { top: number; height: number }[] {
  const { height } = pageSize(doc, page);
  if (!page.flow) return [{ top: 0, height }];
  const { sheetHeight, gap } = page.flow;
  const sheets = [];
  for (let top = 0; top < height; top += sheetHeight + gap) {
    sheets.push({ top, height: Math.min(sheetHeight, height - top) });
  }
  return sheets;
}

/** The area new elements are centered in: the page, or the first sheet of a flow. */
export function insertArea(doc: Size, page: Pick<Page, 'width' | 'height' | 'flow'>): Size {
  return { width: pageSize(doc, page).width, height: pageSheets(doc, page)[0]!.height };
}

export interface Doc {
  id: string;
  version: number;
  title: string;
  /** Page size in canvas pixels. */
  width: number;
  height: number;
  /** Unit the user picked; used for display and print export. */
  unit: Unit;
  createdAt: number;
  updatedAt: number;
  pages: Page[];
}

/** Properties shared by every element type, safe to patch generically. */
export type CommonPatch = Partial<Omit<BaseElement, 'id'>>;

/** Patch for a specific element: any field of any element type except id/type. */
export type ElementPatch = Partial<Omit<ShapeElement, 'id' | 'type'>> &
  Partial<Omit<TextElement, 'id' | 'type'>> &
  Partial<Omit<ImageElement, 'id' | 'type'>> &
  Partial<Omit<SvgElement, 'id' | 'type'>> &
  Partial<Omit<DocumentElement, 'id' | 'type'>>;

export function toPx(value: number, unit: Unit): number {
  switch (unit) {
    case 'px':
      return value;
    case 'in':
      return value * PX_PER_INCH;
    case 'mm':
      return (value / 25.4) * PX_PER_INCH;
  }
}
