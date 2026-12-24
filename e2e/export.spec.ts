import { test, expect } from '@playwright/test';

test('opens export modal and selects export options', async ({ page }) => {
  await page.goto('/');

  // Open editor
  await page.getByRole('button', { name: /instagram post/i }).click();

  // Click Export button in TopBar
  await page.getByRole('button', { name: /Export ⤓/i }).click();

  // Verify Export Modal is visible
  await expect(page.getByRole('heading', { name: 'Export Design' })).toBeVisible();

  // Switch format tab to JPG
  await page.getByRole('button', { name: /^JPG$/i }).click();
  await expect(page.getByText('JPG Quality')).toBeVisible();

  // Switch format tab to PDF
  await page.getByRole('button', { name: /^PDF$/i }).click();
  await expect(page.getByRole('button', { name: /Download PDF/i })).toBeVisible();

  // Close modal
  await page.getByRole('button', { name: '✕' }).click();
  await expect(page.getByRole('heading', { name: 'Export Design' })).not.toBeVisible();
});

test('downloads a correctly sized PNG of the current page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram post/i }).click();
  await page.getByRole('button', { name: /elements/i }).click();
  await page.getByRole('button', { name: /rectangle/i }).click();

  await page.getByRole('button', { name: /Export ⤓/i }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download PNG/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.png$/);

  // 1080×1080 page at the default 2× scale, with no editor desk/selection chrome.
  const buf = await (await download.createReadStream()).toArray();
  const png = Buffer.concat(buf);
  expect(png.readUInt32BE(16)).toBe(2160);
  expect(png.readUInt32BE(20)).toBe(2160);
});

test('exports every page, not just the active one', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram post/i }).click();
  await page.getByRole('button', { name: '+ Add Page' }).click();

  await page.getByRole('button', { name: /Export ⤓/i }).click();
  await page.getByRole('button', { name: /All Pages \(2\)/i }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download PNG/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/png-pages\.zip$/);

  const zip = Buffer.concat(await (await download.createReadStream()).toArray()).toString('latin1');
  expect(zip).toContain('page-1.png');
  expect(zip).toContain('page-2.png');
});

test('quick-exports the current page as PDF from the dropdown', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram post/i }).click();
  await page.getByTitle('Quick Export Options').click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'PDF', exact: true }).first().click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
  const head = Buffer.concat(await (await download.createReadStream()).toArray())
    .subarray(0, 5)
    .toString();
  expect(head).toBe('%PDF-');
});
