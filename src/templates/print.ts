import { person, vase } from './art';
import { fade, icon, line, photo, shape, text } from './build';
import type { Template } from './types';

const letter = { width: 816, height: 1056, unit: 'in' as const, category: 'Print' as const };
const card = { width: 336, height: 192, unit: 'in' as const, category: 'Business card' as const };

const dish = (name: string, note: string, price: string, x: number, y: number) => [
  text(name, 'cormorant', [x, y, 250], 25, '#2c2a26', { fontWeight: 700 }),
  text(price, 'cormorant', [x + 250, y, 56], 25, '#a5552f', { fontWeight: 700, align: 'right' }),
  text(note, 'dmSans', [x, y + 31, 290], 13.5, '#6b665c', { lineHeight: 1.3 }),
];

const job = (when: string, role: string, place: string, what: string, y: number) => [
  text(when, 'inter', [300, y + 3, 110], 12, '#6b7280', { fontWeight: 500 }),
  text(role, 'inter', [414, y, 340], 15, '#111827', { fontWeight: 700 }),
  text(place, 'inter', [414, y + 21, 340], 13, '#0f766e', { fontWeight: 500 }),
  text(what, 'inter', [414, y + 44, 342], 12.5, '#374151', { lineHeight: 1.4 }),
];

export const PRINT_TEMPLATES: Template[] = [
  {
    id: 'jazz-night',
    name: 'Jazz night',
    category: 'Print',
    width: 1728,
    height: 2304,
    unit: 'in',
    tags: ['poster', 'music', 'concert', 'geometric', 'bauhaus', 'event'],
    pages: [
      {
        background: '#f3e6cf',
        elements: [
          shape('rect', [0, 0, 864, 768], '#12355b'),
          shape('ellipse', [132, 84, 600, 600], '#f2a541'),
          shape('ellipse', [282, 234, 300, 300], '#12355b'),
          shape('rect', [864, 0, 864, 768], '#d7263d'),
          shape('arch', [964, 118, 664, 650], '#f3e6cf'),
          shape('arch', [1130, 330, 332, 438], '#12355b'),
          shape('rect', [0, 768, 576, 576], '#f2a541'),
          shape('triangle', [0, 768, 576, 576], '#d7263d'),
          shape('rect', [576, 768, 576, 576], '#1b998b'),
          ...[0, 1, 2, 3, 4].map((i) =>
            shape('rect', [636 + i * 96, 856 + i * 34, 48, 400 - i * 68], '#f3e6cf', { name: 'Bar' }),
          ),
          shape('rect', [1152, 768, 576, 576], '#12355b'),
          shape('ellipse', [1212, 828, 456, 456], '#f3e6cf'),
          shape('ellipse', [1404, 1020, 72, 72], '#d7263d'),
          text('JAZZ\nNIGHT', 'righteous', [90, 1392, 1100], 330, '#12355b', { lineHeight: 0.92 }),
          text('Thursday\n14 May\n8 pm', 'outfit', [1230, 1440, 430], 88, '#d7263d', {
            fontWeight: 700,
            lineHeight: 1.08,
          }),
          line(100, 2090, 1528, '#12355b', 6),
          text('The Blue Room, 5 Canal Street', 'outfit', [100, 2126, 1000], 52, '#12355b', { fontWeight: 600 }),
          text('Free before nine', 'outfit', [1100, 2126, 528], 52, '#12355b', { fontWeight: 600, align: 'right' }),
        ],
      },
    ],
  },
  {
    ...letter,
    id: 'farmers-market',
    name: 'Farmers market',
    tags: ['flyer', 'food', 'local', 'vegetables', 'community', 'event'],
    pages: [
      {
        background: '#24503a',
        elements: [
          shape('ellipse', [-180, 560, 1176, 900], '#f4c542'),
          text('FARMERS', 'bebas', [0, 58, 816], 250, '#fbf3dc', { align: 'center', lineHeight: 1 }),
          text('MARKET', 'bebas', [0, 262, 816], 286, '#f4c542', { align: 'center', lineHeight: 1 }),
          // A tomato, a carrot and a lemon.
          shape('ellipse', [96, 590, 220, 206], '#d9412b'),
          shape('star', [160, 556, 92, 78], '#2f7a4a'),
          shape('triangle', [350, 640, 116, 280], '#ee7b30', { rotation: 180 }),
          shape('blob', [362, 566, 92, 100], '#2f7a4a'),
          shape('ellipse', [500, 604, 226, 172], '#fff3a8', { rotation: -18 }),
          shape('ellipse', [530, 628, 166, 124], '#f7dc4f', { rotation: -18 }),
          text('Every Sunday, 8 am to 1 pm', 'fredoka', [0, 930, 816], 42, '#24503a', {
            align: 'center',
            fontWeight: 600,
          }),
          text('Town square, next to the library', 'fredoka', [0, 986, 816], 26, '#24503a', {
            align: 'center',
            fontWeight: 500,
          }),
        ],
      },
    ],
  },
  {
    ...letter,
    id: 'morning-yoga',
    name: 'Morning yoga',
    tags: ['flyer', 'wellness', 'class', 'health', 'calm', 'studio'],
    pages: [
      {
        background: '#efe7dd',
        elements: [
          shape('arch', [58, 58, 700, 660], '#c98f73'),
          photo('arch', [88, 88, 640, 630], vase('#dcc3b0', '#f2e2d4', '#8b4f3a', '#7a8f6a')),
          text('Morning yoga', 'cormorant', [0, 742, 816], 104, '#4a3128', {
            align: 'center',
            fontWeight: 500,
            lineHeight: 1,
          }),
          text('Six unhurried weeks for complete beginners', 'dmSans', [188, 872, 440], 21, '#6d5146', {
            align: 'center',
            lineHeight: 1.35,
          }),
          line(58, 944, 700, '#c98f73', 1.5),
          text('Tuesdays\n7:00 am', 'dmSans', [58, 962, 220], 19, '#4a3128', { fontWeight: 700, lineHeight: 1.35 }),
          text('Mats provided\nWear anything', 'dmSans', [298, 962, 220], 19, '#4a3128', {
            align: 'center',
            lineHeight: 1.35,
          }),
          text('Book a place\nstudio.example', 'dmSans', [538, 962, 220], 19, '#4a3128', {
            fontWeight: 700,
            align: 'right',
            lineHeight: 1.35,
          }),
        ],
      },
    ],
  },
  {
    id: 'birthday-invite',
    name: 'Birthday invite',
    category: 'Print',
    width: 480,
    height: 672,
    unit: 'in',
    tags: ['party', 'invitation', 'kids', 'balloons', 'card', 'celebration'],
    pages: [
      {
        background: '#bfe6f5',
        elements: [
          line(108, 260, 190, '#5b7f91', 1.5, { rotation: 74 }),
          line(142, 290, 210, '#5b7f91', 1.5, { rotation: 92 }),
          line(178, 262, 190, '#5b7f91', 1.5, { rotation: 108 }),
          shape('ellipse', [44, 46, 136, 162], '#f4587a'),
          shape('ellipse', [306, 40, 136, 162], '#7a5cf0'),
          shape('ellipse', [168, 18, 150, 180], '#ffc53d'),
          shape('ellipse', [72, 72, 28, 40], '#ffffff', { opacity: 0.5, rotation: 24 }),
          shape('ellipse', [200, 46, 30, 44], '#ffffff', { opacity: 0.5, rotation: 24 }),
          shape('ellipse', [334, 66, 28, 40], '#ffffff', { opacity: 0.5, rotation: 24 }),
          shape('rect', [36, 262, 408, 374], '#ffffff', { cornerRadius: 28 }),
          text('Milo is turning', 'fredoka', [36, 288, 408], 34, '#2b3a55', { align: 'center', fontWeight: 500 }),
          text('six!', 'fredoka', [36, 316, 408], 132, '#f4587a', { align: 'center', fontWeight: 700, lineHeight: 1 }),
          text('Cake, games and a very big slide', 'fredoka', [66, 466, 348], 21, '#2b3a55', { align: 'center' }),
          shape('rect', [96, 510, 288, 46], '#ffc53d', { cornerRadius: 23 }),
          text('Saturday 3 May, 2 pm', 'fredoka', [96, 521, 288], 21, '#2b3a55', { align: 'center', fontWeight: 600 }),
          text('12 Maple Road. Call Jo to say yes.', 'fredoka', [66, 578, 348], 18, '#5b6b86', { align: 'center' }),
        ],
      },
    ],
  },
  {
    ...letter,
    id: 'dinner-menu',
    name: 'Dinner menu',
    tags: ['restaurant', 'food', 'cafe', 'list', 'elegant'],
    pages: [
      {
        background: '#fbf8f1',
        elements: [
          shape('rect', [28, 28, 760, 1000], '#fbf8f1', { stroke: '#a5552f', strokeWidth: 1.5 }),
          text('Olive & Ember', 'cormorant', [0, 84, 816], 84, '#2c2a26', {
            align: 'center',
            fontWeight: 600,
            lineHeight: 1,
          }),
          text('SUPPER, FROM SIX', 'dmSans', [0, 184, 816], 14, '#a5552f', {
            align: 'center',
            fontWeight: 700,
            letterSpacing: 300,
          }),
          line(358, 228, 100, '#a5552f', 1.5),
          text('To start', 'vibes', [76, 262, 306], 48, '#a5552f'),
          ...dish('Charred leeks', 'Hazelnut, soft egg, brown butter', '9', 76, 336),
          ...dish('Tomato salad', 'Peach, basil, torn mozzarella', '11', 76, 416),
          ...dish('Warm focaccia', 'Rosemary, sea salt, good olive oil', '6', 76, 496),
          text('Mains', 'vibes', [434, 262, 306], 48, '#a5552f'),
          ...dish('Roast chicken', 'Lemon, garlic, crisp potatoes', '22', 434, 336),
          ...dish('Squash gnocchi', 'Sage, aged cheese, black pepper', '18', 434, 416),
          ...dish('Grilled bream', 'Fennel, capers, herb dressing', '24', 434, 496),
          line(76, 602, 664, '#a5552f', 1, { opacity: 0.5 }),
          text('Something sweet', 'vibes', [76, 632, 306], 48, '#a5552f'),
          ...dish('Burnt cheesecake', 'Sour cherry', '8', 76, 706),
          ...dish('Chocolate pot', 'Olive oil, flaky salt', '8', 76, 776),
          text('To drink', 'vibes', [434, 632, 306], 48, '#a5552f'),
          ...dish('House red or white', 'By the glass', '7', 434, 706),
          ...dish('Blood orange soda', 'Made here every morning', '4', 434, 776),
          text(
            'Tell us about allergies before you order. We are happy to change most dishes.',
            'dmSans',
            [158, 926, 500],
            14,
            '#6b665c',
            {
              align: 'center',
              lineHeight: 1.45,
            },
          ),
        ],
      },
    ],
  },
  {
    ...letter,
    id: 'clear-resume',
    name: 'Clear resume',
    tags: ['cv', 'job', 'work', 'professional', 'simple'],
    pages: [
      {
        background: '#ffffff',
        elements: [
          shape('rect', [0, 0, 256, 1056], '#0f3d3a'),
          photo(
            'ellipse',
            [58, 56, 140, 140],
            person({ back: '#99d5c9', skin: '#e2ac84', hair: '#3a2419', top: '#ffffff', style: 'long' }),
          ),
          text('Contact', 'inter', [36, 236, 190], 14, '#99d5c9', { fontWeight: 700 }),
          text('rowan@mail.example\n555 0142\nPortland, Oregon', 'inter', [36, 262, 196], 12.5, '#ffffff', {
            lineHeight: 1.7,
          }),
          text('Good at', 'inter', [36, 364, 190], 14, '#99d5c9', { fontWeight: 700 }),
          text(
            'Planning and budgets\nWriting that gets read\nRunning calm meetings\nSpreadsheets\nSpanish',
            'inter',
            [36, 390, 196],
            12.5,
            '#ffffff',
            { lineHeight: 1.7 },
          ),
          text('Education', 'inter', [36, 538, 190], 14, '#99d5c9', { fontWeight: 700 }),
          text('BA Communication\nState University\n2014 to 2018', 'inter', [36, 564, 196], 12.5, '#ffffff', {
            lineHeight: 1.7,
          }),
          text('Rowan Ellis', 'inter', [298, 58, 470], 50, '#111827', {
            fontWeight: 800,
            letterSpacing: -25,
            lineHeight: 1,
          }),
          text('Project coordinator', 'inter', [300, 120, 460], 20, '#0f766e', { fontWeight: 500 }),
          text(
            'I keep complicated work moving: clear plans, short updates, and no surprises. Eight years with small teams in health and education.',
            'inter',
            [300, 160, 456],
            13.5,
            '#374151',
            { lineHeight: 1.5 },
          ),
          line(300, 254, 456, '#d1d5db', 1),
          text('Experience', 'inter', [300, 276, 300], 18, '#111827', { fontWeight: 700 }),
          ...job(
            '2022 to now',
            'Senior project coordinator',
            'Harbor Health',
            'Run 12 clinic projects a year with a team of six. Cut the average delay from five weeks to one by moving to shared weekly plans.',
            316,
          ),
          ...job(
            '2019 to 2022',
            'Project coordinator',
            'Bright Path Schools',
            'Opened three after-school sites on time. Built the budget tracker the whole organization still uses.',
            446,
          ),
          ...job(
            '2018 to 2019',
            'Office assistant',
            'Elm Street Clinic',
            'Looked after scheduling for nine staff and rewrote the welcome pack for new patients.',
            566,
          ),
          line(300, 686, 456, '#d1d5db', 1),
          text('Projects I am proud of', 'inter', [300, 708, 400], 18, '#111827', { fontWeight: 700 }),
          ...job(
            '2024',
            'Mobile vaccine van',
            'Harbor Health',
            'Planned routes and staffing for 40 stops. Reached 3,100 people in one summer.',
            748,
          ),
          ...job(
            '2021',
            'Homework help line',
            'Bright Path Schools',
            'Set up a phone line staffed by volunteers, with 200 calls a month by spring.',
            858,
          ),
        ],
      },
    ],
  },

  // ───────────────────────── business cards ─────────────────────────
  {
    ...card,
    id: 'color-block-card',
    name: 'Color block card',
    tags: ['studio', 'designer', 'modern', 'bold'],
    pages: [
      {
        background: '#fdf3e3',
        elements: [
          shape('rect', [0, 0, 96, 96], '#e4572e'),
          shape('ellipse', [0, 96, 96, 96], '#2e5fa3'),
          shape('arch', [96, 0, 48, 96], '#f3b61f'),
          shape('triangle', [96, 96, 48, 96], '#17443b'),
          text('Ines Moreau', 'grotesk', [168, 44, 160], 20, '#1d1d1f', { fontWeight: 700 }),
          text('Ceramics & workshops', 'grotesk', [168, 70, 160], 10, '#5c564c'),
          text('hello@ines.example\n555 0177', 'grotesk', [168, 128, 160], 9, '#1d1d1f', { lineHeight: 1.45 }),
        ],
      },
    ],
  },
  {
    ...card,
    id: 'monogram-card',
    name: 'Monogram card',
    tags: ['elegant', 'law', 'consulting', 'dark', 'classic'],
    pages: [
      {
        background: '#1c2b27',
        elements: [
          shape('ellipse', [40, 51, 90, 90], '#1c2b27', { stroke: '#d8b878', strokeWidth: 1.2 }),
          text('HW', 'cormorant', [40, 74, 90], 38, '#d8b878', { align: 'center', fontWeight: 500, lineHeight: 1 }),
          line(108, 96, 92, '#d8b878', 0.8, { rotation: 90, opacity: 0.6 }),
          text('Helena Ward', 'cormorant', [174, 54, 150], 22, '#f6efe0', { fontWeight: 600 }),
          text('ATTORNEY', 'montserrat', [174, 82, 150], 6.5, '#d8b878', { fontWeight: 600, letterSpacing: 300 }),
          text('555 0110\nhelena@ward.example', 'montserrat', [174, 108, 150], 7.5, '#f6efe0', { lineHeight: 1.6 }),
        ],
      },
    ],
  },
  {
    ...card,
    id: 'sunrise-card',
    name: 'Sunrise card',
    tags: ['gradient', 'creative', 'colorful', 'freelance'],
    pages: [
      {
        background: '#7c3aed',
        gradient: fade(20, '#4c1d95', '#db2777', '#fb923c'),
        elements: [
          shape('ellipse', [226, 96, 160, 160], '#ffffff', { opacity: 0.18 }),
          shape('ellipse', [256, 126, 100, 100], '#ffffff', { opacity: 0.25 }),
          text('Kai Tanaka', 'outfit', [24, 24, 280], 30, '#ffffff', { fontWeight: 700, lineHeight: 1 }),
          text('Films, photos, small miracles', 'outfit', [24, 60, 280], 11, '#ffffff'),
          icon('globe', 24, 134, 11, '#ffffff'),
          text('kai.example', 'outfit', [40, 133, 170], 9.5, '#ffffff'),
          icon('mail', 24, 152, 11, '#ffffff'),
          text('hi@kai.example', 'outfit', [40, 151, 170], 9.5, '#ffffff'),
        ],
      },
    ],
  },
];
