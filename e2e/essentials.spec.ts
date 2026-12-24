import { test, expect, type Page } from '@playwright/test';
import {
  downloadBytes,
  importDoc,
  onPage,
  pixels,
  poppler,
  quickExport,
  saveAtelier,
  savedElements,
  twoTonePng,
  v1Doc,
} from './helpers';

const POST = { width: 1080, height: 1080 };
const RED = [255, 0, 0, 255];
const BLUE = [0, 0, 255, 255];

// An error while handling a drag can leave the canvas stuck without failing any other check.
const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

async function newPost(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /instagram post/i }).click();
}

/** Drop or paste a file the way the browser would deliver it. */
async function deliver(page: Page, kind: 'drop' | 'paste', png: Buffer, at = { x: 0, y: 0 }) {
  await page.evaluate(
    ([kind, b64, at]) => {
      const data = new DataTransfer();
      data.items.add(
        new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], 'photo.png', { type: 'image/png' }),
      );
      if (kind === 'paste') {
        const paste = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
        // Firefox leaves files out of clipboard data given to the constructor.
        Object.defineProperty(paste, 'clipboardData', { value: data });
        document.body.dispatchEvent(paste);
        return;
      }
      document
        .elementFromPoint(at.x, at.y)!
        .dispatchEvent(
          new DragEvent('drop', { dataTransfer: data, clientX: at.x, clientY: at.y, bubbles: true, cancelable: true }),
        );
    },
    [kind, png.toString('base64'), at] as const,
  );
}

test('uploads stay in the panel after a reload, and are stored once', async ({ page }) => {
  await newPost(page);
  await page.getByRole('button', { name: /uploads$/i }).click();
  await page
    .locator('input[accept="image/*"]')
    .setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: twoTonePng(400, 200) });
  const thumb = page.getByRole('button', { name: 'Add photo.png' });
  await thumb.click();
  await thumb.click();
  const els = await savedElements(page);
  expect(els).toHaveLength(2);
  expect(els[0]!.src).toMatch(/^asset:/);
  expect(els[0]!.src).toBe(els[1]!.src);

  await page.reload();
  await page
    .getByRole('button', { name: /instagram post/i })
    .first()
    .click();
  await page.getByRole('button', { name: /uploads$/i }).click();
  await expect(thumb).toBeVisible();
});

test('pastes an image onto the page', async ({ page }) => {
  await newPost(page);
  await deliver(page, 'paste', twoTonePng(400, 200));
  await expect(page.getByTitle(/^Crop/)).toBeVisible();
  const [el] = await savedElements(page);
  expect(el).toMatchObject({ type: 'image', w: 540, h: 270 });
});

test('copy and paste still works for elements', async ({ page }) => {
  await newPost(page);
  await page.keyboard.press('r');
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+v');
  expect(await savedElements(page)).toHaveLength(2);
  await page.keyboard.press('Control+x');
  expect(await savedElements(page)).toHaveLength(1);
});

test('a photo dropped on a frame fills its shape without stretching', async ({ page }) => {
  await newPost(page);
  await page.getByRole('button', { name: /elements$/i }).click();
  await page.getByRole('button', { name: 'Circle photo frame' }).click();

  // An empty frame is an editing aid, so it isn't exported.
  let png = await downloadBytes(await quickExport(page, 'PNG'));
  expect(await pixels(page, png, [[0.5, 0.5]])).toEqual([[255, 255, 255, 255]]);

  const center = await onPage(page, POST, 540, 540);
  await deliver(page, 'drop', twoTonePng(400, 200), center);
  await expect(page.getByTitle(/^Crop/)).toBeVisible();
  const els = await savedElements(page);
  expect(els).toHaveLength(1);
  expect(els[0]).toMatchObject({ mask: 'ellipse', crop: { x: 0.25, y: 0, w: 0.5, h: 1 } });

  png = await downloadBytes(await quickExport(page, 'PNG'));
  const [left, right, corner] = await pixels(page, png, [
    [0.4, 0.5],
    [0.6, 0.5],
    [0.29, 0.29],
  ]);
  expect(left).toEqual(RED);
  expect(right).toEqual(BLUE);
  expect(corner).toEqual([255, 255, 255, 255]);
});

