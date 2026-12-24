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
  Gradient,
  Group,
  Path,
  Rect,
  Shadow,
  Textbox,
  filters,
  loadSVGFromString,
  util,
  type FabricObject,
  type TFiller,
} from 'fabric';
import { FULL_CROP, coverCrop, type PixelCrop } from '@/model/crop';
import type {
  DocumentElement,
  Element,
  ElementPatch,
  GradientStyle,
  ImageElement,
  LineElement,
  ShapeElement,
  ShapeKind,
  SvgElement,
  TextElement,
} from '@/model/doc';
import { resolveFace } from '@/model/fonts';
import { SHAPE_PATHS } from '@/model/shapes';
import { resolveSrc } from '@/platform/assets';
import { imageControls, lineControls } from './controls';
import { LineObject } from './LineObject';
import { ShapePath } from './ShapePath';

const COMMON = {
  originX: 'center',
  originY: 'center',
  strokeUniform: true,
  lockScalingFlip: true,
  objectCaching: true,
  perPixelTargetFind: true,
  targetFindTolerance: 4,
} as const;

/** Drawn inside photo frames that don't have a photo yet. */
const EMPTY_FRAME = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#dbe4f0"/>' +
    '<circle cx="258" cy="142" r="26" fill="#fff"/><path d="M60 300 L160 170 L232 256 L268 218 L340 300 Z" fill="#a9bad1"/>' +
    '<path d="M0 300 H400 V400 H0 Z" fill="#a9bad1"/></svg>',
)}`;

/** Drawn when a picture can't be loaded, so the rest of the design still opens. */
const MISSING_PICTURE = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#fee2e2"/>' +
    '<path d="M150 150 L250 250 M250 150 L150 250" stroke="#dc2626" stroke-width="18" stroke-linecap="round"/></svg>',
)}`;

/** The picture or drawing an element is currently showing. When this changes, its object must be reloaded. */
export function displayedSrc(el: Element): string | null {
  if (el.type === 'image') return el.cutoutSrc || el.src || EMPTY_FRAME;
  if (el.type === 'document') return el.pages[el.currentPageIndex] ?? el.pages[0] ?? MISSING_PICTURE;
  return el.type === 'svg' ? el.svgString : null;
}

/** Kinds whose real object is only available after loading something. */
export function loadsAsync(el: Element): boolean {
  return el.type === 'image' || el.type === 'document' || el.type === 'svg';
}

async function loadPicture(src: string): Promise<FabricImage> {
  try {
    return await FabricImage.fromURL(await resolveSrc(src), { crossOrigin: 'anonymous' });
  } catch (err) {
    console.warn('Picture failed to load:', err);
    return FabricImage.fromURL(MISSING_PICTURE);
  }
}

export async function createFabricObjectAsync(el: Element): Promise<FabricObject> {
  if (!loadsAsync(el)) return createFabricObject(el);
  let obj: FabricObject;
  if (el.type === 'svg') {
    const parsed = await loadSVGFromString(el.svgString);
    const parts = parsed.objects.filter((o): o is FabricObject => o !== null);
    obj = new Group(withSvgFrame(parts, parsed.options), { ...COMMON });
  } else {
    obj = await loadPicture(displayedSrc(el)!);
    obj.set({ ...COMMON });
    if (el.type === 'image') obj.controls = imageControls();
  }
  applyElement(obj, el);
  return obj;
}

/** The invisible box around each icon, which can be given a background. */
const svgFrames = new WeakSet<FabricObject>();

/** Keep an icon's own margins, so every icon in a set lines up at the same size. */
function withSvgFrame(parts: FabricObject[], options: { width?: number; height?: number }): FabricObject[] {
  const { width, height } = options;
  if (!width || !height) return parts;
  const frame = new Rect({
    left: 0,
    top: 0,
    originX: 'left',
    originY: 'top',
    width,
    height,
    fill: null,
    strokeWidth: 0,
  });
  svgFrames.add(frame);
  return [frame, ...parts];
}

