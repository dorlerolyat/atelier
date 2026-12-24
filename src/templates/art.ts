/**
 * Drawn scenes that stand in for photos, so templates look finished before
 * anyone adds their own pictures. All original, 800 × 800, made of flat shapes.
 */
export const ART_SIZE = { width: 800, height: 800 };

const svg = (body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">${body}</svg>`,
  )}`;

const sky = (stops: string[]) =>
  `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">${stops
    .map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`)
    .join('')}</linearGradient></defs><rect width="800" height="800" fill="url(#s)"/>`;

/** Layered hills under a low sun. */
export function hills(skyColors: string[], sun: string, ridges: string[], sunX = 540): string {
  const paths = [
    'M0 470 C120 400 210 430 320 470 C430 510 520 380 640 400 C720 412 770 450 800 470 V800 H0 Z',
    'M0 570 C140 500 260 590 400 550 C540 510 640 560 800 500 V800 H0 Z',
    'M0 640 C160 690 300 600 460 640 C600 676 700 620 800 640 V800 H0 Z',
    'M0 740 C200 690 360 760 520 730 C640 708 720 730 800 720 V800 H0 Z',
  ];
  return svg(
    sky(skyColors) +
      `<circle cx="${sunX}" cy="350" r="150" fill="${sun}" opacity=".18"/><circle cx="${sunX}" cy="350" r="95" fill="${sun}"/>` +
      ridges.map((c, i) => `<path d="${paths[i]}" fill="${c}"/>`).join(''),
  );
}

interface Person {
  back: string;
  skin: string;
  hair: string;
  top: string;
  style: 'long' | 'short' | 'bun';
}

/** A person from the shoulders up, without a face. */
export function person({ back, skin, hair, top, style }: Person): string {
  const behind =
    style === 'long'
      ? `<path d="M262 330 C250 170 330 110 402 110 C480 110 556 170 540 330 C536 430 580 520 560 610 H244 C222 520 266 430 262 330 Z" fill="${hair}"/>`
      : style === 'bun'
        ? `<circle cx="402" cy="112" r="66" fill="${hair}"/>`
        : '';
  const front =
    style === 'short'
      ? 'M288 330 C258 190 330 136 412 138 C500 140 546 200 516 330 C506 290 490 246 462 226 C410 250 350 242 324 226 C308 250 300 290 288 330 Z'
      : 'M278 318 C262 200 330 142 402 142 C476 142 540 200 524 318 C512 262 470 232 420 212 C380 250 300 262 278 318 Z';
  return svg(
    (back === 'none' ? '' : `<rect width="800" height="800" fill="${back}"/>`) +
      behind +
      `<path d="M348 440 H456 V560 C456 600 348 600 348 560 Z" fill="${skin}"/>` +
      `<path d="M348 470 C380 510 430 510 456 470 V500 C430 540 376 540 348 500 Z" fill="#000" opacity=".14"/>` +
      `<path d="M120 800 C126 640 210 582 340 548 C372 604 432 604 464 548 C594 582 676 640 682 800 Z" fill="${top}"/>` +
      `<ellipse cx="402" cy="336" rx="112" ry="142" fill="${skin}"/>` +
      `<path d="${front}" fill="${hair}"/>`,
  );
}

