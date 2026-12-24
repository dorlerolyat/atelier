import qrcode from 'qrcode-generator';
import type { Size, SvgElement } from './doc';
import { createSvg } from './factory';

/** Empty modules around the code. Scanners need them to find it. */
const MARGIN = 4;

/** Longest text that fits a QR code at the error correction we use, in bytes. */
export const QR_MAX_BYTES = 2331;

/** An SVG drawing of a QR code. One path, so it stays crisp and recolors as a whole. */
export function qrSvg(text: string): string {
  const bytes = new TextEncoder().encode(text);
  if (!bytes.length) throw new Error('Type a link or some text for the QR code first.');
  if (bytes.length > QR_MAX_BYTES) throw new Error('This text is too long for a QR code.');
  const code = qrcode(0, 'M');
  // The library reads one byte per character, so hand it UTF-8 bytes as characters.
  code.addData(Array.from(bytes, (b) => String.fromCharCode(b)).join(''), 'Byte');
  code.make();
  const count = code.getModuleCount();
  let d = '';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (!code.isDark(row, col)) continue;
      let run = 1;
      while (col + run < count && code.isDark(row, col + run)) run++;
      d += `M${col + MARGIN} ${row + MARGIN}h${run}v1h-${run}z`;
      col += run - 1;
    }
  }
  const size = count + MARGIN * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><path fill="#000" d="${d}"/></svg>`;
}

export function createQr(area: Size, text: string): SvgElement {
  return { ...createSvg(area, qrSvg(text), 'QR code', '#111111'), qr: text, background: '#ffffff' };
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** Phone cameras expect a dark code on a clearly lighter background. */
export function qrScansReliably(color: string, background: string | null | undefined): boolean {
  if (!background) return luminance(color) < 0.2; // Depends on the page, so just ask for a dark code.
  return (luminance(background) + 0.05) / (luminance(color) + 0.05) >= 3;
}
