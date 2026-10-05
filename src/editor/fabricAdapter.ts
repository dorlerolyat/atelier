/**
 * Translates between Atelier elements and Fabric.js objects.
 *
 * All Fabric objects use a center origin, so (left, top) is the box center.
 * That matches the doc convention (rotation around the center) and keeps
 * conversions simple.
 */
import { Ellipse, Rect, Textbox, Triangle, util, type FabricObject } from 'fabric';
import type { Element, ElementPatch, ShapeElement, TextElement } from '@/model/doc';

const COMMON = {
  originX: 'center',
  originY: 'center',
  strokeUniform: true,
  lockScalingFlip: true,
  objectCaching: true,
} as const;

export function createFabricObject(el: Element): FabricObject {
  let obj: FabricObject;
  if (el.type === 'text') {
    obj = new Textbox(el.text, { ...COMMON, splitByGrapheme: false });
  } else if (el.shape === 'ellipse') {
    obj = new Ellipse({ ...COMMON });
  } else if (el.shape === 'triangle') {
    obj = new Triangle({ ...COMMON });
  } else {
    obj = new Rect({ ...COMMON });
  }
  applyElement(obj, el);
  return obj;
}

/** Push element state onto a Fabric object (idempotent). */
export function applyElement(obj: FabricObject, el: Element): void {
  const common = {
    angle: el.rotation,
    opacity: el.opacity,
    visible: !el.hidden,
    evented: !el.hidden,
    lockMovementX: el.locked,
    lockMovementY: el.locked,
    lockRotation: el.locked,
    lockScalingX: el.locked,
    lockScalingY: el.locked,
    hasControls: !el.locked,
    scaleX: 1,
    scaleY: 1,
  };

  if (el.type === 'text') {
    applyText(obj as Textbox, el, common);
  } else {
    applyShape(obj, el, common);
  }
  obj.setCoords();
}

function applyShape(obj: FabricObject, el: ShapeElement, common: object) {
  const style = {
    fill: el.fill,
    stroke: el.stroke ?? undefined,
    strokeWidth: el.stroke ? el.strokeWidth : 0,
  };
  const pos = { left: el.x + el.w / 2, top: el.y + el.h / 2 };
  if (obj instanceof Ellipse) {
    obj.set({ ...common, ...style, ...pos, rx: el.w / 2, ry: el.h / 2 });
  } else if (obj instanceof Rect) {
    const r = Math.min(el.cornerRadius, el.w / 2, el.h / 2);
    obj.set({ ...common, ...style, ...pos, width: el.w, height: el.h, rx: r, ry: r });
  } else {
    obj.set({ ...common, ...style, ...pos, width: el.w, height: el.h });
  }
}

function applyText(obj: Textbox, el: TextElement, common: object) {
  const props: Partial<Textbox> = {
    ...common,
    width: el.w,
    fontFamily: el.fontFamily,
    fontSize: el.fontSize,
    fontWeight: el.fontWeight,
    fontStyle: el.fontStyle,
    underline: el.underline,
    fill: el.color,
    textAlign: el.align,
    lineHeight: el.lineHeight,
    charSpacing: el.letterSpacing,
  };
  // Don't clobber the text while the user is typing in it.
  if (!obj.isEditing && obj.text !== el.text) props.text = el.text;
  obj.set(props);
  obj.initDimensions();
  // Text height is derived from content: anchor at the top so text grows downward.
  obj.set({ left: el.x + el.w / 2, top: el.y + obj.height / 2 });
}

export interface Geometry {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

/** Absolute geometry of an object on the page, including when nested in an ActiveSelection. */
export function readGeometry(obj: FabricObject): Geometry {
  const d = util.qrDecompose(obj.calcTransformMatrix());
  const scaleX = Math.abs(d.scaleX);
  const scaleY = Math.abs(d.scaleY);
  const w = obj.width * scaleX;
  const h = obj.height * scaleY;
  return { x: d.translateX - w / 2, y: d.translateY - h / 2, w, h, rotation: normalizeAngle(d.angle), scaleX, scaleY };
}

/** Patch describing how the user changed an element via direct manipulation. */
export function readElementPatch(obj: FabricObject, el: Element): ElementPatch {
  const g = readGeometry(obj);
  const patch: ElementPatch = {
    x: round(g.x),
    y: round(g.y),
    w: round(g.w),
    h: round(g.h),
    rotation: round(g.rotation),
  };
  if (el.type === 'text') {
    const tb = obj as Textbox;
    // Corner scaling grows the font; side handles only change width (Fabric resets scale for those).
    if (Math.abs(g.scaleY - 1) > 1e-3) patch.fontSize = round(el.fontSize * g.scaleY);
    patch.text = tb.text;
  }
  return patch;
}

function normalizeAngle(a: number): number {
  const n = a % 360;
  return n < 0 ? n + 360 : n;
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
