import type { Download, Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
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
