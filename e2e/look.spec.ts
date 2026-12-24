import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { downloadBytes, importDoc, quickExport, textEl, v1Doc } from './helpers';

// Renders one busy page to PNG, SVG and PDF for a side-by-side look. Only runs when asked.
test.skip(!process.env.LOOK_DIR, 'visual check, set LOOK_DIR to run');

const el = { rotation: 0, opacity: 1, locked: false, hidden: false };
test('render the comparison page', async ({ page }) => {
  await page.goto('/');
  const photo = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 300;
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 300, 300);
    grad.addColorStop(0, '#f97316');
    grad.addColorStop(1, '#2563eb');
    g.fillStyle = grad;
    g.fillRect(0, 0, 300, 300);
    return c.toDataURL('image/jpeg');
  });
  const image = { ...el, type: 'image', src: photo, flipX: false, flipY: false, w: 200, h: 200, y: 780 };
  const none = { brightness: 0, contrast: 0, saturation: 0, blur: 0 };
  await importDoc(
    page,
    v1Doc(1080, 1080, [
      {
        ...el,
        id: 's',
        type: 'shape',
        name: 's',
        shape: 'rect',
        x: 600,
        y: 40,
        w: 420,
        h: 180,
        rotation: 8,
        opacity: 0.6,
        fill: '#fde68a',
        stroke: '#b45309',
        strokeWidth: 6,
        cornerRadius: 40,
      },
      textEl('a', 'AVATAR Type To', 40, { underline: true }),
      textEl('b', 'Zażółć gęślą jaźń, café', 170, {
        fontFamily: "'Montserrat', sans-serif",
        fontSize: 54,
        fontWeight: 800,
        color: '#7c3aed',
      }),
      textEl('c', 'S P A C E D  letters', 270, {
        fontFamily: "'Bebas Neue', sans-serif",
        fontWeight: 900,
        letterSpacing: 200,
        align: 'center',
      }),
      textEl(
        'd',
        'Justified text runs edge to edge so that every full line ends exactly where the box does, and the last one does not.',
        390,
        { fontFamily: "'Lora', serif", fontSize: 32, fontWeight: 400, fontStyle: 'italic', align: 'justify' },
      ),
      textEl('e', 'Emoji fall back 🎉 日本', 560, { fontFamily: "'Inter', sans-serif", fontSize: 40 }),
      textEl('f', 'Rotated handwriting', 660, { fontFamily: "'Caveat', cursive", rotation: -4, w: 600, opacity: 0.7 }),
      { ...image, id: 'i1', name: 'i1', x: 60, cornerRadius: 0, filters: none },
      { ...image, id: 'i2', name: 'i2', x: 300, cornerRadius: 50, filters: none, rotation: 10 },
      { ...image, id: 'i3', name: 'i3', x: 560, cornerRadius: 0, filters: { ...none, saturation: -1 } },
      {
        ...el,
        id: 'v',
        type: 'svg',
        name: 'v',
        x: 820,
        y: 780,
        w: 200,
        h: 200,
        fill: '#dc2626',
        stroke: null,
        strokeWidth: 0,
        svgString:
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
      },
    ]),
  );
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${process.env.LOOK_DIR}/editor.png` });
  for (const f of ['PNG', 'SVG', 'PDF'] as const) {
    writeFileSync(`${process.env.LOOK_DIR}/look.${f.toLowerCase()}`, await downloadBytes(await quickExport(page, f)));
  }
});
