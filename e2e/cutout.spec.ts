import { test, expect, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { downloadBytes, pixels, quickExport, savedElements } from './helpers';

test.skip(!existsSync('dist/models/cutout.json'), 'built without the background-removal model');
test.setTimeout(300_000);

// Photo by Rachel Michetti (CC0), from the scikit-image test pictures.
const photo = readFileSync('e2e/fixtures/coffee.jpg').toString('base64');

async function addPhoto(page: Page) {
  await page
    .getByRole('button', { name: /instagram post/i })
    .first()
    .click();
  await page.evaluate((b64) => {
    const data = new DataTransfer();
    data.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], 'cup.jpg', { type: 'image/jpeg' }));
    const paste = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(paste, 'clipboardData', { value: data }); // Firefox drops files given to the constructor.
    document.body.dispatchEvent(paste);
  }, photo);
}

const removeButton = (page: Page) => page.getByRole('button', { name: 'Remove background' });
const refineButton = (page: Page) => page.getByRole('button', { name: 'Refine cutout' });

// The photo is 540 wide on a 1080 page. Its corner is table, its middle is the cup.
const CORNER: [number, number] = [0.27, 0.36];
const CUP: [number, number] = [0.48, 0.45];
const WHITE = [255, 255, 255, 255];

test('removes a background on this device, keeps working offline, and can be refined', async ({
  page,
  context,
  browserName,
}) => {
  const outside: string[] = [];
  page.on('request', (r) => {
    if (!/^(blob:|data:)/.test(r.url()) && new URL(r.url()).hostname !== 'localhost') outside.push(r.url());
  });

  // The service worker makes the page isolated from the second load on, which allows threads.
  await page.goto('/');
  await expect(page.getByText('Ready offline')).toBeVisible({ timeout: 15_000 });
  await page.reload();
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);

  await addPhoto(page);
  await removeButton(page).click();
  await expect(refineButton(page)).toBeVisible({ timeout: 150_000 });
  let png = await downloadBytes(await quickExport(page, 'PNG'));
  const [corner, cup] = await pixels(page, png, [CORNER, CUP]);
  expect(corner).toEqual(WHITE);
  expect(cup).not.toEqual(WHITE);

  // The original is kept, so the cutout can be undone.
  const [el] = await savedElements(page);
  expect(el!.cutoutSrc).toMatch(/^asset:/);
  expect(el!.src).not.toBe(el!.cutoutSrc);
  await page.keyboard.press('Control+z');
  await expect(removeButton(page)).toBeVisible();

  // A new visit without internet uses the saved model.
  if (browserName !== 'webkit') await context.setOffline(true); // Playwright can't take WebKit offline.
  await page.reload();
  await addPhoto(page);
  await removeButton(page).click();
  await expect(refineButton(page)).toBeVisible({ timeout: 150_000 });

  // Erase the cup by hand, over its full width.
  await refineButton(page).click();
  const canvas = (await page.getByTestId('refine-canvas').boundingBox())!;
  await page.getByLabel('Brush size').fill('160');
  await page.mouse.move(canvas.x + 5, canvas.y + canvas.height * 0.35);
  await page.mouse.down();
  await page.mouse.move(canvas.x + canvas.width - 5, canvas.y + canvas.height * 0.35, { steps: 10 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Save cutout' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  png = await downloadBytes(await quickExport(page, 'PNG'));
  expect(await pixels(page, png, [CUP])).toEqual([WHITE]);

  expect(outside).toEqual([]);
});
