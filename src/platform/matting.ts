/** Pixel work for background removal. No DOM, so it can run in a worker or a test. */

/** Mean of a (2r+1)² window around every pixel, with edges clamped. Cost doesn't depend on r. */
export function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const pass = (from: Float32Array, length: number, lines: number, step: number, lineStep: number) => {
    const to = new Float32Array(from.length);
    for (let line = 0; line < lines; line++) {
      const base = line * lineStep;
      const at = (i: number) => from[base + Math.min(length - 1, Math.max(0, i)) * step]!;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < length; i++) {
        to[base + i * step] = sum / (2 * r + 1);
        sum += at(i + r + 1) - at(i - r);
      }
    }
    return to;
  };
  return pass(pass(src, w, h, 1, w), h, w, w, 1);
}

export interface EdgeColors {
  size: number;
  /** Estimated subject and background colors around every pixel, 3 channels each, 0 to 255. */
  subject: Float32Array;
  background: Float32Array;
}

/**
 * Soft edges such as hair are a mix of subject and background color. Estimate both
 * so the background's share can be taken out, otherwise it shows up as a halo.
 * Method: Forte, "Approximate Fast Foreground Colour Estimation" (2021).
 */
export function estimateEdgeColors(rgba: Uint8ClampedArray, alpha: Uint8ClampedArray, size: number): EdgeColors {
  const n = size * size;
  const a = Float32Array.from(alpha, (v) => v / 255);
  const inverse = a.map((v) => 1 - v);
  const subject = new Float32Array(n * 3);
  const background = new Float32Array(n * 3);
  // A wide look around first, then a close one that keeps local color.
  for (const r of [Math.round(size * 0.088), Math.max(1, Math.round(size * 0.006))]) {
    const weightA = boxBlur(a, size, size, r);
    const weightB = boxBlur(inverse, size, size, r);
    for (let c = 0; c < 3; c++) {
      const first = r > size * 0.05;
      const fg = new Float32Array(n);
      const bg = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const color = rgba[i * 4 + c]!;
        fg[i] = (first ? color : subject[i * 3 + c]!) * a[i]!;
        bg[i] = (first ? color : background[i * 3 + c]!) * inverse[i]!;
      }
      const fgBlur = boxBlur(fg, size, size, r);
      const bgBlur = boxBlur(bg, size, size, r);
      for (let i = 0; i < n; i++) {
        const f = fgBlur[i]! / (weightA[i]! + 1e-5);
        const b = bgBlur[i]! / (weightB[i]! + 1e-5);
        const color = rgba[i * 4 + c]!;
        subject[i * 3 + c] = clamp(f + a[i]! * (color - a[i]! * f - inverse[i]! * b));
        background[i * 3 + c] = clamp(b);
      }
    }
  }
  return { size, subject, background };
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Apply a mask to a strip of a picture, cleaning the color of partly transparent pixels. */
export function cutStrip(
  rgba: Uint8ClampedArray,
  mask: Uint8ClampedArray,
  strip: { top: number; width: number; rows: number; height: number },
  { size, subject, background }: EdgeColors,
): void {
  for (let row = 0; row < strip.rows; row++) {
    const ey = Math.min(size - 1, Math.floor(((strip.top + row) / strip.height) * size));
    for (let x = 0; x < strip.width; x++) {
      const i = (row * strip.width + x) * 4;
      const m = mask[i + 3]!;
      // Nearly clear and nearly solid are meant to be exactly that.
      const alpha = m < 5 ? 0 : m > 250 ? 1 : m / 255;
      if (alpha > 0 && alpha < 1) {
        const e = (ey * size + Math.min(size - 1, Math.floor((x / strip.width) * size))) * 3;
        for (let c = 0; c < 3; c++) {
          const f = subject[e + c]!;
          rgba[i + c] = f + alpha * (rgba[i + c]! - alpha * f - (1 - alpha) * background[e + c]!);
        }
      }
      rgba[i + 3] = rgba[i + 3]! * alpha;
    }
  }
}
