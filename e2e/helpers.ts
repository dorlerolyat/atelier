import type { Download, Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { strFromU8, unzipSync } from 'fflate';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function downloadBytes(download: Download): Promise<Buffer> {
  return Buffer.concat(await (await download.createReadStream()).toArray());
}

export function pngSize(png: Buffer): { width: number; height: number } {
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

/** Quick-export the current page through the split-button menu. */
export async function quickExport(page: Page, format: 'PNG' | 'JPG' | 'SVG' | 'PDF'): Promise<Download> {
  await page.getByTitle('Quick Export Options').click();
  const promise = page.waitForEvent('download');
  await page.getByRole('button', { name: format, exact: true }).first().click();
  return promise;
}

/** Run a poppler tool (pdftotext, pdffonts, pdfinfo) on a PDF buffer. */
export function poppler(tool: 'pdftotext' | 'pdffonts' | 'pdfinfo', pdf: Buffer, args: string[] = []): string {
  const file = join(mkdtempSync(join(tmpdir(), 'atelier-')), 'out.pdf');
  writeFileSync(file, pdf);
  return execFileSync(tool, tool === 'pdftotext' ? [...args, file, '-'] : [...args, file]).toString();
}

export interface AtelierFixture {
  [key: string]: unknown;
}

/** Import a raw document (as JSON) from the home screen. */
export async function importDoc(page: Page, doc: AtelierFixture, name = 'fixture.atelier'): Promise<void> {
  await page.locator('input[accept*=".atelier"]').setInputFiles({
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(doc)),
  });
  await page.getByTitle('Quick Export Options').waitFor();
}

const base = { rotation: 0, opacity: 1, locked: false, hidden: false };

export function textEl(id: string, text: string, y: number, extra: object = {}) {
  return {
    ...base,
    id,
    type: 'text',
    name: id,
    text,
    x: 60,
    y,
    w: 960,
    h: 100,
    fontFamily: "'Playfair Display', serif",
    fontSize: 72,
    fontWeight: 700,
    fontStyle: 'normal',
    underline: false,
    color: '#111111',
    align: 'left',
    lineHeight: 1.2,
    letterSpacing: 0,
    ...extra,
  };
}

export function v1Doc(width: number, height: number, elements: unknown[], extra: object = {}): AtelierFixture {
  return {
    id: 'fixture-doc',
    version: 1,
    title: 'Fixture',
    width,
    height,
    unit: 'px',
    createdAt: 1,
    updatedAt: 1,
    pages: [{ id: 'p1', background: '#ffffff', elements }],
    ...extra,
  };
}

function crc32(bytes: Buffer): number {
  let c = ~0;
  for (const b of bytes) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}

/** A PNG whose left half is red and right half is blue. */
export function twoTonePng(width: number, height: number): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.alloc(1 + width * 3);
  for (let x = 0; x < width; x++) row[1 + x * 3 + (x < width / 2 ? 0 : 2)] = 255;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Read pixels of an image as [r, g, b, a], at positions given as fractions of its size. */
export async function pixels(page: Page, image: Buffer, points: [number, number][]): Promise<number[][]> {
  return page.evaluate(
    async ([b64, pts]) => {
      const blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]);
      const bmp = await createImageBitmap(blob);
      const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d')!;
      ctx.drawImage(bmp, 0, 0);
      return pts.map(([x, y]) => [
        ...ctx.getImageData(Math.floor(x * bmp.width), Math.floor(y * bmp.height), 1, 1).data,
      ]);
    },
    [image.toString('base64'), points] as const,
  );
}

/** The whole image scaled to a square of RGBA bytes, sent as one string because long arrays are slow to pass over. */
export async function squarePixels(page: Page, image: Buffer, size: number): Promise<Uint8ClampedArray> {
  const b64 = await page.evaluate(
    async ([source, side]) => {
      const blob = new Blob([Uint8Array.from(atob(source), (c) => c.charCodeAt(0))]);
      const ctx = new OffscreenCanvas(side, side).getContext('2d')!;
      ctx.drawImage(await createImageBitmap(blob), 0, 0, side, side);
      const { data } = ctx.getImageData(0, 0, side, side);
      let text = '';
      for (let i = 0; i < data.length; i += 8192) text += String.fromCharCode(...data.subarray(i, i + 8192));
      return btoa(text);
    },
    [image.toString('base64'), size] as const,
  );
  return new Uint8ClampedArray(Buffer.from(b64, 'base64'));
}

/** Download the open design as an .atelier file. */
export async function saveAtelier(page: Page): Promise<Buffer> {
  const promise = page.waitForEvent('download');
  await page.getByTitle('Download .atelier project file').click();
  return downloadBytes(await promise);
}

interface SavedElement {
  id: string;
  type: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  src?: string;
  crop?: { x: number; y: number; w: number; h: number } | null;
  [key: string]: unknown;
}

/** The elements of the first page of the open design. */
export async function savedElements(page: Page): Promise<SavedElement[]> {
  const files = unzipSync(await saveAtelier(page));
  return JSON.parse(strFromU8(files['document.json']!)).pages[0].elements;
}

/** Screen position of a point on the page, for a design that fits the window. */
export async function onPage(page: Page, size: { width: number; height: number }, x: number, y: number) {
  const area = (await page.getByTestId('canvas-area').boundingBox())!;
  const zoom = Math.min((area.width - 96) / size.width, (area.height - 96) / size.height);
  return {
    x: area.x + (area.width - size.width * zoom) / 2 + x * zoom,
    y: area.y + (area.height - size.height * zoom) / 2 + y * zoom,
  };
}
