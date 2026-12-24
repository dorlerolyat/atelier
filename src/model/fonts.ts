/**
 * Bundled font families. `fontList.json` is the single source of truth: it drives
 * the picker, `scripts/build-fonts.mjs` (which files ship) and PDF embedding.
 */
import fontList from './fontList.json';

export type FontCategory = 'sans-serif' | 'serif' | 'display' | 'handwriting' | 'monospace';
export type FontStyle = 'normal' | 'italic';

export interface FontMeta {
  id: string;
  name: string;
  /** CSS font-family value stored on text elements. */
  family: string;
  category: FontCategory;
  weights: number[];
  /** Weights that also have a real italic. */
  italics: number[];
  /** Not bundled: resolves to whatever the device provides. */
  system?: boolean;
}

/** One concrete font file: a family at a weight and style that really exists. */
export interface FontFace {
  font: FontMeta;
  weight: number;
  style: FontStyle;
}

const GENERIC: Record<FontCategory, string> = {
  'sans-serif': 'sans-serif',
  serif: 'serif',
  display: 'sans-serif',
  handwriting: 'cursive',
  monospace: 'monospace',
};

const SYSTEM_WEIGHTS = [400, 700];

export const CURATED_FONTS: FontMeta[] = [
  ...fontList.map((f) => {
    const category = f.category as FontCategory;
    return { ...f, category, family: `'${f.name}', ${GENERIC[category]}` };
  }),
  ...(
    [
      ['system-sans', 'System Sans', 'system-ui, -apple-system, sans-serif', 'sans-serif'],
      ['system-serif', 'System Serif', 'Georgia, serif', 'serif'],
      ['system-mono', 'System Monospace', 'ui-monospace, monospace', 'monospace'],
    ] as const
  ).map(([id, name, family, category]) => ({
    id,
    name,
    family,
    category,
    weights: SYSTEM_WEIGHTS,
    italics: SYSTEM_WEIGHTS,
    system: true,
  })),
];

export const DEFAULT_FONT = CURATED_FONTS.find((f) => f.id === 'inter')!.family;

const byName = new Map(CURATED_FONTS.map((f) => [f.name.toLowerCase(), f]));

/** Look up a font by its CSS family value. Only the first name in the stack counts. */
export function findFont(family: string): FontMeta | undefined {
  const first = family
    .split(',')[0]!
    .trim()
    .replace(/^['"]|['"]$/g, '');
  return byName.get(first.toLowerCase()) ?? CURATED_FONTS.find((f) => f.family === family);
}

/** Nearest available weight, following the CSS font-matching rules. */
export function nearestWeight(weights: number[], want: number): number {
  if (weights.includes(want)) return want;
  const lighter = weights.filter((w) => w < want).sort((a, b) => b - a);
  const heavier = weights.filter((w) => w > want).sort((a, b) => a - b);
  if (want >= 400 && want <= 500) {
    const upTo500 = heavier.filter((w) => w <= 500);
    return [...upTo500, ...lighter, ...heavier][0]!;
  }
  return (want < 400 ? [...lighter, ...heavier] : [...heavier, ...lighter])[0]!;
}

/**
 * The real font file used for a family/weight/style. Rendering with exactly this
 * face stops the browser faking bold or italic, which PDF and SVG can't reproduce.
 */
export function resolveFace(family: string, weight: number, style: FontStyle): FontFace | undefined {
  const font = findFont(family);
  if (!font || font.system) return undefined;
  if (style === 'italic' && font.italics.length) {
    return { font, weight: nearestWeight(font.italics, weight), style };
  }
  return { font, weight: nearestWeight(font.weights, weight), style: 'normal' };
}

type FontSpec = { fontFamily: string; fontWeight: number; fontStyle: FontStyle; text?: string };

const ready = new Set<string>();

function cssFont(spec: FontSpec): string {
  const face = resolveFace(spec.fontFamily, spec.fontWeight, spec.fontStyle);
  return `${face?.style ?? spec.fontStyle} ${face?.weight ?? spec.fontWeight} 16px ${spec.fontFamily}`;
}

/** Extended Latin lives in separate files, so it has to be requested by content. */
function cacheKey(spec: FontSpec): string {
  // eslint-disable-next-line no-control-regex
  return cssFont(spec) + (/[^\u0000-\u00ff]/.test(spec.text ?? '') ? '|ext' : '');
}

export function isFontReady(spec: FontSpec): boolean {
  return ready.has(cacheKey(spec));
}

/** Loads the files needed to draw `spec`. Resolves false if the browser couldn't. */
export async function loadFont(spec: FontSpec): Promise<boolean> {
  const key = cacheKey(spec);
  if (ready.has(key)) return true;
  if (typeof document === 'undefined' || !('fonts' in document)) return false;
  try {
    await document.fonts.load(cssFont(spec), spec.text || 'A');
    ready.add(key);
    return true;
  } catch (err) {
    console.warn(`Could not load ${spec.fontFamily}:`, err);
    ready.add(key); // Draw with the fallback instead of retrying forever.
    return false;
  }
}

export function ensureFontLoaded(fontFamily: string): Promise<boolean> {
  return loadFont({ fontFamily, fontWeight: 400, fontStyle: 'normal' });
}
