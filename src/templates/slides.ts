import { hills, person } from './art';
import { fade, icon, line, photo, shape, text } from './build';
import type { Template } from './types';

const deck = { width: 1920, height: 1080, unit: 'px' as const, category: 'Presentation' as const };

const INK = '#1d2433';
const CORAL = '#ff6b4a';
const PAPER = '#faf7f2';
const note = (value: string, x: number, y: number, w: number) =>
  text(value, 'dmSans', [x, y, w], 34, '#596072', { lineHeight: 1.4 });

const step = (x: number, when: string, title: string, body: string, first = false) => [
  shape('ellipse', [x, 536, 48, 48], first ? CORAL : '#ffffff', { stroke: CORAL, strokeWidth: 6 }),
  text(when, 'dmSans', [x, 446, 380], 34, CORAL, { fontWeight: 700 }),
  text(title, 'dmSans', [x, 624, 380], 46, INK, { fontWeight: 700 }),
  note(body, x, 696, 370),
];

const NIGHT = '#0e1020';
const LIME = '#c6f135';

export const SLIDE_TEMPLATES: Template[] = [
  {
    ...deck,
    id: 'clear-pitch',
    name: 'Clear pitch',
    tags: ['slides', 'deck', 'business', 'startup', 'plan', 'proposal', 'light'],
    pages: [
      {
        background: PAPER,
        elements: [
          photo(
            'rect',
            [1060, 0, 860, 1080],
            hills(['#ffd9c2', '#ffeede'], '#ff6b4a', ['#f7a58b', '#d9705a', '#7c4458', '#1d2433']),
          ),
          text('Project name', 'dmSans', [120, 110, 700], 34, CORAL, { fontWeight: 700 }),
          text('A better way\nto do the\nboring part', 'dmSerif', [112, 300, 940], 156, INK, { lineHeight: 0.98 }),
          text('Your name, spring 2027', 'dmSans', [120, 924, 700], 34, '#596072'),
        ],
      },
      {
        background: PAPER,
        elements: [
          text('The problem costs\nmore than it looks', 'dmSerif', [112, 104, 1500], 108, INK, { lineHeight: 1 }),
          ...[
            ['6 hrs', 'lost per person every week to copying things between tools', 120],
            ['1 in 4', 'orders needs a correction after it has already shipped', 710],
            ['$48k', 'spent last year fixing mistakes that were easy to catch', 1300],
          ].flatMap(([big, small, x]) => [
            line(x as number, 520, 500, CORAL, 6),
            text(big as string, 'dmSerif', [x as number, 556, 500], 150, CORAL, { lineHeight: 1 }),
            note(small as string, x as number, 750, 470),
          ]),
        ],
      },
      {
        background: PAPER,
        elements: [
          text('One place, three steps', 'dmSerif', [112, 104, 1600], 108, INK, { lineHeight: 1 }),
          ...[
            ['1', 'Bring it in', 'Drop a file or forward an email. No forms to fill in.', 120],
            ['2', 'Check it once', 'Anything unusual is marked before it can cause trouble.', 710],
            ['3', 'Send it on', 'The right people get the right part, automatically.', 1300],
          ].flatMap(([n, title, body, x]) => [
            shape('rect', [x as number, 340, 500, 580], '#ffffff', {
              cornerRadius: 32,
              shadow: { color: '#e5ddd0', blur: 30, offsetX: 0, offsetY: 12 },
            }),
            shape('ellipse', [(x as number) + 48, 392, 108, 108], CORAL),
            text(n as string, 'dmSerif', [(x as number) + 48, 409, 108], 68, '#ffffff', {
              align: 'center',
              lineHeight: 1,
            }),
            text(title as string, 'dmSans', [(x as number) + 48, 560, 410], 50, INK, { fontWeight: 700 }),
            note(body as string, (x as number) + 48, 640, 400),
          ]),
        ],
      },
      {
        background: PAPER,
        elements: [
          text('What happens next', 'dmSerif', [112, 104, 1600], 108, INK, { lineHeight: 1 }),
          line(144, 560, 1640, '#e8d9ca', 6),
          ...step(120, 'April', 'Pilot', 'Two teams try it with real work.', true),
          ...step(550, 'June', 'Adjust', 'We fix what they found and measure again.'),
          ...step(980, 'September', 'Roll out', 'Everyone moves over, one group a week.'),
          ...step(1410, 'December', 'Review', 'Keep, change or stop. We decide together.'),
        ],
      },
      {
        background: CORAL,
        elements: [
          shape('ellipse', [1240, 340, 1100, 1100], '#ffffff', { opacity: 0.14 }),
          text('We need one yes\nand two teams.', 'dmSerif', [112, 300, 1600], 168, '#ffffff', { lineHeight: 1 }),
          icon('mail', 120, 836, 56, '#ffffff'),
          text('you@company.example', 'dmSans', [200, 838, 1000], 44, '#ffffff', { fontWeight: 500 }),
        ],
      },
    ],
  },
  {
    ...deck,
    id: 'night-talk',
    name: 'Night talk',
    tags: ['slides', 'deck', 'conference', 'tech', 'dark', 'speaker', 'keynote'],
    pages: [
      {
        background: NIGHT,
        elements: [
          shape('ellipse', [1180, 180, 720, 720], '#7c5cff', { gradient: fade(60, '#7c5cff', '#22d3ee') }),
          photo(
            'ellipse',
            [1230, 230, 620, 620],
            person({ back: '#dfe4ff', skin: '#8d5a3c', hair: '#15121f', top: '#7c5cff', style: 'short' }),
          ),
          text('Small tools,\nlong lives', 'grotesk', [112, 250, 1100], 172, '#ffffff', {
            fontWeight: 700,
            lineHeight: 0.98,
            letterSpacing: -20,
          }),
          text('Why the software we keep is the software we understand', 'grotesk', [120, 676, 900], 44, '#aeb3d6', {
            lineHeight: 1.3,
          }),
          text('Dele Adeyemi', 'grotesk', [120, 916, 800], 38, LIME, { fontWeight: 700 }),
        ],
      },
      {
        background: LIME,
        elements: [
          text('01', 'grotesk', [120, 104, 400], 60, NIGHT, { fontWeight: 700 }),
          text('Start with\nwhat breaks', 'grotesk', [104, 440, 1700], 260, NIGHT, {
            fontWeight: 700,
            lineHeight: 0.94,
            letterSpacing: -30,
          }),
        ],
      },
      {
        background: NIGHT,
        elements: [
          text('Three rules we kept', 'grotesk', [112, 104, 1600], 100, '#ffffff', {
            fontWeight: 700,
            letterSpacing: -20,
          }),
          ...[
            'One person can explain it in five minutes',
            'It still works when the network does not',
            'Deleting it would take an afternoon',
          ].flatMap((rule, i) => [
            line(120, 360 + i * 200, 1680, '#32375a', 3),
            shape('ellipse', [120, 416 + i * 200, 84, 84], LIME),
            icon('check', 140, 436 + i * 200, 44, NIGHT),
            text(rule, 'grotesk', [256, 424 + i * 200, 1500], 60, '#ffffff', { fontWeight: 500 }),
          ]),
        ],
      },
      {
        background: NIGHT,
        elements: [
          text('“', 'grotesk', [104, 120, 300], 420, LIME, { fontWeight: 700, lineHeight: 0.9 }),
          text(
            'The best feature we shipped that year was the one we took out.',
            'grotesk',
            [120, 390, 1600],
            118,
            '#ffffff',
            { fontWeight: 500, lineHeight: 1.08, letterSpacing: -15 },
          ),
          text('From our own notes, week 41', 'grotesk', [120, 900, 1200], 40, '#aeb3d6'),
        ],
      },
    ],
  },
];
