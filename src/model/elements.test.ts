import { describe, expect, it } from 'vitest';
import { createDoc, createImage, createSvg } from './factory';
import { SIZE_PRESETS } from './presets';

describe('Image & Vector Element Models', () => {
  it('creates an image element with default filters and dimensions', () => {
    const doc = createDoc(SIZE_PRESETS[0]!);
    const img = createImage(
      doc,
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      800,
      600,
    );

    expect(img.type).toBe('image');
    expect(img.filters.brightness).toBe(0);
    expect(img.filters.contrast).toBe(0);
    expect(img.flipX).toBe(false);
    expect(img.w).toBeGreaterThan(0);
    expect(img.h).toBeGreaterThan(0);
  });

  it('creates an SVG element with custom fill and dimensions', () => {
    const doc = createDoc(SIZE_PRESETS[0]!);
    const svg = createSvg(
      doc,
      '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>',
      'Circle Icon',
      '#ef4444',
    );

    expect(svg.type).toBe('svg');
    expect(svg.fill).toBe('#ef4444');
    expect(svg.name).toBe('Circle Icon');
  });
});
