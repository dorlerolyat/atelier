/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUNDLED_TEMPLATES } from '@/templates/data';
import { woffToTtf } from '@/platform/woff';
import { CURATED_FONTS, DEFAULT_FONT, findFont, nearestWeight, resolveFace } from './fonts';

describe('fonts', () => {
  it('covers every category', () => {
    const categories = new Set(CURATED_FONTS.map((f) => f.category));
    expect(categories).toEqual(new Set(['sans-serif', 'serif', 'display', 'handwriting', 'monospace']));
  });

  it('picks the nearest weight like CSS does', () => {
    expect(nearestWeight([400, 700], 600)).toBe(700);
    expect(nearestWeight([400, 700], 500)).toBe(400);
    expect(nearestWeight([400, 700], 300)).toBe(400);
    expect(nearestWeight([400], 900)).toBe(400);
  });

  it('never resolves to a face that would have to be faked', () => {
    expect(resolveFace("'Bebas Neue', sans-serif", 900, 'italic')).toMatchObject({ weight: 400, style: 'normal' });
    expect(resolveFace(DEFAULT_FONT, 700, 'italic')).toMatchObject({ weight: 700, style: 'italic' });
    expect(resolveFace('system-ui, sans-serif', 700, 'normal')).toBeUndefined();
  });

  it('bundles every font the templates use', () => {
    for (const t of BUNDLED_TEMPLATES) {
      for (const el of t.elements) {
        if (el.type === 'text') expect(findFont(el.fontFamily), `${t.id}: ${el.fontFamily}`).toBeDefined();
      }
    }
  });

  it('unpacks WOFF into a TrueType font with matching checksums', () => {
    const woff = readFileSync('node_modules/@fontsource/inter/files/inter-latin-700-normal.woff');
    const ttf = woffToTtf(new Uint8Array(woff));
    const view = new DataView(ttf.buffer);
    expect(view.getUint32(0)).toBe(0x00010000);
    const tables = view.getUint16(4);
    for (let i = 0; i < tables; i++) {
      const at = 12 + i * 16;
      const tag = String.fromCharCode(...ttf.subarray(at, at + 4));
      const [checksum, offset, length] = [4, 8, 12].map((o) => view.getUint32(at + o)) as [number, number, number];
      let sum = 0;
      for (let j = 0; j < length; j += 4) {
        // `head` stores a whole-file checksum at byte 8 that is excluded from its own sum.
        if (tag === 'head' && j === 8) continue;
        sum = (sum + view.getUint32(offset + j)) >>> 0;
      }
      expect(sum, tag).toBe(checksum);
    }
  });
});
