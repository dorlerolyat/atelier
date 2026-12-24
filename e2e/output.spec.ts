import { expect, test } from '@playwright/test';
import { downloadBytes, importDoc, pngSize, poppler, quickExport, textEl, v1Doc } from './helpers';

test('an Instagram Story exports as one full-height PNG', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram story/i }).click();
  const download = await quickExport(page, 'PNG');
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  expect(pngSize(await downloadBytes(download))).toEqual({ width: 2160, height: 3840 });
});

test('bundled fonts really load', async ({ page }) => {
  await page.goto('/');
  const faces = await page.evaluate(async () => {
    const loaded = await document.fonts.load("700 32px 'Playfair Display'", 'Hello');
    return loaded.length;
  });
  expect(faces).toBeGreaterThan(0);
});

test('PDF export has real text, embedded fonts and the right physical size', async ({ page }) => {
  await page.goto('/');
  await importDoc(page, v1Doc(816, 1056, [textEl('t', 'Selectable headline', 100, { w: 700 })], { unit: 'in' }));
  const pdf = await downloadBytes(await quickExport(page, 'PDF'));
  expect(poppler('pdftotext', pdf)).toContain('Selectable headline');
  expect(poppler('pdfinfo', pdf)).toMatch(/Page size:\s+612 x 792 pts/);
  const fonts = poppler('pdffonts', pdf).trim().split('\n').slice(2);
  expect(fonts).toHaveLength(1);
  expect(fonts[0]).toMatch(/playfair-display.*TrueType.*yes/);
});

test('outline icons keep their outline', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram post/i }).click();
  await page
    .getByRole('button', { name: /^⭐|icons/i })
    .first()
    .click();
  await page.getByRole('button', { name: 'Shopping Bag' }).click();
  await page.waitForTimeout(300);
  const svg = (await downloadBytes(await quickExport(page, 'SVG'))).toString();
  expect(svg).toMatch(/<path[^>]*fill: none/);
  expect(svg).toContain('stroke: rgb(139,92,246)');
});

test('importing a file twice never overwrites the saved design', async ({ page }) => {
  await page.goto('/');
  await importDoc(page, v1Doc(1080, 1080, [textEl('a', 'First', 100)], { title: 'Original' }));
  await page.getByRole('button', { name: /home/i }).click();
  await importDoc(page, v1Doc(1080, 1080, [textEl('b', 'Second', 100)], { title: 'Incoming' }));
  await page.getByRole('button', { name: /home/i }).click();
  await expect(page.getByRole('heading', { name: 'Original' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Incoming' })).toBeVisible();
});

test('bleed adds print boxes and crop marks around the true page size', async ({ page }) => {
  await page.goto('/');
  await importDoc(page, v1Doc(336, 192, [textEl('t', 'Card', 40, { w: 200, fontSize: 40 })], { unit: 'in' }));
  await page.getByRole('button', { name: /Export ⤓/i }).click();
  await page.getByRole('button', { name: /^PDF$/i }).click();
  await page.getByText(/bleed and crop marks/i).click();
  const promise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download PDF/i }).click();
  const info = poppler('pdfinfo', await downloadBytes(await promise), ['-box']);
  const box = (name: string) =>
    info
      .match(new RegExp(`${name}:\\s+([\\d. ]+)`))![1]!
      .trim()
      .split(/\s+/)
      .map(Number) as [number, number, number, number];
  const trim = box('TrimBox');
  const bleed = box('BleedBox');
  expect([trim[2] - trim[0], trim[3] - trim[1]]).toEqual([252, 144]); // 3.5 x 2 inches
  expect(trim[0] - bleed[0]).toBe(9); // 1/8 inch
});