/** Creates the object right away. Pictures and icons get a placeholder until they load. */
export function createFabricObject(el: Element): FabricObject {
  let obj: FabricObject;
  switch (el.type) {
    case 'text':
      obj = new Textbox(el.text, { ...COMMON, splitByGrapheme: false });
      break;
    case 'line':
      obj = new LineObject({ ...COMMON, perPixelTargetFind: false, fill: null, strokeWidth: 0 });
      obj.controls = lineControls();
      break;
    case 'shape':
      obj = newShape(el.shape);
      break;
    default:
      obj = new Rect({ ...COMMON, fill: 'rgba(148, 163, 184, 0.25)', strokeWidth: 0 });
  }
  applyElement(obj, el);
  return obj;
}

function newShape(kind: ShapeKind): FabricObject {
  if (kind === 'rect') return new Rect({ ...COMMON });
  if (kind === 'ellipse') return new Ellipse({ ...COMMON });
  return new ShapePath(kind, { ...COMMON });
}

/** Push element state onto a Fabric object (idempotent). */
export function applyElement(obj: FabricObject, el: Element): void {
  obj.set({
    left: el.x + el.w / 2,
    top: el.y + el.h / 2,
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
  });

  if (obj instanceof Textbox && el.type === 'text') applyText(obj, el);
  else if (obj instanceof LineObject && el.type === 'line') applyLine(obj, el);
  else if (obj instanceof FabricImage && el.type === 'image') applyImage(obj, el);
  else if (obj instanceof FabricImage && el.type === 'document') applyDocument(obj, el);
  else if (obj instanceof Group && el.type === 'svg') applySvg(obj, el);
  else if (el.type === 'shape') applyShape(obj, el);
  else obj.set({ width: el.w, height: el.h }); // loading placeholder

  const s = el.shadow;
  const current = obj.shadow;
  if (s) {
    const same =
      current &&
      current.color === s.color &&
      current.blur === s.blur &&
      current.offsetX === s.offsetX &&
      current.offsetY === s.offsetY;
    // `nonScaling` keeps shadows the same size on stretched pictures and shapes.
    if (!same) obj.set({ shadow: new Shadow({ ...s, nonScaling: true }), dirty: true });
  } else if (current) obj.set({ shadow: null, dirty: true });
  obj.setCoords();
}

/** Fabric paint for a flat color or gradient on an object of the given unscaled size. */
export function toFill(
  color: string,
  gradient: GradientStyle | null | undefined,
  w: number,
  h: number,
): TFiller | string {
  if (!gradient) return color;
  const colorStops = gradient.stops.map((s) => ({ offset: s.offset, color: s.color }));
  if (gradient.type === 'radial') {
    const r = Math.hypot(w, h) / 2;
    return new Gradient({
      type: 'radial',
      coords: { x1: w / 2, y1: h / 2, r1: 0, x2: w / 2, y2: h / 2, r2: r },
      colorStops,
    });
  }
  // Long enough that the first and last colors land exactly on the corners, like CSS.
  const a = (gradient.angle * Math.PI) / 180;
  const [dx, dy] = [Math.cos(a), Math.sin(a)];
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  return new Gradient({
    type: 'linear',
    coords: { x1: w / 2 - dx * half, y1: h / 2 - dy * half, x2: w / 2 + dx * half, y2: h / 2 + dy * half },
    colorStops,
  });
}

function applyDocument(obj: FabricImage, el: DocumentElement) {
  obj.set({ scaleX: el.w / (obj.width || 1), scaleY: el.h / (obj.height || 1) });
}

function applyLine(obj: LineObject, el: LineElement) {
  obj.set({
    width: el.w,
    height: el.h,
    color: el.stroke,
    thickness: el.strokeWidth,
    dash: el.dash,
    startCap: el.startCap,
    endCap: el.endCap,
    dirty: true,
  });
}

