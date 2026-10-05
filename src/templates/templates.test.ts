import { describe, expect, it } from 'vitest';
import { BUNDLED_TEMPLATES } from './data';
import { templateToDoc, templateToPage } from './utils';

describe('Templates Library', () => {
  it('bundles at least 50 high-quality templates across categories', () => {
    expect(BUNDLED_TEMPLATES.length).toBeGreaterThanOrEqual(50);
  });

  it('covers all five required design categories', () => {
    const categories = new Set(BUNDLED_TEMPLATES.map((t) => t.category));
    expect(categories.has('Social')).toBe(true);
    expect(categories.has('Video')).toBe(true);
    expect(categories.has('Flyer')).toBe(true);
    expect(categories.has('Business Card')).toBe(true);
    expect(categories.has('Presentation')).toBe(true);
  });

  it('converts a template to a valid Doc with unique IDs', () => {
    const template = BUNDLED_TEMPLATES[0]!;
    const doc = templateToDoc(template);

    expect(doc.title).toBe(template.name);
    expect(doc.width).toBe(template.width);
    expect(doc.height).toBe(template.height);
    expect(doc.pages.length).toBe(1);
    expect(doc.pages[0]?.elements.length).toBe(template.elements.length);

    // Verify all element IDs in generated doc are non-empty and unique
    const ids = doc.pages[0]!.elements.map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('converts a template to a new Page for multi-page insertion', () => {
    const template = BUNDLED_TEMPLATES[10]!; // e.g. YT thumbnail or Flyer
    const page = templateToPage(template);

    expect(page.background).toBe(template.background);
    expect(page.elements.length).toBe(template.elements.length);
    expect(page.id).toBeTruthy();
  });
});
