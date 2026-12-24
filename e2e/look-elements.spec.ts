import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { downloadBytes, importDoc, onPage, quickExport, textEl, twoTonePng, v1Doc } from './helpers';
// Every shape, line and effect in one design, for comparing exports by eye. Only runs when asked.
test.skip(!process.env.LOOK_DIR, 'visual check, set LOOK_DIR to run');
const D = process.env.LOOK_DIR!;
const b = { rotation: 0, opacity: 1, locked: false, hidden: false };
const sh = (id: string, shape: string, x: number, y: number, w: number, h: number, extra: object = {}) => ({
  ...b,
  id,
  type: 'shape',
  name: id,
  shape,
  x,
  y,
  w,
  h,
  fill: '#8b5cf6',
  stroke: null,
  strokeWidth: 0,
  cornerRadius: 0,
  ...extra,
});
const g = (from: string, to: string, angle = 45, type = 'linear') => ({
  type,
  angle,
  stops: [
    { offset: 0, color: from },
    { offset: 1, color: to },
  ],
});
const src = `data:image/png;base64,${twoTonePng(400, 200).toString('base64')}`;
const img = (id: string, x: number, y: number, w: number, h: number, extra: object = {}) => ({
  ...b,
  id,
  type: 'image',
  name: id,
  src,
  x,
  y,
  w,
  h,
  flipX: false,
  flipY: false,
  cornerRadius: 0,
  filters: { brightness: 0, contrast: 0, saturation: 0, blur: 0 },
  ...extra,
});
const ln = (id: string, x: number, y: number, w: number, extra: object = {}) => ({
  ...b,
  id,
  type: 'line',
  name: id,
  x,
  y,
  w,
  h: 32,
  stroke: '#0f172a',
  strokeWidth: 8,
  dash: 'solid',
  startCap: 'none',
  endCap: 'none',
  ...extra,
});
const sd = { color: '#00000080', blur: 24, offsetX: 0, offsetY: 14 };
test('showcase', async ({ page }) => {
  await page.goto('/');
  const kinds = [
    'rect',
    'ellipse',
    'triangle',
    'diamond',
    'pentagon',
    'hexagon',
    'star',
    'heart',
    'blob',
    'arch',
    'speech',
    'arrow',
  ];
  const doc = v1Doc(1080, 1080, [
    ...kinds.map((k, i) =>
      sh(
        k,
        k,
        40 + (i % 6) * 170,
        40 + Math.floor(i / 6) * 170,
        140,
        140,
        i % 2 ? { gradient: g('#7c3aed', '#ec4899', i * 30, i % 4 === 1 ? 'radial' : 'linear') } : {},
      ),
    ),
    sh('shadowed', 'rect', 40, 390, 200, 120, { cornerRadius: 24, shadow: sd, fill: '#ffffff' }),
    sh('bordered', 'star', 280, 380, 150, 150, { stroke: '#0f172a', strokeWidth: 6, fill: '#facc15' }),
    img('round', 470, 390, 240, 120, { cornerRadius: 30 }),
    img('masked', 740, 380, 140, 140, { mask: 'heart', crop: { x: 0.25, y: 0, w: 0.5, h: 1 } }),
    img('rot', 910, 390, 120, 120, { crop: { x: 0.25, y: 0, w: 0.5, h: 1 }, rotation: 20, shadow: sd }),
    ln('l1', 40, 560, 300),
    ln('l2', 380, 560, 300, { endCap: 'arrow' }),
    ln('l3', 720, 560, 300, { startCap: 'dot', endCap: 'arrow', dash: 'dashed' }),
    ln('l4', 40, 620, 300, { dash: 'dotted' }),
    ln('l5', 380, 620, 300, { rotation: 8, startCap: 'arrow', endCap: 'arrow', stroke: '#ef4444' }),
    textEl('t1', 'Gradient text', 700, { w: 500, gradient: g('#f97316', '#db2777', 0) }),
    textEl('t2', 'Outlined', 700, { x: 600, w: 440, color: '#facc15', outline: { color: '#0f172a', width: 6 } }),
    textEl('t3', 'Soft shadow', 830, { w: 500, color: '#ffffff', shadow: sd }),
    textEl('t4', 'Plain text', 830, { x: 600, w: 440 }),
  ]);
  (doc.pages as { gradient: object }[])[0]!.gradient = g('#e0e7ff', '#fce7f3', 90);
  await importDoc(page, doc);
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: /elements$/i }).click();
  await page.screenshot({ path: `${D}/editor.png` });
  const spot = await onPage(page, { width: 1080, height: 1080 }, 810, 440);
  await page.mouse.dblclick(spot.x, spot.y);
  await page.getByLabel('Zoom picture').waitFor();
  await page.screenshot({ path: `${D}/crop.png` });
  await page.keyboard.press('Enter');
  for (const f of ['PNG', 'PDF', 'SVG'] as const)
    writeFileSync(`${D}/out.${f.toLowerCase()}`, await downloadBytes(await quickExport(page, f)));
});
