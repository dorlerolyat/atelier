/**
 * Atelier document model.
 *
 * This is the source of truth and the on-disk format. It is deliberately
 * independent of Fabric.js so files stay stable even if the rendering engine
 * changes. Geometry convention: (x, y) is the top-left of the *unrotated*
 * box, in page pixels; `rotation` is in degrees around the box center.
 */
import type { Unit } from './presets';

export const DOC_VERSION = 1;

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

/** Union grows in M3 (image, svg, frame, group, line). */
export type Element = ShapeElement | TextElement;
export type ElementType = Element['type'];

export interface Page {
  id: string;
  background: string;
  elements: Element[];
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
export type ElementPatch = Partial<Omit<ShapeElement, 'id' | 'type'>> & Partial<Omit<TextElement, 'id' | 'type'>>;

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
