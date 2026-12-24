import { expect, test } from '@playwright/test';
import jsQR from 'jsqr';
import { downloadBytes, pixels, quickExport, savedElements, squarePixels, twoTonePng } from './helpers';

test('makes a QR code that scans from the exported picture, and can be changed', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram post/i }).click();
  await page.getByRole('button', { name: 'Elements' }).click();
  await page.getByLabel('Link or text for the QR code').fill('https://example.com/menu');
  await page.getByRole('button', { name: 'Add', exact: true }).click();

  const scan = async () => {
    const png = await downloadBytes(await quickExport(page, 'PNG'));
    return jsQR(await squarePixels(page, png, 540), 540, 540)?.data;
  };
  await expect.poll(scan).toBe('https://example.com/menu');

  await page.getByTitle('What the QR code opens').click();
  await page.getByLabel('Link or text', { exact: true }).fill('https://example.com/new');
  await page.getByRole('button', { name: 'Update QR code' }).click();
  await expect.poll(scan).toBe('https://example.com/new');
});

test('finds an icon by a related word and keeps it an outline', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram post/i }).click();
  await page.getByRole('button', { name: 'Icons' }).click();
  await page.getByPlaceholder(/Search .*icons/).fill('garbage');
  await page.getByRole('button', { name: 'Add trash icon' }).click();
  const [icon] = await savedElements(page);
  expect(icon).toMatchObject({ type: 'svg', name: 'trash' });
  // Inside the bin there is only page.
  const png = await downloadBytes(await quickExport(page, 'PNG'));
  expect(await pixels(page, png, [[0.5, 0.53]])).toEqual([[255, 255, 255, 255]]);
});

test('keeps a brand kit and offers it in every design', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram post/i }).click();
  await page.getByRole('button', { name: 'Brand' }).click();
  await page.getByLabel('New brand color').fill('#12ab34');
  await page.getByRole('button', { name: 'Add color' }).click();
  await page.getByLabel('Choose logos').setInputFiles({
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: twoTonePng(80, 40),
  });
  await page.getByRole('button', { name: 'Add logo 1 to the page' }).click();
  await expect.poll(async () => (await savedElements(page)).length).toBe(1);

  await page.reload();
  await page
    .getByRole('button', { name: /instagram story/i })
    .first()
    .click();
  await page.getByTitle('Page Background Color').click();
  await page.getByRole('button', { name: 'Color #12ab34' }).click();
  const png = await downloadBytes(await quickExport(page, 'PNG'));
  expect(await pixels(page, png, [[0.1, 0.1]])).toEqual([[0x12, 0xab, 0x34, 255]]);
});

test('shows real thumbnails, and asks before deleting a design', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram post/i }).click();
  await page.getByRole('button', { name: 'Elements' }).click();
  await page.getByRole('button', { name: 'Rectangle', exact: true }).click();
  await page.getByRole('button', { name: 'Home' }).click();

  const card = page.getByRole('button', { name: 'Open Untitled Instagram Post' });
  const thumb = card.locator('canvas[data-ready]');
  await expect(thumb).toBeVisible();
  const center = await thumb.evaluate((c: HTMLCanvasElement) => [
    ...c.getContext('2d')!.getImageData(c.width / 2, c.height / 2, 1, 1).data,
  ]);
  expect(center).toEqual([0x8b, 0x5c, 0xf6, 255]);

  await card.hover();
  await page.getByTitle('Delete', { exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(card).toBeVisible();
  await page.getByTitle('Delete', { exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(card).toBeHidden();
});
