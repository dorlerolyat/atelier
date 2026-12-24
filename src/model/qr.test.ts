import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { qrScansReliably, qrSvg } from './qr';

/** Paint the drawing's path into pixels and read it like a phone would. */
function scan(svg: string): string | undefined {
  const size = Number(/viewBox="0 0 (\d+)/.exec(svg)![1]);
  const scale = 4;
  const rgba = new Uint8ClampedArray((size * scale) ** 2 * 4).fill(255);
  for (const [, x, y, run] of svg.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
    for (let py = +y! * scale; py < (+y! + 1) * scale; py++) {
      for (let px = +x! * scale; px < (+x! + +run!) * scale; px++)
        rgba.fill(0, (py * size * scale + px) * 4, (py * size * scale + px) * 4 + 3);
    }
  }
  return jsQR(rgba, size * scale, size * scale)?.data;
}

describe('qrSvg', () => {
  it.each(['https://example.com/menu?table=4', 'Café à Zürich 日本 🎉', 'x'.repeat(900)])(
    'can be scanned: %s',
    (text) => {
      expect(scan(qrSvg(text))).toBe(text);
    },
  );

  it('explains text it cannot hold', () => {
    expect(() => qrSvg('')).toThrow(/first/);
    expect(() => qrSvg('x'.repeat(3000))).toThrow(/too long/);
  });
});

it('warns about colors a camera would struggle with', () => {
  expect(qrScansReliably('#111111', '#ffffff')).toBe(true);
  expect(qrScansReliably('#facc15', '#ffffff')).toBe(false);
  expect(qrScansReliably('#ffffff', '#111111')).toBe(false);
});
