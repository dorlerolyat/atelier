import { describe, expect, it } from 'vitest';
import { coverCrop, cropZoom, panCrop, resizeCropSide, zoomCrop } from './crop';

const wide = { width: 400, height: 200 };
const square = { width: 100, height: 100 };

describe('crop', () => {
  it('covers a box without stretching', () => {
    expect(coverCrop(wide, square)).toEqual({ x: 0.25, y: 0, w: 0.5, h: 1 });
    expect(coverCrop({ width: 200, height: 400 }, square)).toEqual({ x: 0, y: 0.25, w: 1, h: 0.5 });
  });

  it('reveals hidden picture before enlarging it', () => {
    const crop = { x: 100, y: 0, width: 200, height: 200, scaleX: 0.5, scaleY: 0.5 };
    // 150 page px = 300 picture px: enough hidden picture to the right.
    expect(resizeCropSide(crop, wide, 'x', 150, false)).toMatchObject({ x: 100, width: 300, scaleX: 0.5 });
    // 400 page px needs 800 picture px but only 400 exist, so it doubles in size.
    const big = resizeCropSide(crop, wide, 'x', 400, false);
    expect(big).toMatchObject({ x: 0, width: 400, scaleX: 1, scaleY: 1, height: 100 });
    expect(big.height * big.scaleY).toBe(crop.height * crop.scaleY); // The other side keeps its size.
  });

  it('keeps the far edge still when dragging the near one', () => {
    const crop = { x: 100, y: 0, width: 200, height: 200, scaleX: 1, scaleY: 1 };
    const next = resizeCropSide(crop, wide, 'x', 50, true);
    expect(next.x + next.width).toBe(300);
  });

  it('never pans past the edge of the picture', () => {
    const crop = { x: 100, y: 0, width: 200, height: 200, scaleX: 1, scaleY: 1 };
    expect(panCrop(crop, wide, 50, 50)).toMatchObject({ x: 50, y: 0 });
    expect(panCrop(crop, wide, 999, 0).x).toBe(0);
    expect(panCrop(crop, wide, -999, 0).x).toBe(200);
  });

  it('zooms around the center and reports the same zoom back', () => {
    const crop = zoomCrop(null, wide, square, 2);
    expect(crop).toEqual({ x: 0.375, y: 0.25, w: 0.25, h: 0.5 });
    expect(cropZoom(crop, wide, square)).toBe(2);
  });
});
