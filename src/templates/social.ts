import { bowl, city, hills, house, person, product, vase } from './art';
import { fade, icon, line, photo, shape, text } from './build';
import type { Template } from './types';

const square = { width: 1080, height: 1080, unit: 'px' as const, category: 'Social' as const };
const story = { width: 1080, height: 1920, unit: 'px' as const, category: 'Story' as const };
const video = { width: 1280, height: 720, unit: 'px' as const, category: 'Video' as const };

const DUSK = hills(
  ['#2b1d52', '#a83a6b', '#ff9a5a', '#ffd9a0'],
  '#fff1c9',
  ['#8c3a63', '#6a2a57', '#451f47', '#24143a'],
  655,
);
const MEADOW = hills(['#8fd3f4', '#d6f0fb', '#fef6dd'], '#ffffff', ['#a9d8a0', '#74bd83', '#3f9a6c', '#1f6f55'], 640);

export const SOCIAL_TEMPLATES: Template[] = [
  {
    ...square,
    id: 'slow-mornings',
    name: 'Slow mornings',
    tags: ['travel', 'photo', 'sunset', 'quote', 'landscape'],
    pages: [
      {
        background: '#2b1d52',
        elements: [
          photo('rect', [0, 0, 1080, 1080], DUSK),
          text('FIELD NOTES', 'montserrat', [80, 84, 500], 24, '#ffffff', { fontWeight: 600, letterSpacing: 320 }),
          text('No. 12', 'montserrat', [700, 84, 300], 24, '#ffffff', { fontWeight: 600, align: 'right' }),
          text('Slow mornings,\nfar places', 'dmSerif', [74, 190, 940], 132, '#ffffff', { lineHeight: 0.98 }),
          line(80, 958, 920, '#ffffff', 2, { opacity: 0.5 }),
          text('Seven quiet places to see the sun come up', 'dmSans', [80, 982, 920], 28, '#ffffff'),
        ],
      },
    ],
  },
  {
    ...square,
    id: 'fresh-drop',
    name: 'Fresh drop',
    tags: ['product', 'launch', 'shop', 'sale', 'new', 'beauty'],
    pages: [
      {
        background: '#d8f36b',
        elements: [
          text('FRESH', 'anton', [0, 28, 1080], 390, '#16240f', { align: 'center', lineHeight: 1 }),
          photo('arch', [300, 300, 480, 560], product(['#ffb199', '#ff7a6b'], '#ffe3d3', '#1f7a5c', '#fff6e6')),
          text('DROP', 'anton', [0, 646, 1080], 370, '#16240f', { align: 'center', lineHeight: 1 }),
          shape('star', [776, 350, 250, 250], '#7c3aed', { rotation: 14 }),
          text('from\n$24', 'archivo', [816, 434, 170], 38, '#ffffff', {
            align: 'center',
            rotation: 14,
            lineHeight: 1,
          }),
          text('Small batch. Out Friday.', 'grotesk', [64, 1010, 480], 28, '#16240f', { fontWeight: 700 }),
          text('yourshop.example', 'grotesk', [600, 1010, 416], 28, '#16240f', { fontWeight: 700, align: 'right' }),
        ],
      },
    ],
  },
  {
    ...square,
    id: 'gentle-reminder',
    name: 'Gentle reminder',
    tags: ['quote', 'calm', 'wellness', 'motivation', 'words'],
    pages: [
      {
        background: '#f6ece1',
        elements: [
          shape('blob', [610, -150, 700, 700], '#f2b8a0'),
          shape('blob', [-230, 700, 620, 600], '#c9d6b8', { rotation: 40 }),
          text('“', 'dmSerif', [84, 96, 300], 300, '#b4533a', { lineHeight: 1 }),
          text('You are allowed\nto do it slowly.', 'fraunces', [96, 380, 900], 112, '#3a2a24', {
            lineHeight: 1.06,
            fontWeight: 300,
          }),
          line(100, 716, 120, '#b4533a', 5),
          text('A note for the middle of the week', 'dmSans', [100, 748, 700], 30, '#6d554b'),
        ],
      },
    ],
  },
  {
    ...square,
    id: 'open-house',
    name: 'Open house',
    tags: ['real estate', 'home', 'listing', 'for sale', 'realtor', 'property'],
    pages: [
      {
        background: '#f7f3ec',
        elements: [
          photo('rect', [48, 48, 984, 590], house(['#a9d6ec', '#e8f4f2'], '#fdf6ea', '#b5533c', '#6d9c68'), {
            cornerRadius: 28,
          }),
          shape('ellipse', [770, 520, 230, 230], '#1f3d36'),
          text('Sun\n1–4 pm', 'dmSans', [770, 586, 230], 42, '#ffffff', {
            align: 'center',
            fontWeight: 700,
            lineHeight: 1.05,
          }),
          text('Open house', 'dmSerif', [60, 676, 700], 122, '#1f3d36', { lineHeight: 1 }),
          text('24 Orchard Lane, with a garden made for long dinners', 'dmSans', [64, 822, 952], 32, '#4d5f58', {
            lineHeight: 1.25,
          }),
          line(64, 926, 952, '#1f3d36', 2, { opacity: 0.25 }),
          icon('bed', 64, 956, 44, '#b5533c'),
          text('3 bedrooms', 'dmSans', [122, 960, 220], 30, '#1f3d36', { fontWeight: 500 }),
          icon('bath', 384, 956, 44, '#b5533c'),
          text('2 baths', 'dmSans', [442, 960, 200], 30, '#1f3d36', { fontWeight: 500 }),
          icon('ruler', 650, 956, 44, '#b5533c'),
          text('1,850 sq ft', 'dmSans', [708, 960, 300], 30, '#1f3d36', { fontWeight: 500 }),
        ],
      },
    ],
  },
  {
    ...square,
    id: 'sunday-soup',
    name: 'Sunday soup',
    tags: ['recipe', 'food', 'cooking', 'restaurant', 'menu'],
    pages: [
      {
        background: '#fbe3b9',
        elements: [
          photo(
            'ellipse',
            [630, -140, 740, 740],
            bowl('#fbe3b9', '#ffffff', '#e2662f', ['#c43d1e', '#ffe2a8', '#3f7d45']),
          ),
          text('Sunday\nsoup', 'fraunces', [64, 88, 700], 168, '#7a2413', { fontWeight: 900, lineHeight: 0.9 }),
          shape('rect', [68, 452, 236, 58], '#7a2413', { cornerRadius: 29 }),
          text('40 minutes', 'poppins', [68, 464, 236], 26, '#fbe3b9', { align: 'center', fontWeight: 600 }),
          line(68, 700, 944, '#7a2413', 3),
          text('You need', 'fraunces', [68, 728, 300], 40, '#7a2413', { fontWeight: 700 }),
          text('6 ripe tomatoes\n1 red pepper\n2 cloves of garlic', 'poppins', [68, 796, 420], 30, '#7a2413', {
            lineHeight: 1.4,
          }),
          text('Then', 'fraunces', [540, 728, 300], 40, '#7a2413', { fontWeight: 700 }),
          text(
            'Roast it all until the edges go dark. Blend with stock. Eat with too much bread.',
            'poppins',
            [540, 796, 476],
            30,
            '#7a2413',
            {
              lineHeight: 1.4,
            },
          ),
        ],
      },
    ],
  },
  {
    ...square,
    id: 'we-are-hiring',
    name: "We're hiring",
    tags: ['job', 'career', 'team', 'work', 'recruiting', 'business'],
    pages: [
      {
        background: '#ff5c39',
        elements: [
          shape('speech', [56, 56, 968, 700], '#fff4e8'),
          text('Come\nwork\nwith us', 'archivo', [116, 84, 880], 142, '#1b1b1f', { lineHeight: 0.94 }),
          shape('ellipse', [786, 116, 170, 170], '#ffc53d'),
          text('3 open\nroles', 'archivo', [786, 166, 170], 32, '#1b1b1f', { align: 'center', lineHeight: 1.05 }),
          text('Designer', 'grotesk', [300, 790, 480], 44, '#1b1b1f', { fontWeight: 700 }),
          line(300, 852, 724, '#1b1b1f', 3),
          text('Workshop lead', 'grotesk', [300, 862, 480], 44, '#1b1b1f', { fontWeight: 700 }),
          line(300, 924, 724, '#1b1b1f', 3),
          text('Weekend host', 'grotesk', [300, 934, 480], 44, '#1b1b1f', { fontWeight: 700 }),
          icon('arrow', 976, 794, 46, '#1b1b1f'),
          icon('arrow', 976, 866, 46, '#1b1b1f'),
          icon('arrow', 976, 938, 46, '#1b1b1f'),
          text('jobs@studio.example', 'grotesk', [300, 1012, 724], 28, '#1b1b1f', { fontWeight: 500 }),
        ],
      },
    ],
  },
  {
    ...square,
    id: 'big-weekend-sale',
    name: 'Big weekend sale',
    tags: ['discount', 'offer', 'shop', 'promo', 'percent', 'gradient'],
    pages: [
      {
        background: '#ff4d8d',
        gradient: fade(45, '#ff2e7e', '#ff7a3d', '#ffc23d'),
        elements: [
          shape('ellipse', [-160, -160, 560, 560], '#ffffff', { opacity: 0.14 }),
          shape('ellipse', [700, 640, 620, 620], '#ffffff', { opacity: 0.14 }),
          text('THIS WEEKEND ONLY', 'outfit', [0, 104, 1080], 38, '#ffffff', {
            align: 'center',
            fontWeight: 700,
            letterSpacing: 220,
          }),
          text('50%', 'archivo', [0, 220, 1080], 400, '#ffffff', {
            align: 'center',
            lineHeight: 1,
            shadow: { color: '#a81250', blur: 0, offsetX: 14, offsetY: 14 },
          }),
          text('off almost everything', 'outfit', [0, 682, 1080], 74, '#ffffff', { align: 'center', fontWeight: 600 }),
          shape('rect', [310, 838, 460, 112], '#24102b', { cornerRadius: 56 }),
          text('Shop the sale', 'outfit', [310, 866, 460], 46, '#ffffff', { align: 'center', fontWeight: 700 }),
        ],
      },
    ],
  },
  {
    ...square,
    id: 'podcast-episode',
    name: 'Podcast episode',
    tags: ['show', 'interview', 'audio', 'guest', 'music'],
    pages: [
      {
        background: '#17133a',
        elements: [
          shape('ellipse', [430, 210, 780, 780], '#5b3df5'),
          photo(
            'ellipse',
            [490, 270, 660, 660],
            person({ back: '#ffb84d', skin: '#a5673f', hair: '#201622', top: '#f4f0ff', style: 'bun' }),
          ),
          shape('rect', [64, 72, 220, 60], '#ffb84d', { cornerRadius: 30 }),
          text('Episode 48', 'grotesk', [64, 85, 220], 28, '#17133a', { align: 'center', fontWeight: 700 }),
          text('How to\nstart before\nyou feel\nready', 'grotesk', [60, 214, 620], 86, '#ffffff', {
            fontWeight: 700,
            lineHeight: 0.98,
          }),
          text('with Amara Osei', 'grotesk', [64, 676, 500], 38, '#ffb84d', { fontWeight: 500 }),
          ...[34, 70, 118, 82, 150, 96, 60, 128, 90, 44, 76, 30].map((h, i) =>
            shape('rect', [66 + i * 30, 900 - h / 2, 14, h], i < 7 ? '#ffffff' : '#7d73b8', {
              cornerRadius: 7,
              name: 'Sound wave',
            }),
          ),
          text('Out now, wherever you listen', 'grotesk', [64, 1000, 700], 28, '#c9c3ee'),
        ],
      },
    ],
  },

  // ───────────────────────── stories ─────────────────────────
  {
    ...story,
    id: 'weekend-market',
    name: 'Weekend market',
    tags: ['event', 'flowers', 'plants', 'local', 'craft', 'instagram'],
    pages: [
      {
        background: '#f4efe4',
        elements: [
          photo('arch', [110, 150, 860, 1010], vase('#e9b7a1', '#f6d9c6', '#2f4b3c', '#4f7f5c')),
          shape('ellipse', [720, 960, 270, 270], '#e4572e', { rotation: 0 }),
          text('Free\nentry', 'fredoka', [720, 1030, 270], 60, '#ffffff', {
            align: 'center',
            fontWeight: 600,
            lineHeight: 1,
          }),
          text('Weekend\nmarket', 'fraunces', [106, 1210, 900], 178, '#2f4b3c', { fontWeight: 700, lineHeight: 0.92 }),
          icon('clock', 112, 1606, 52, '#e4572e'),
          text('Saturday, 9 until noon', 'dmSans', [186, 1610, 780], 40, '#2f4b3c', { fontWeight: 500 }),
          icon('pin', 112, 1686, 52, '#e4572e'),
          text('The old station yard', 'dmSans', [186, 1690, 780], 40, '#2f4b3c', { fontWeight: 500 }),
        ],
      },
    ],
  },
  {
    ...story,
    id: 'ask-me-anything',
    name: 'Ask me anything',
    tags: ['question', 'q&a', 'chat', 'instagram', 'bubble'],
    pages: [
      {
        background: '#c7d2fe',
        gradient: fade(70, '#c7d2fe', '#fbcfe8'),
        elements: [
          shape('speech', [90, 300, 900, 700], '#4338ca'),
          text('Ask me\nanything', 'fredoka', [90, 420, 900], 172, '#ffffff', {
            align: 'center',
            fontWeight: 700,
            lineHeight: 0.96,
          }),
          shape('rect', [130, 1120, 820, 330], '#ffffff', {
            cornerRadius: 44,
            shadow: { color: '#a5a0d8', blur: 40, offsetX: 0, offsetY: 18 },
          }),
          text('Your question goes here', 'fredoka', [130, 1254, 820], 50, '#8b8fb5', { align: 'center' }),
          shape('heart', [800, 1040, 150, 140], '#f43f7f', { rotation: 14 }),
          text('I answer all of them on Sunday', 'fredoka', [90, 1560, 900], 46, '#4338ca', {
            align: 'center',
            fontWeight: 500,
          }),
        ],
      },
    ],
  },
  {
    ...story,
    id: 'rooftop-night',
    name: 'Rooftop night',
    tags: ['party', 'event', 'city', 'dj', 'music', 'instagram', 'invitation'],
    pages: [
      {
        background: '#120c2e',
        elements: [
          photo('rect', [0, 560, 1080, 1360], city(['#120c2e', '#43206b', '#d8447c'], '#150d33', '#4b2468', '#ffd479')),
          text('ROOFTOP', 'anton', [0, 150, 1080], 270, '#ffd479', { align: 'center', lineHeight: 1 }),
          text('Night', 'vibes', [0, 372, 1080], 330, '#ff6fa3', { align: 'center', lineHeight: 1 }),
          shape('rect', [120, 1500, 840, 280], '#120c2e', { cornerRadius: 36, opacity: 0.92 }),
          text('Friday 18 June', 'outfit', [120, 1546, 840], 76, '#ffffff', { align: 'center', fontWeight: 700 }),
          text('Doors at eight. Bring a jacket.', 'outfit', [120, 1660, 840], 44, '#ffd479', { align: 'center' }),
        ],
      },
    ],
  },

  // ───────────────────────── video thumbnails ─────────────────────────
  {
    ...video,
    id: 'big-reaction',
    name: 'Big reaction',
    tags: ['youtube', 'thumbnail', 'bold', 'arrow', 'face'],
    pages: [
      {
        background: '#0ea5e9',
        gradient: fade(20, '#1d4ed8', '#22d3ee'),
        elements: [
          shape('ellipse', [690, 40, 700, 700], '#ffffff', { opacity: 0.2 }),
          photo(
            'rect',
            [640, 80, 640, 640],
            person({ back: 'none', skin: '#f0bf98', hair: '#5b2c17', top: '#facc15', style: 'short' }),
            { name: 'Person (cut out your own photo)' },
          ),
          text('I TRIED\nIT FOR\n30 DAYS', 'anton', [48, 44, 760], 186, '#ffffff', {
            lineHeight: 0.98,
            outline: { color: '#0b1430', width: 12 },
          }),
          line(520, 330, 290, '#facc15', 22, { endCap: 'arrow', rotation: -8 }),
        ],
      },
    ],
  },
  {
    ...video,
    id: 'seven-tools',
    name: 'Seven tools',
    tags: ['youtube', 'thumbnail', 'list', 'number', 'top 10', 'tutorial'],
    pages: [
      {
        background: '#fde047',
        elements: [
          shape('rect', [0, 0, 500, 720], '#18181b'),
          text('7', 'archivo', [0, 44, 500], 600, '#fde047', { align: 'center', lineHeight: 1 }),
          text('tools I use\nevery\nsingle day', 'archivo', [556, 118, 700], 104, '#18181b', { lineHeight: 0.98 }),
          shape('rect', [560, 518, 420, 92], '#18181b', { cornerRadius: 46 }),
          text('And they are free', 'dmSans', [560, 542, 420], 38, '#fde047', { align: 'center', fontWeight: 700 }),
        ],
      },
    ],
  },
  {
    ...video,
    id: 'day-in-the-hills',
    name: 'A day in the hills',
    tags: ['youtube', 'thumbnail', 'vlog', 'travel', 'handwriting', 'nature'],
    pages: [
      {
        background: '#8fd3f4',
        elements: [
          photo('rect', [0, 0, 1280, 720], MEADOW),
          text('a day in\nthe hills', 'caveat', [70, 56, 800], 210, '#134e4a', {
            fontWeight: 700,
            lineHeight: 0.78,
          }),
          shape('rect', [76, 590, 290, 66], '#1f6f55', { cornerRadius: 33 }),
          text('No plan, one bag', 'dmSans', [76, 607, 290], 28, '#ffffff', { align: 'center', fontWeight: 700 }),
        ],
      },
    ],
  },
];
