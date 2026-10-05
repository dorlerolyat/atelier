import { describe, expect, it } from 'vitest';
import { CURATED_FONTS, ensureFontLoaded } from './fonts';

describe('Font Metadata & Loader', () => {
  it('contains curated open source font families across categories', () => {
    expect(CURATED_FONTS.length).toBeGreaterThan(10);
    const categories = new Set(CURATED_FONTS.map((f) => f.category));
    expect(categories.has('sans-serif')).toBe(true);
    expect(categories.has('serif')).toBe(true);
    expect(categories.has('display')).toBe(true);
    expect(categories.has('handwriting')).toBe(true);
    expect(categories.has('monospace')).toBe(true);
  });

  it('safely handles font loading requests', async () => {
    const loaded = await ensureFontLoaded('Inter, sans-serif');
    expect(typeof loaded).toBe('boolean');
  });
});
