import type { ShapeKind } from './doc';

/** Shape outlines in a 100 × 100 box, shared by shapes and photo frames. */
export const SHAPE_PATHS: Record<Exclude<ShapeKind, 'rect' | 'ellipse'>, string> = {
  triangle: 'M50 0 L100 100 L0 100 Z',
  diamond: 'M50 0 L100 50 L50 100 L0 50 Z',
  pentagon: 'M50 0 L100 38 L81 100 L19 100 L0 38 Z',
  hexagon: 'M25 0 L75 0 L100 50 L75 100 L25 100 L0 50 Z',
  star: 'M50 0 L61.8 38.2 L100 38.2 L69.1 61.8 L80.9 100 L50 76.4 L19.1 100 L30.9 61.8 L0 38.2 L38.2 38.2 Z',
  heart:
    'M50 100 C20 76 0 57 0 30 C0 12 13 0 28 0 C38 0 46 5 50 14 C54 5 62 0 72 0 C87 0 100 12 100 30 C100 57 80 76 50 100 Z',
  blob: 'M56 1 C76 -2 96 14 99 36 C102 58 92 72 80 85 C68 98 46 103 28 96 C10 89 -1 70 0 50 C1 30 12 20 24 12 C34 5 44 3 56 1 Z',
  arch: 'M0 100 L0 50 C0 22.4 22.4 0 50 0 C77.6 0 100 22.4 100 50 L100 100 Z',
  speech:
    'M10 0 L90 0 C95.5 0 100 4.5 100 10 L100 66 C100 71.5 95.5 76 90 76 L44 76 L24 100 L24 76 L10 76 C4.5 76 0 71.5 0 66 L0 10 C0 4.5 4.5 0 10 0 Z',
  arrow: 'M0 30 L60 30 L60 0 L100 50 L60 100 L60 70 L0 70 Z',
};

export const SHAPE_NAMES: Record<ShapeKind, string> = {
  rect: 'Rectangle',
  ellipse: 'Ellipse',
  triangle: 'Triangle',
  diamond: 'Diamond',
  pentagon: 'Pentagon',
  hexagon: 'Hexagon',
  star: 'Star',
  heart: 'Heart',
  blob: 'Blob',
  arch: 'Arch',
  speech: 'Speech bubble',
  arrow: 'Block arrow',
};
