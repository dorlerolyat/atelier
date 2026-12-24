import { describe, expect, it } from 'vitest';
import { boxBlur, cutStrip, estimateEdgeColors } from './matting';

describe('boxBlur', () => {
  it('averages a window and leaves flat areas alone', () => {
    expect([...boxBlur(new Float32Array(25).fill(7), 5, 5, 2)].every((v) => Math.abs(v - 7) < 1e-4)).toBe(true);
    const dot = new Float32Array(25);
    dot[12] = 9;
    expect(boxBlur(dot, 5, 5, 1)[12]).toBeCloseTo(1);
    expect(boxBlur(dot, 5, 5, 1)[0]).toBeCloseTo(0);
  });
});

it('takes the background color out of soft edges', () => {
  // Red subject on the left, green background on the right, and a half-and-half column between.
  const size = 64;
  const rgba = new Uint8ClampedArray(size * size * 4);
  const alpha = new Uint8ClampedArray(size * size);
  const mask = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const a = i % size < 31 ? 1 : i % size === 31 ? 0.5 : 0;
    alpha[i] = mask[i * 4 + 3] = a * 255;
    rgba.set([255 * a, 255 * (1 - a), 0, 255], i * 4);
  }
  cutStrip(rgba, mask, { top: 0, width: size, rows: size, height: size }, estimateEdgeColors(rgba, alpha, size));
  const at = (x: number) => [...rgba.subarray((32 * size + x) * 4, (32 * size + x) * 4 + 4)];
  expect(at(5)).toEqual([255, 0, 0, 255]);
  expect(at(60)[3]).toBe(0);
  const [r, g, , a] = at(31);
  expect(a).toBeCloseTo(128, -1);
  expect(r).toBeGreaterThan(200); // It was 128 red and 128 green.
  expect(g).toBeLessThan(60);
});
