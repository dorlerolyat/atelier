/**
 * Translates between Atelier elements and Fabric.js objects.
 *
 * All Fabric objects use a center origin, so (left, top) is the box center.
 * That matches the doc convention (rotation around the center) and keeps
 * conversions simple.
 */
import {
  Ellipse,
  FabricImage,
  Group,
  Rect,
  Textbox,
  Triangle,
  filters,
  loadSVGFromString,
  util,
  type FabricObject,
} from 'fabric';
import type {
  DocumentElement,
  Element,
  ElementPatch,
  ImageElement,
  ShapeElement,
  SvgElement,
  TextElement,
} from '@/model/doc';

const COMMON = {
  originX: 'center',
  originY: 'center',
  strokeUniform: true,
  lockScalingFlip: true,
  objectCaching: true,
} as const;

export async function createFabricObjectAsync(el: Element): Promise<FabricObject> {
  let obj: FabricObject;
  if (el.type === 'text') {
    obj = new Textbox(el.text, { ...COMMON, splitByGrapheme: false });
    applyElement(obj, el);
  } else if (el.type === 'image') {
    const img = await FabricImage.fromURL(el.src, { crossOrigin: 'anonymous' });
    img.set({ ...COMMON });
    applyElement(img, el);
    obj = img;
  } else if (el.type === 'document') {
    if (el.pages.length > 1) {
      const pageImages: FabricImage[] = [];
      let currentY = 0;
      const gap = 16;
      for (const pageSrc of el.pages) {
        const img = await FabricImage.fromURL(pageSrc, { crossOrigin: 'anonymous' });
        const aspect = (img.height || 1) / (img.width || 1);
        const w = el.w;
        const h = Math.round(w * aspect);
        img.set({
          left: 0,
          top: currentY,
          scaleX: w / (img.width || 1),
          scaleY: h / (img.height || 1),
          originX: 'left',
          originY: 'top',
        });
        pageImages.push(img);
        currentY += h + gap;
      }
      obj = new Group(pageImages, { ...COMMON });
      applyElement(obj, el);
    } else {
      const pageSrc = el.pages[el.currentPageIndex] || el.pages[0] || '';
      const img = await FabricImage.fromURL(pageSrc, { crossOrigin: 'anonymous' });
      img.set({ ...COMMON });
      applyElement(img, el);
      obj = img;
    }
  } else if (el.type === 'svg') {
    const parsed = await loadSVGFromString(el.svgString);
    const validObjects = parsed.objects.filter((o): o is FabricObject => o !== null);
    obj = new Group(validObjects, { ...COMMON });
    applyElement(obj, el);
  } else if (el.shape === 'ellipse') {
    obj = new Ellipse({ ...COMMON });
    applyElement(obj, el);
  } else if (el.shape === 'triangle') {
    obj = new Triangle({ ...COMMON });
    applyElement(obj, el);
  } else {
    obj = new Rect({ ...COMMON });
    applyElement(obj, el);
  }
  return obj;
}

/** Synchronous creation fallback for shapes & text */
export function createFabricObject(el: Element): FabricObject {
  let obj: FabricObject;
  if (el.type === 'text') {
    obj = new Textbox(el.text, { ...COMMON, splitByGrapheme: false });
  } else if (el.type === 'image' || el.type === 'document') {
    // Placeholder image until async load completes
    obj = new Rect({ ...COMMON, width: el.w, height: el.h, fill: '#374151' });
  } else if (el.type === 'svg') {
    obj = new Rect({ ...COMMON, width: el.w, height: el.h, fill: el.fill });
  } else if (el.type === 'shape' && el.shape === 'ellipse') {
    obj = new Ellipse({ ...COMMON });
  } else if (el.type === 'shape' && el.shape === 'triangle') {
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
  } else if (el.type === 'image') {
    applyImage(obj, el, common);
  } else if (el.type === 'document') {
    applyDocument(obj, el, common);
  } else if (el.type === 'svg') {
    applySvg(obj, el, common);
  } else if (el.type === 'shape') {
    applyShape(obj, el, common);
  }
  obj.setCoords();
}

function applyDocument(obj: FabricObject, el: DocumentElement, common: object) {
  const scaleX = el.w / (obj.width || 1);
  const scaleY = el.h / (obj.height || 1);
  obj.set({
    ...common,
    left: el.x + el.w / 2,
    top: el.y + el.h / 2,
    scaleX,
    scaleY,
  });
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

function applyImage(obj: FabricObject, el: ImageElement, common: object) {
  const pos = { left: el.x + el.w / 2, top: el.y + el.h / 2 };
  obj.set({
    ...common,
    ...pos,
    flipX: el.flipX,
    flipY: el.flipY,
  });

  if (obj instanceof FabricImage) {
    const nativeW = obj.width || el.w;
    const nativeH = obj.height || el.h;
    obj.set({
      scaleX: el.w / nativeW,
      scaleY: el.h / nativeH,
    });

    // Apply image filters
    const filterList: filters.BaseFilter<string>[] = [];
    if (el.filters.brightness !== 0) {
      filterList.push(new filters.Brightness({ brightness: el.filters.brightness }));
    }
    if (el.filters.contrast !== 0) {
      filterList.push(new filters.Contrast({ contrast: el.filters.contrast }));
    }
    if (el.filters.saturation !== 0) {
      filterList.push(new filters.Saturation({ saturation: el.filters.saturation }));
    }
    if (el.filters.blur !== 0) {
      filterList.push(new filters.Blur({ blur: el.filters.blur }));
    }
    obj.filters = filterList;
    obj.applyFilters();
  } else {
    obj.set({ width: el.w, height: el.h });
  }
}

function applySvg(obj: FabricObject, el: SvgElement, common: object) {
  const pos = { left: el.x + el.w / 2, top: el.y + el.h / 2 };
  const nativeW = obj.width || el.w;
  const nativeH = obj.height || el.h;
  obj.set({
    ...common,
    ...pos,
    scaleX: el.w / nativeW,
    scaleY: el.h / nativeH,
  });

  if (obj instanceof Group) {
    obj.forEachObject((child) => {
      if (el.fill) child.set({ fill: el.fill });
      if (el.stroke) child.set({ stroke: el.stroke, strokeWidth: el.strokeWidth });
    });
  }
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