/** A bowl of food seen from above. */
export function bowl(cloth: string, plate: string, soup: string, bits: [string, string, string]): string {
  const [a, b, c] = bits;
  const leaf = (x: number, y: number, r: number, s = 1) =>
    `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 -58 C34 -30 34 26 0 58 C-34 26 -34 -30 0 -58 Z" fill="${c}"/><path d="M0 -44 V50" stroke="#fff" stroke-opacity=".45" stroke-width="4"/></g>`;
  const dots = [
    [330, 330, 44],
    [470, 300, 38],
    [520, 440, 46],
    [300, 470, 36],
    [420, 520, 42],
  ]
    .map(
      ([x, y, r]) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/><circle cx="${x! - 8}" cy="${y! - 8}" r="${r! * 0.55}" fill="#fff" opacity=".22"/>`,
    )
    .join('');
  const seeds = [
    [400, 250],
    [250, 390],
    [560, 350],
    [480, 560],
    [360, 580],
    [400, 420],
    [580, 500],
  ]
    .map(
      ([x, y]) =>
        `<rect x="${x! - 16}" y="${y! - 7}" width="32" height="14" rx="7" fill="${b}" transform="rotate(${x} ${x} ${y})"/>`,
    )
    .join('');
  return svg(
    `<rect width="800" height="800" fill="${cloth}"/><ellipse cx="418" cy="430" rx="318" ry="312" fill="#000" opacity=".12"/>` +
      `<circle cx="400" cy="400" r="312" fill="${plate}"/><circle cx="400" cy="400" r="262" fill="#000" opacity=".07"/><circle cx="400" cy="404" r="250" fill="${soup}"/>` +
      `${seeds}${dots}${leaf(400, 360, 28, 1.25)}${leaf(455, 400, 84)}${leaf(352, 412, -48)}`,
  );
}

/** A house with a garden. */
export function house(skyColors: string[], wall: string, roof: string, green: string): string {
  const win = (x: number, y: number, w = 84, h = 104) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fff"/><rect x="${x + 8}" y="${y + 8}" width="${w - 16}" height="${h - 16}" fill="#fcd98a"/><path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="#fff" stroke-width="7"/>`;
  const tree = (x: number, y: number, r: number) =>
    `<rect x="${x - 9}" y="${y}" width="18" height="${650 - y}" fill="#6b4a36"/><circle cx="${x}" cy="${y}" r="${r}" fill="${green}"/><circle cx="${x + r * 0.3}" cy="${y + r * 0.2}" r="${r * 0.62}" fill="#000" opacity=".08"/>`;
  return svg(
    sky(skyColors) +
      `<circle cx="650" cy="170" r="58" fill="#fff" opacity=".75"/>${tree(120, 460, 92)}${tree(712, 430, 104)}` +
      `<rect x="210" y="380" width="400" height="280" fill="${wall}"/><rect x="470" y="380" width="140" height="280" fill="#000" opacity=".07"/>` +
      `<path d="M170 392 L410 210 L650 392 Z" fill="${roof}"/><rect x="520" y="226" width="46" height="96" fill="${roof}"/>` +
      `${win(246, 436)}${win(490, 436)}<rect x="368" y="480" width="86" height="180" rx="43" fill="${roof}"/><circle cx="438" cy="580" r="6" fill="#fff"/>` +
      `<circle cx="410" cy="318" r="26" fill="#fff"/><circle cx="410" cy="318" r="18" fill="#fcd98a"/>` +
      `<path d="M0 650 C200 622 600 622 800 650 V800 H0 Z" fill="${green}"/><path d="M372 652 H452 L520 800 H300 Z" fill="#f4e7d0"/>`,
  );
}

/** A bottle on a round stand. */
export function product(back: string[], stand: string, glass: string, label: string): string {
  return svg(
    sky(back) +
      `<circle cx="400" cy="372" r="250" fill="#fff" opacity=".28"/>` +
      `<ellipse cx="400" cy="652" rx="250" ry="52" fill="#000" opacity=".12"/><path d="M170 620 V690 C170 730 630 730 630 690 V620 Z" fill="${stand}"/><ellipse cx="400" cy="620" rx="230" ry="46" fill="#fff" opacity=".55"/><ellipse cx="400" cy="620" rx="230" ry="46" fill="${stand}" opacity=".6"/>` +
      `<ellipse cx="410" cy="622" rx="112" ry="20" fill="#000" opacity=".22"/><rect x="352" y="170" width="96" height="92" rx="12" fill="#22252b"/><rect x="366" y="250" width="68" height="40" fill="${glass}"/>` +
      `<path d="M366 284 C320 296 300 322 300 366 V590 C300 612 316 624 336 624 H464 C484 624 500 612 500 590 V366 C500 322 480 296 434 284 Z" fill="${glass}"/>` +
      `<path d="M322 366 C322 336 334 320 352 312 V604 H338 C328 604 322 598 322 588 Z" fill="#fff" opacity=".35"/>` +
      `<rect x="300" y="396" width="200" height="142" fill="${label}"/><path d="M336 440 H464 M336 470 H464 M336 500 H420" stroke="${glass}" stroke-width="9" stroke-linecap="round"/>`,
  );
}

/** A city skyline at night. */
export function city(skyColors: string[], near: string, far: string, light: string): string {
  const blocks = (list: number[][], fill: string) =>
    list.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${800 - y!}" fill="${fill}"/>`).join('');
  let windows = '';
  const front = [
    [0, 470, 130],
    [140, 380, 110],
    [262, 520, 120],
    [394, 330, 126],
    [532, 460, 110],
    [654, 400, 146],
  ];
  front.forEach(([x, y, w], b) => {
    for (let row = 0; y! + 34 + row * 44 < 790; row++) {
      for (let col = 0; col < 3; col++) {
        if ((row * 5 + col * 3 + b * 7) % 4 === 0) continue;
        windows += `<rect x="${x! + 18 + col * ((w! - 36) / 3)}" y="${y! + 26 + row * 44}" width="18" height="24" fill="${light}" opacity="${(row + col + b) % 3 ? 0.9 : 0.4}"/>`;
      }
    }
  });
  return svg(
    sky(skyColors) +
      `<circle cx="600" cy="170" r="66" fill="#fff" opacity=".92"/>` +
      blocks(
        [
          [40, 360, 90],
          [220, 300, 110],
          [350, 420, 90],
          [500, 280, 100],
          [610, 340, 110],
        ],
        far,
      ) +
      blocks(front, near) +
      windows,
  );
}

/** Leaves in a round vase. */
export function vase(back: string, wall: string, pot: string, green: string): string {
  const leaf = (r: number, s: number, o = 1) =>
    `<g transform="translate(400 500) rotate(${r}) scale(${s})" opacity="${o}"><path d="M0 0 C-70 -110 -62 -250 0 -350 C62 -250 70 -110 0 0 Z" fill="${green}"/><path d="M0 -10 V-320" stroke="#fff" stroke-opacity=".35" stroke-width="5"/></g>`;
  return svg(
    `<rect width="800" height="800" fill="${back}"/><circle cx="400" cy="330" r="270" fill="${wall}"/><rect y="660" width="800" height="140" fill="#000" opacity=".08"/>` +
      `${leaf(-58, 0.82, 0.8)}${leaf(56, 0.86, 0.8)}${leaf(-28, 1.02, 0.9)}${leaf(30, 1.04, 0.9)}${leaf(0, 1.12)}` +
      `<ellipse cx="410" cy="700" rx="150" ry="18" fill="#000" opacity=".16"/><path d="M322 470 H478 L470 512 C540 548 556 700 470 704 H330 C244 700 260 548 330 512 Z" fill="${pot}"/><path d="M322 470 H478 L474 492 H326 Z" fill="#000" opacity=".14"/>`,
  );
}

const outline = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

/** The few Lucide icons templates use, so the full set isn't loaded up front. */
export const GLYPHS = {
  bed: outline(
    '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/>',
  ),
  bath: outline(
    '<path d="M10 4 8 6"/><path d="M17 19v2"/><path d="M2 12h20"/><path d="M7 19v2"/><path d="M9 5 7.621 3.621A2.121 2.121 0 0 0 4 5v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
  ),
  ruler: outline(
    '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
  ),
  pin: outline(
    '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  ),
  clock: outline('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  mail: outline('<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>'),
  globe: outline(
    '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  ),
  arrow: outline('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'),
  check: outline('<path d="M20 6 9 17l-5-5"/>'),
};
