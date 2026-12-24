/** Short builders for template elements. See CONTRIBUTING.md for how to add a template. */
import { coverCrop } from '@/model/crop';
import type {
  GradientStyle,
  ImageElement,
  LineElement,
  ShapeElement,
  ShapeKind,
  SvgElement,
  TextElement,
} from '@/model/doc';
import { createImage, createLine, createShape, createSvg, createText, lineBoxHeight } from '@/model/factory';
import { SHAPE_NAMES } from '@/model/shapes';
import { ART_SIZE, GLYPHS } from './art';

const AREA = { width: 1000, height: 1000 };

const FONTS = {
  inter: "'Inter', sans-serif",
  anton: "'Anton', sans-serif",
  archivo: "'Archivo Black', sans-serif",
  bebas: "'Bebas Neue', sans-serif",
  caveat: "'Caveat', cursive",
  cormorant: "'Cormorant Garamond', serif",
  dmSerif: "'DM Serif Display', serif",
  dmSans: "'DM Sans', sans-serif",
  fraunces: "'Fraunces', serif",
  fredoka: "'Fredoka', sans-serif",
  grotesk: "'Space Grotesk', sans-serif",
  marker: "'Permanent Marker', cursive",
  montserrat: "'Montserrat', sans-serif",
  outfit: "'Outfit', sans-serif",
  poppins: "'Poppins', sans-serif",
  righteous: "'Righteous', sans-serif",
  vibes: "'Great Vibes', cursive",
};
export type FontKey = keyof typeof FONTS;

/** Text whose top left corner is at (x, y). Starts left-aligned at normal weight. */
export function text(
  value: string,
  font: FontKey,
  [x, y, w]: [number, number, number],
  fontSize: number,
  color: string,
  opts: Partial<TextElement> = {},
): TextElement {
  const lineHeight = opts.lineHeight ?? 1.2;
  return {
    ...createText(AREA, 'body'),
    name: value.replace(/\s+/g, ' ').slice(0, 40),
    text: value,
    x,
    y,
    w,
    h: Math.round(value.split('\n').length * fontSize * lineHeight),
    fontFamily: FONTS[font],
    fontWeight: 400,
    fontSize,
    color,
    align: 'left',
    lineHeight,
    ...opts,
  };
}

type Box = [x: number, y: number, w: number, h: number];
const place = ([x, y, w, h]: Box) => ({ x, y, w, h });

export function shape(kind: ShapeKind, box: Box, fill: string, opts: Partial<ShapeElement> = {}): ShapeElement {
  return { ...createShape(AREA, kind, fill), ...place(box), ...opts };
}

/** A picture in a frame, filled with placeholder art until someone drops a photo on it. */
export function photo(mask: ShapeKind, box: Box, src: string, opts: Partial<ImageElement> = {}): ImageElement {
  return {
    ...createImage(AREA, src, 1, 1, mask === 'rect' ? 'Photo' : `${SHAPE_NAMES[mask]} photo`),
    ...place(box),
    mask,
    crop: coverCrop(ART_SIZE, { width: box[2], height: box[3] }),
    ...opts,
  };
}

/** A line from (x, y), `w` long. Rotate it with `rotation`. */
export function line(
  x: number,
  y: number,
  w: number,
  stroke: string,
  strokeWidth: number,
  opts: Partial<LineElement> = {},
): LineElement {
  const h = lineBoxHeight(strokeWidth);
  return { ...createLine(AREA, opts.endCap), x, y: y - h / 2, w, h, stroke, strokeWidth, ...opts };
}

export function icon(name: keyof typeof GLYPHS, x: number, y: number, size: number, color: string): SvgElement {
  return { ...createSvg(AREA, GLYPHS[name], `${name} icon`, color), x, y, w: size, h: size };
}

export function fade(angle: number, ...colors: string[]): GradientStyle {
  return { type: 'linear', angle, stops: colors.map((color, i) => ({ offset: i / (colors.length - 1), color })) };
}
