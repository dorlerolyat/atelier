import { Path, Point, util, type TSimplePathData } from 'fabric';
import type { ShapeKind } from '@/model/doc';
import { SHAPE_PATHS } from '@/model/shapes';

type CacheSize = ReturnType<Path['_getCacheCanvasDimensions']>;

/** Room for whatever is painted outside an object's box, which Fabric's cache would cut off. */
export function padCache(size: CacheSize, pad: number): CacheSize {
  return {
    ...size,
    width: Math.ceil(size.width + pad * 2 * size.zoomX),
    height: Math.ceil(size.height + pad * 2 * size.zoomY),
  };
}

/**
 * A shape whose outline is redrawn at its real size instead of being stretched,
 * so borders keep their thickness on the canvas and in every export.
 */
export class ShapePath extends Path {
  private readonly unit: { path: TSimplePathData; width: number; height: number };

  constructor(kind: Exclude<ShapeKind, 'rect' | 'ellipse'>, options: object) {
    super(SHAPE_PATHS[kind], options);
    this.unit = { path: this.path, width: this.width, height: this.height };
  }

  fitTo(w: number, h: number): void {
    if (Math.abs(this.width - w) < 1e-3 && Math.abs(this.height - h) < 1e-3) return;
    const { left, top } = this;
    this.path = util.transformPath(
      this.unit.path,
      [w / this.unit.width, 0, 0, h / this.unit.height, 0, 0],
      new Point(0, 0),
    );
    this.setBoundingBox();
    this.set({ left, top, dirty: true });
  }

  /** Sharp corners push the border out by up to `strokeMiterLimit` half-widths. */
  override _getCacheCanvasDimensions(): CacheSize {
    return padCache(super._getCacheCanvasDimensions(), (this.strokeWidth * this.strokeMiterLimit) / 2);
  }
}
