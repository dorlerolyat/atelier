import type { Doc, Element, GradientStyle } from './doc';

export function gradientCss(g: GradientStyle): string {
  const stops = g.stops.map((s) => `${s.color} ${s.offset * 100}%`).join(', ');
  return g.type === 'radial' ? `radial-gradient(circle, ${stops})` : `linear-gradient(${g.angle + 90}deg, ${stops})`;
}

function elementColors(el: Element): (string | null | undefined)[] {
  const gradient = 'gradient' in el ? (el.gradient?.stops.map((s) => s.color) ?? []) : [];
  switch (el.type) {
    case 'text':
      return [...(gradient.length ? gradient : [el.color]), el.outline?.color];
    case 'shape':
      return [...(gradient.length ? gradient : [el.fill]), el.stroke];
    case 'svg':
      return [el.fill, el.stroke, el.background];
    case 'line':
      return [el.stroke];
    default:
      return [];
  }
}

/** Colors a design already uses, most used first. */
export function docColors(doc: Doc): string[] {
  const uses = new Map<string, number>();
  for (const page of doc.pages) {
    const background = page.gradient?.stops.map((s) => s.color) ?? [page.background];
    for (const color of [...background, ...page.elements.flatMap(elementColors)]) {
      const hex = color?.toLowerCase();
      if (hex && /^#[0-9a-f]{6}$/.test(hex)) uses.set(hex, (uses.get(hex) ?? 0) + 1);
    }
  }
  return [...uses].sort((a, b) => b[1] - a[1]).map(([color]) => color);
}
