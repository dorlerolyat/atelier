/**
 * Atelier document model.
 *
 * This is the source of truth and the on-disk format. It is deliberately
 * independent of Fabric.js so files stay stable even if the rendering engine
 * changes. Geometry convention: (x, y) is the top-left of the *unrotated*
 * box, in page pixels; `rotation` is in degrees around the box center.
 */
import type { Unit } from './presets';

export const DOC_VERSION = 3;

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
  /** Elements sharing a groupId are selected and moved together. */
  groupId?: string;
  shadow?: ShadowStyle | null;
}

export interface ShadowStyle {
  color: string;
  blur: number;
  offsetX: number;
  offsetY: number;
}

export interface GradientStyle {
  type: 'linear' | 'radial';
  /** Degrees, 0 = left to right, 90 = top to bottom. Ignored for radial. */
  angle: number;
  stops: { offset: number; color: string }[];
}

export type ShapeKind =
  | 'rect'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'star'
  | 'heart'
  | 'blob'
  | 'arch'
  | 'speech'
  | 'arrow';

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shape: ShapeKind;
  fill: string;
  /** Painted instead of `fill` when set. */
  gradient?: GradientStyle | null;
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
  /** Painted instead of `color` when set. */
  gradient?: GradientStyle | null;
  outline?: { color: string; width: number } | null;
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

/** Visible part of an image, as fractions (0 to 1) of the original picture. */
export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A picture. With a `mask` it is a frame, and with an empty `src` a frame waiting for a photo. */
export interface ImageElement extends BaseElement {
  type: 'image';
  /** `asset:<id>` (see platform/assets), or a data URL in old files. */
  src: string;
  /** Same picture with its background removed. Shown instead of `src` when set. */
  cutoutSrc?: string | null;
  crop?: CropRect | null;
  mask?: ShapeKind | null;
  filters: ImageFilters;
  flipX: boolean;
  flipY: boolean;
  cornerRadius: number;
}

export type LineCap = 'none' | 'arrow' | 'dot';
export type LineDash = 'solid' | 'dashed' | 'dotted';

/** A straight line across the middle of its box: length is `w`, direction is `rotation`. */
export interface LineElement extends BaseElement {
  type: 'line';
  stroke: string;
  strokeWidth: number;
  dash: LineDash;
  startCap: LineCap;
  endCap: LineCap;
}

export interface SvgElement extends BaseElement {
  type: 'svg';
  svgString: string;
  fill: string;
  /** Painted behind the drawing, across its whole box. */
  background?: string | null;
  /** What a QR code says. The drawing is made from it. */
  qr?: string;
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

export type Element = ShapeElement | TextElement | ImageElement | SvgElement | LineElement | DocumentElement;
export type ElementType = Element['type'];

export interface Page {
  id: string;
  name?: string;
  background: string;
  /** Painted instead of `background` when set. */
  gradient?: GradientStyle | null;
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
  Partial<Omit<LineElement, 'id' | 'type'>> &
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