function applyShape(obj: FabricObject, el: ShapeElement) {
  obj.set({ stroke: el.stroke ?? undefined, strokeWidth: el.stroke ? el.strokeWidth : 0 });
  if (obj instanceof Ellipse) {
    obj.set({ rx: el.w / 2, ry: el.h / 2, fill: toFill(el.fill, el.gradient, el.w, el.h) });
  } else if (obj instanceof Rect) {
    const r = Math.min(el.cornerRadius, el.w / 2, el.h / 2);
    obj.set({ width: el.w, height: el.h, rx: r, ry: r, fill: toFill(el.fill, el.gradient, el.w, el.h) });
  } else if (obj instanceof ShapePath) {
    obj.fitTo(el.w, el.h);
    obj.set({ fill: toFill(el.fill, el.gradient, el.w, el.h) });
  }
}

function applyText(obj: Textbox, el: TextElement) {
  const face = resolveFace(el.fontFamily, el.fontWeight, el.fontStyle);
  const props: Partial<Textbox> = {
    objectCaching: false,
    padding: 8,
    width: el.w,
    fontFamily: el.fontFamily,
    fontSize: el.fontSize,
    // Draw with a face that exists, so the browser never fakes bold or italic.
    fontWeight: face?.weight ?? el.fontWeight,
    fontStyle: face?.style ?? el.fontStyle,
    underline: el.underline,
    // Fabric's plain 'justify' also stretches the last line of a paragraph.
    textAlign: el.align === 'justify' ? 'justify-left' : el.align,
    lineHeight: el.lineHeight,
    charSpacing: el.letterSpacing,
    // The outline sits behind the letters, so it never eats into their shape.
    paintFirst: 'stroke',
    stroke: el.outline?.width ? el.outline.color : null,
    strokeWidth: 0,
    strokeLineJoin: 'round',
  };
  // Don't clobber the text while the user is typing in it.
  if (!obj.isEditing && obj.text !== el.text) props.text = el.text;
  obj.set(props);
  obj.initDimensions();
  // Set after measuring, so an outline doesn't change the size of the box.
  obj.set({ strokeWidth: el.outline?.width ? el.outline.width * 2 : 0 });
  obj.set({ fill: toFill(el.color, el.gradient, obj.width, obj.height) });
  // Text height is derived from content: anchor at the top so text grows downward.
  obj.set({ top: el.y + obj.height / 2 });
}

// ───────────────────────── pictures ─────────────────────────

const imageShapes = new WeakMap<FabricImage, Pick<ImageElement, 'mask' | 'cornerRadius'>>();
const appliedFilterKeys = new WeakMap<FabricObject, string>();

function applyImage(obj: FabricImage, el: ImageElement) {
  const natural = obj.getOriginalSize();
  // A frame without a photo always fills its shape with the placeholder.
  const crop = el.src ? (el.crop ?? FULL_CROP) : coverCrop(natural, { width: el.w, height: el.h });
  const width = crop.w * natural.width;
  const height = crop.h * natural.height;
  imageShapes.set(obj, { mask: el.mask, cornerRadius: el.cornerRadius });
  obj.set({ flipX: el.flipX, flipY: el.flipY });
  setPixelCrop(obj, {
    x: crop.x * natural.width,
    y: crop.y * natural.height,
    width,
    height,
    scaleX: el.w / width,
    scaleY: el.h / height,
  });

  // applyFilters() re-rasterizes the whole image, so skip it when filters are unchanged.
  const f = el.filters;
  const filterKey = `${f.brightness}|${f.contrast}|${f.saturation}|${f.blur}`;
  if (appliedFilterKeys.get(obj) === filterKey) return;
  appliedFilterKeys.set(obj, filterKey);
  const list: filters.BaseFilter<string>[] = [];
  if (f.brightness) list.push(new filters.Brightness({ brightness: f.brightness }));
  if (f.contrast) list.push(new filters.Contrast({ contrast: f.contrast }));
  if (f.saturation) list.push(new filters.Saturation({ saturation: f.saturation }));
  if (f.blur) list.push(new filters.Blur({ blur: f.blur }));
  obj.filters = list;
  obj.applyFilters();
  // Filtering resets the visible size to the whole picture.
  obj.set({ width, height });
}

