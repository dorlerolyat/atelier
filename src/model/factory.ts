import {
  DOC_VERSION,
  toPx,
  type Doc,
  type Element,
  type ImageElement,
  type LineCap,
  type LineElement,
  type ShapeElement,
  type ShapeKind,
  type Size,
  type SvgElement,
  type TextElement,
} from './doc';
import { DEFAULT_FONT } from './fonts';
import { SHAPE_NAMES } from './shapes';
import type { SizePreset } from './presets';

/** Random id. Uses crypto.randomUUID when available (secure contexts), else a fallback. */
export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function createDoc(preset: Pick<SizePreset, 'name' | 'width' | 'height' | 'unit'>): Doc {
  const now = Date.now();
  return {
    id: newId(),
    version: DOC_VERSION,
    title: `Untitled ${preset.name}`,
    width: Math.round(toPx(preset.width, preset.unit)),
    height: Math.round(toPx(preset.height, preset.unit)),
    unit: preset.unit,
    createdAt: now,
    updatedAt: now,
    pages: [{ id: newId(), background: '#ffffff', elements: [] }],
  };
}

/** New shape centered on the page, sized relative to the page. */
export function createShape(area: Size, shape: ShapeKind, fill = '#8b5cf6'): ShapeElement {
  const size = Math.round(Math.min(area.width, area.height) * 0.3);
  return {
    id: newId(),
    type: 'shape',
    name: SHAPE_NAMES[shape],
    shape,
    x: Math.round((area.width - size) / 2),
    y: Math.round((area.height - size) / 2),
    w: size,
    h: size,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    fill,
    stroke: null,
    strokeWidth: 0,
    cornerRadius: 0,
  };
}

export type TextPreset = 'heading' | 'subheading' | 'body';

const TEXT_PRESETS: Record<TextPreset, { text: string; scale: number; weight: number }> = {
  heading: { text: 'Add a heading', scale: 0.075, weight: 700 },
  subheading: { text: 'Add a subheading', scale: 0.045, weight: 600 },
  body: { text: 'Add a little bit of body text', scale: 0.028, weight: 400 },
};

export function createText(area: Size, preset: TextPreset): TextElement {
  const p = TEXT_PRESETS[preset];
  const fontSize = Math.max(12, Math.round(Math.min(area.width, area.height) * p.scale));
  const w = Math.round(area.width * 0.7);
  const h = Math.round(fontSize * 1.2);
  return {
    id: newId(),
    type: 'text',
    name: p.text,
    text: p.text,
    x: Math.round((area.width - w) / 2),
    y: Math.round((area.height - h) / 2),
    w,
    h,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    fontFamily: DEFAULT_FONT,
    fontSize,
    fontWeight: p.weight,
    fontStyle: 'normal',
    underline: false,
    color: '#111111',
    align: 'center',
    lineHeight: 1.2,
    letterSpacing: 0,
  };
}

export function createImage(
  area: Size,
  src: string,
  naturalWidth = 400,
  naturalHeight = 400,
  name = 'Uploaded Image',
): ImageElement {
  const maxDim = Math.round(Math.min(area.width, area.height) * 0.5);
  const aspect = naturalWidth / naturalHeight;
  let w = maxDim;
  let h = maxDim;
  if (aspect > 1) {
    h = Math.round(maxDim / aspect);
  } else {
    w = Math.round(maxDim * aspect);
  }

  return {
    id: newId(),
    type: 'image',
    name,
    src,
    x: Math.round((area.width - w) / 2),
    y: Math.round((area.height - h) / 2),
    w,
    h,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    filters: {
      brightness: 0,
      contrast: 0,
      saturation: 0,
      blur: 0,
    },
    flipX: false,
    flipY: false,
    cornerRadius: 0,
  };
}

export function createSvg(area: Size, svgString: string, name = 'Vector Icon', color = '#8b5cf6'): SvgElement {
  const size = Math.round(Math.min(area.width, area.height) * 0.25);
  return {
    id: newId(),
    type: 'svg',
    name,
    svgString,
    x: Math.round((area.width - size) / 2),
    y: Math.round((area.height - size) / 2),
    w: size,
    h: size,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    fill: color,
    stroke: null,
    strokeWidth: 0,
  };
}

/** An empty photo frame. Dropping a picture on it fills the shape. */
export function createFrame(area: Size, mask: ShapeKind): ImageElement {
  const size = Math.round(Math.min(area.width, area.height) * 0.45);
  return { ...createImage(area, '', 1, 1, `${SHAPE_NAMES[mask]} frame`), mask, ...centered(area, size, size) };
}

export function createLine(area: Size, endCap: LineCap = 'none'): LineElement {
  const strokeWidth = Math.max(2, Math.round(Math.min(area.width, area.height) * 0.006));
  return {
    id: newId(),
    type: 'line',
    name: endCap === 'arrow' ? 'Arrow' : 'Line',
    ...centered(area, Math.round(area.width * 0.4), lineBoxHeight(strokeWidth)),
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    stroke: '#111111',
    strokeWidth,
    dash: 'solid',
    startCap: 'none',
    endCap,
  };
}

/** Lines get a box tall enough for their arrowheads, and to be easy to grab. */
export function lineBoxHeight(strokeWidth: number): number {
  return Math.max(16, strokeWidth * 4);
}

function centered(area: Size, w: number, h: number) {
  return { x: Math.round((area.width - w) / 2), y: Math.round((area.height - h) / 2), w, h };
}

/** Copies elements with fresh ids. Copied groups become new groups of their own. */
export function cloneElements(els: Element[], offset = 20): Element[] {
  const groups = new Map<string, string>();
  return els.map((el) => {
    const copy = cloneElement(el, offset);
    if (el.groupId) {
      if (!groups.has(el.groupId)) groups.set(el.groupId, newId());
      copy.groupId = groups.get(el.groupId);
    }
    return copy;
  });
}

/** Deep copy with a fresh id, offset so the copy is visible. */
export function cloneElement(el: Element, offset = 20): Element {
  return { ...structuredClone(el), id: newId(), x: el.x + offset, y: el.y + offset };
}

/** Create shape positioned at custom coordinates. */
export function createDefaultShape(shape: ShapeKind, x: number, y: number, fill = '#8b5cf6'): ShapeElement {
  const size = 150;
  return {
    id: newId(),
    type: 'shape',
    name: SHAPE_NAMES[shape],
    shape,
    x: Math.round(x - size / 2),
    y: Math.round(y - size / 2),
    w: size,
    h: size,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    fill,
    stroke: null,
    strokeWidth: 0,
    cornerRadius: 0,
  };
}

/** Create text positioned at custom coordinates. */
export function createDefaultText(x: number, y: number, text = 'Heading Text'): TextElement {
  const fontSize = 32;
  const w = 300;
  const h = Math.round(fontSize * 1.3);
  return {
    id: newId(),
    type: 'text',
    name: text,
    text,
    x: Math.round(x - w / 2),
    y: Math.round(y - h / 2),
    w,
    h,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    fontFamily: DEFAULT_FONT,
    fontSize,
    fontWeight: 700,
    fontStyle: 'normal',
    underline: false,
    color: '#111111',
    align: 'center',
    lineHeight: 1.2,
    letterSpacing: 0,
  };
}
