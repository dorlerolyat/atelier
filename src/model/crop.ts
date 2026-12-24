import type { CropRect, Size } from './doc';

export const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 };

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** The largest centered crop of a picture that fills a box without stretching. */
export function coverCrop(natural: Size, box: Size): CropRect {
  const picture = natural.width / natural.height;
  const target = box.width / box.height;
  const w = picture > target ? target / picture : 1;
  const h = picture > target ? 1 : picture / target;
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

/** A crop in picture pixels, and how much it is scaled on the page. */
export interface PixelCrop {
  x: number;
  y: number;
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
}

/**
 * Drag one side of a picture to `boxSize` page pixels. Hidden parts of the
 * picture are revealed first; once it runs out, the picture is enlarged to fill.
 * `anchorEnd` keeps the right/bottom edge of the crop still instead of the left/top.
 */
export function resizeCropSide(
  crop: PixelCrop,
  natural: Size,
  axis: 'x' | 'y',
  boxSize: number,
  anchorEnd: boolean,
): PixelCrop {
  const horizontal = axis === 'x';
  const [full, otherFull] = horizontal ? [natural.width, natural.height] : [natural.height, natural.width];
  const [start, size, scale] = horizontal ? [crop.x, crop.width, crop.scaleX] : [crop.y, crop.height, crop.scaleY];
  const [otherStart, otherSize, otherScale] = horizontal
    ? [crop.y, crop.height, crop.scaleY]
    : [crop.x, crop.width, crop.scaleX];

  const wanted = Math.max(1, boxSize) / scale;
  const grow = Math.max(1, wanted / full);
  const nextSize = Math.min(wanted, full);
  const nextStart = clamp(anchorEnd ? start + size - nextSize : start, 0, full - nextSize);
  const nextOther = otherSize / grow;
  const nextOtherStart = clamp(otherStart + (otherSize - nextOther) / 2, 0, otherFull - nextOther);

  return horizontal
    ? {
        x: nextStart,
        width: nextSize,
        scaleX: scale * grow,
        y: nextOtherStart,
        height: nextOther,
        scaleY: otherScale * grow,
      }
    : {
        y: nextStart,
        height: nextSize,
        scaleY: scale * grow,
        x: nextOtherStart,
        width: nextOther,
        scaleX: otherScale * grow,
      };
}

/** Slide the picture behind its box. `dx`, `dy` are how far the picture moves, in picture pixels. */
export function panCrop(crop: PixelCrop, natural: Size, dx: number, dy: number): PixelCrop {
  return {
    ...crop,
    x: clamp(crop.x - dx, 0, natural.width - crop.width),
    y: clamp(crop.y - dy, 0, natural.height - crop.height),
  };
}

/** How far a crop is zoomed in, where 1 shows as much of the picture as the box allows. */
export function cropZoom(crop: CropRect | null | undefined, natural: Size, box: Size): number {
  return coverCrop(natural, box).w / (crop ?? FULL_CROP).w;
}

/** Zoom a crop around its center, keeping the box filled. */
export function zoomCrop(crop: CropRect | null | undefined, natural: Size, box: Size, zoom: number): CropRect {
  const from = crop ?? FULL_CROP;
  const widest = coverCrop(natural, box);
  const w = widest.w / Math.max(1, zoom);
  const h = widest.h / Math.max(1, zoom);
  return {
    x: clamp(from.x + (from.w - w) / 2, 0, 1 - w),
    y: clamp(from.y + (from.h - h) / 2, 0, 1 - h),
    w,
    h,
  };
}