test('double-click crops: dragging moves the picture, not the box', async ({ page }) => {
  await newPost(page);
  await page.getByRole('button', { name: /elements$/i }).click();
  await page.getByRole('button', { name: 'Square photo frame' }).click();
  const center = await onPage(page, POST, 540, 540);
  await deliver(page, 'drop', twoTonePng(400, 200), center);
  await expect(page.getByTitle(/^Crop/)).toBeVisible();
  const [before] = await savedElements(page);

  await page.mouse.dblclick(center.x, center.y);
  await expect(page.getByLabel('Zoom picture')).toBeVisible();
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(center.x + 400, center.y, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Zoom picture')).toBeHidden();

  const [after] = await savedElements(page);
  expect(after).toMatchObject({ x: before!.x, y: before!.y, w: before!.w, h: before!.h });
  expect(after!.crop!.x).toBeCloseTo(0, 3);
  // Only the red half is left in view.
  const png = await downloadBytes(await quickExport(page, 'PNG'));
  expect(await pixels(page, png, [[0.6, 0.5]])).toEqual([RED]);
});

test('dragging the side of a picture crops it instead of squashing it', async ({ page }) => {
  await newPost(page);
  await deliver(page, 'paste', twoTonePng(400, 200));
  await expect(page.getByTitle(/^Crop/)).toBeVisible();
  const from = await onPage(page, POST, 810, 540);
  const to = await onPage(page, POST, 540, 540);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  const [el] = await savedElements(page);
  expect(el!.h).toBeCloseTo(270, 0);
  expect(Math.abs(el!.w - 270)).toBeLessThan(10); // Handles sit slightly outside the box.
  expect(el!.crop!.x).toBe(0);
  expect(el!.crop!.w).toBeCloseTo(el!.w / 540, 2);
});

test('grouped elements move together, and ungroup', async ({ page }) => {
  await page.goto('/');
  const shape = { type: 'shape', shape: 'rect', y: 100, w: 200, h: 200, rotation: 0, opacity: 1, stroke: null };
  const rest = { strokeWidth: 0, cornerRadius: 0, locked: false, hidden: false, fill: '#ff0000' };
  await importDoc(
    page,
    v1Doc(1080, 1080, [
      { ...shape, ...rest, id: 'a', name: 'a', x: 100 },
      { ...shape, ...rest, id: 'b', name: 'b', x: 700 },
    ]),
  );
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+g');
  await page.keyboard.press('Escape');
  const from = await onPage(page, POST, 200, 200);
  const to = await onPage(page, POST, 250, 600);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  let [a, b] = await savedElements(page);
  expect(a!.y).toBeGreaterThan(400);
  expect(b!.y).toBeCloseTo(a!.y, 1);
  expect(b!.x - a!.x).toBeCloseTo(600, 1);

  // Double-click reaches a single member.
  await page.keyboard.press('Escape');
  await page.mouse.dblclick(to.x, to.y);
  await page.keyboard.press('ArrowDown');
  [a, b] = await savedElements(page);
  expect(a!.y - b!.y).toBeCloseTo(1, 1);

  await page.keyboard.press('Control+a');
  await page.getByTitle(/^Ungroup/).click();
  expect((await savedElements(page)).some((e) => e.groupId)).toBe(false);
});

test('old designs with embedded pictures move to shared storage and travel in .atelier files', async ({
  page,
  browser,
}) => {
  await page.goto('/');
  const image = {
    id: 'img',
    type: 'image',
    name: 'Old photo',
    src: `data:image/png;base64,${twoTonePng(400, 200).toString('base64')}`,
    x: 0,
    y: 0,
    w: 1080,
    h: 540,
    rotation: 0,
    opacity: 1,
    locked: false,
    hidden: false,
    flipX: false,
    flipY: false,
    cornerRadius: 0,
    filters: { brightness: 0, contrast: 0, saturation: 0, blur: 0 },
  };
  await importDoc(page, v1Doc(1080, 540, [image]));
  const [el] = await savedElements(page);
  expect(el!.src).toMatch(/^asset:/);
  const file = await saveAtelier(page);

  // A different browser profile has none of the pictures, so they must come from the file.
  const context = await browser.newContext();
  const other = await context.newPage();
  await other.goto('/');
  await other
    .locator('input[accept*=".atelier"]')
    .setInputFiles({ name: 'moved.atelier', mimeType: 'application/zip', buffer: file });
  await other.getByTitle('Quick Export Options').waitFor();
  const png = await downloadBytes(await quickExport(other, 'PNG'));
  const spots: [number, number][] = [
    [0.25, 0.5],
    [0.75, 0.5],
  ];
  expect(await pixels(other, png, spots)).toEqual([RED, BLUE]);

  // SVG files must be self-contained, not point at this browser's memory.
  const svg = (await downloadBytes(await quickExport(other, 'SVG'))).toString();
  expect(svg).toContain('data:image/png;base64,');
  expect(svg).not.toContain('blob:');
  await context.close();
});

test('effects export to PNG and keep text selectable in PDF', async ({ page }) => {
  await newPost(page);
  await page.getByRole('button', { name: /elements$/i }).click();
  await page.getByRole('button', { name: 'Heart', exact: true }).click();
  await page.getByTitle('Fill Color').click();
  await page.getByRole('button', { name: 'Gradient', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByTitle('Fill Color')).toBeVisible(); // Escape closed the panel but kept the selection.

  await page.keyboard.press('Escape');
  await page.keyboard.press('t');
  await page.getByTitle('Effects').click();
  await page.getByLabel('Shadow').check();
  await page.getByLabel('Outline').check();
  const [heart, text] = await savedElements(page);
  expect(heart!.gradient).toMatchObject({ type: 'linear' });
  expect(text).toMatchObject({ outline: { color: '#ffffff' }, shadow: { offsetX: 0 } });

  const pdf = await downloadBytes(await quickExport(page, 'PDF'));
  expect(poppler('pdftotext', pdf)).toContain('Add a heading');
});