export function getPixelCrop(obj: FabricImage): PixelCrop {
  return {
    x: obj.cropX,
    y: obj.cropY,
    width: obj.width,
    height: obj.height,
    scaleX: obj.scaleX,
    scaleY: obj.scaleY,
  };
}

/** Show part of a picture, keeping its mask or rounded corners fitted to the visible box. */
export function setPixelCrop(obj: FabricImage, crop: PixelCrop): void {
  obj.set({
    cropX: crop.x,
    cropY: crop.y,
    width: crop.width,
    height: crop.height,
    scaleX: crop.scaleX,
    scaleY: crop.scaleY,
    clipPath: imageClip(obj, crop),
    dirty: true,
  });
}

/** The mask of a picture, in its own unscaled pixels. */
function imageClip(obj: FabricImage, { width, height, scaleX, scaleY }: PixelCrop): FabricObject | undefined {
  const { mask, cornerRadius = 0 } = imageShapes.get(obj) ?? {};
  const base = { originX: 'center', originY: 'center', left: 0, top: 0, strokeWidth: 0 } as const;
  if (mask === 'ellipse') return new Ellipse({ ...base, rx: width / 2, ry: height / 2 });
  if (mask && mask !== 'rect') {
    const path = new Path(SHAPE_PATHS[mask], { ...base });
    path.set({ scaleX: width / path.width, scaleY: height / path.height });
    return path;
  }
  const r = Math.min(cornerRadius, (width * scaleX) / 2, (height * scaleY) / 2);
  return r > 0 ? new Rect({ ...base, width, height, rx: r / scaleX, ry: r / scaleY }) : undefined;
}

// ───────────────────────── icons ─────────────────────────

function applySvg(obj: Group, el: SvgElement) {
  obj.set({ scaleX: el.w / (obj.width || el.w), scaleY: el.h / (obj.height || el.h) });
  obj.forEachObject((child) => {
    if (svgFrames.has(child)) {
      child.set({ fill: el.background || null });
      return;
    }
    const paint = originalPaint(child);
    // Recolor only what was painted: outline icons must stay outlines.
    child.set({
      fill: paint.fill ? el.fill || paint.fill : null,
      stroke: paint.fill || paint.stroke ? (el.stroke ?? (paint.stroke ? el.fill || paint.stroke : null)) : null,
      strokeWidth: el.stroke ? el.strokeWidth : paint.strokeWidth,
    });
  });
  obj.set({ dirty: true });
}

interface Paint {
  fill: string | null;
  stroke: string | null;
  strokeWidth: number;
}

const originalPaints = new WeakMap<FabricObject, Paint>();

/** How a path was painted in the source SVG, remembered from before any recoloring. */
function originalPaint(child: FabricObject): Paint {
  let paint = originalPaints.get(child);
  if (!paint) {
    const color = (v: unknown) => (typeof v === 'string' && v && v !== 'none' && v !== 'transparent' ? v : null);
    paint = { fill: color(child.fill), stroke: color(child.stroke), strokeWidth: child.strokeWidth };
    originalPaints.set(child, paint);
  }
  return paint;
}

// ───────────────────────── canvas → element ─────────────────────────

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
  if (el.type === 'line') {
    // Thickness has its own control, so resizing only changes the length.
    patch.h = el.h;
    patch.y = round(g.y + g.h / 2 - el.h / 2);
  }
  if (el.type === 'image' && el.src && obj instanceof FabricImage) {
    const natural = obj.getOriginalSize();
    const crop = {
      x: obj.cropX / natural.width,
      y: obj.cropY / natural.height,
      w: obj.width / natural.width,
      h: obj.height / natural.height,
    };
    const old = el.crop ?? FULL_CROP;
    const changed = (['x', 'y', 'w', 'h'] as const).some((k) => Math.abs(crop[k] - old[k]) > 1e-4);
    if (changed) patch.crop = crop.w > 0.9999 && crop.h > 0.9999 ? null : crop;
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
