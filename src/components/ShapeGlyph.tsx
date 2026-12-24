import type { ShapeKind } from '@/model/doc';
import { SHAPE_PATHS } from '@/model/shapes';

/** Small drawing of a shape for buttons and lists. */
export function ShapeGlyph({ shape, className }: { shape: ShapeKind; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor" aria-hidden="true">
      {shape === 'rect' ? (
        <rect width="100" height="100" rx="6" />
      ) : shape === 'ellipse' ? (
        <circle cx="50" cy="50" r="50" />
      ) : (
        <path d={SHAPE_PATHS[shape]} />
      )}
    </svg>
  );
}
