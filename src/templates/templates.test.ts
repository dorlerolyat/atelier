import { describe, expect, it } from 'vitest';
import { findFont, resolveFace } from '@/model/fonts';
import { TEMPLATES } from '.';
import { TEMPLATE_CATEGORIES } from './types';
import { searchTemplates, templateToDoc } from './utils';

describe('templates', () => {
  it('has something in every category, with unique ids', () => {
    for (const category of TEMPLATE_CATEGORIES) {
      expect(TEMPLATES.some((t) => t.category === category)).toBe(true);
    }
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
  });

  it.each(TEMPLATES.map((t) => [t.id, t] as const))('%s only uses fonts and weights that ship', (_, t) => {
    for (const el of t.pages.flatMap((p) => p.elements)) {
      if (el.type !== 'text') continue;
      expect(findFont(el.fontFamily), el.fontFamily).toBeDefined();
      expect(resolveFace(el.fontFamily, el.fontWeight, el.fontStyle)?.weight, el.text).toBe(el.fontWeight);
    }
  });

  it('gives every copy its own ids', () => {
    const [a, b] = [templateToDoc(TEMPLATES[0]!), templateToDoc(TEMPLATES[0]!)];
    const ids = [a, b].flatMap((d) => [d.id, ...d.pages.flatMap((p) => [p.id, ...p.elements.map((e) => e.id)])]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('finds templates by any of their words', () => {
    expect(searchTemplates(TEMPLATES, 'youtube number').map((t) => t.id)).toEqual(['seven-tools']);
    expect(searchTemplates(TEMPLATES, '', 'Business card')).toHaveLength(3);
  });
});
