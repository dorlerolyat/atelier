import { useEditor, useInsertArea } from '@/editor/store';
import { createText, type TextPreset } from '@/model/factory';
import { gradientCss } from '@/model/colors';
import { panelHeading } from '@/components/styles';
import type { TextElement } from '@/model/doc';

const tile = 'block w-full rounded-lg bg-ink-950 p-3 text-left ring-1 ring-ink-800 transition hover:ring-brand-500';

const BASIC_TEXT: { preset: TextPreset; label: string; sizeClass: string }[] = [
  { preset: 'heading', label: 'Add a heading', sizeClass: 'text-lg font-bold' },
  {
    preset: 'subheading',
    label: 'Add a subheading',
    sizeClass: 'text-base font-semibold',
  },
  { preset: 'body', label: 'Add body text', sizeClass: 'text-sm font-normal' },
];

interface TextStyle {
  name: string;
  text: string;
  patch: Partial<TextElement>;
}

/** Ready-made looks. Each uses a font that ships with the app. */
const STYLES: TextStyle[] = [
  { name: 'Poster', text: 'BIG NEWS', patch: { fontFamily: "'Anton', sans-serif", fontWeight: 400, lineHeight: 1 } },
  {
    name: 'Editorial',
    text: 'Quietly brilliant',
    patch: { fontFamily: "'DM Serif Display', serif", fontWeight: 400, lineHeight: 1.05 },
  },
  {
    name: 'Script',
    text: 'With love',
    patch: { fontFamily: "'Great Vibes', cursive", fontWeight: 400, color: '#9f1239' },
  },
  {
    name: 'Sunset',
    text: 'Golden hour',
    patch: {
      fontFamily: "'Outfit', sans-serif",
      fontWeight: 800,
      color: '#ea580c',
      gradient: {
        type: 'linear',
        angle: 0,
        stops: [
          { offset: 0, color: '#db2777' },
          { offset: 1, color: '#f59e0b' },
        ],
      },
    },
  },
  {
    name: 'Comic',
    text: 'POW!',
    patch: {
      fontFamily: "'Bangers', sans-serif",
      fontWeight: 400,
      color: '#facc15',
      outline: { color: '#111827', width: 6 },
    },
  },
  {
    name: 'Marker',
    text: 'Do not forget',
    patch: { fontFamily: "'Permanent Marker', cursive", fontWeight: 400, color: '#1d4ed8' },
  },
  {
    name: 'Small caps label',
    text: 'NEW COLLECTION',
    patch: { fontFamily: "'Montserrat', sans-serif", fontWeight: 600, letterSpacing: 300 },
  },
  { name: 'Code', text: 'npm run fun', patch: { fontFamily: "'JetBrains Mono', monospace", fontWeight: 500 } },
];

export function TextPanel() {
  const area = useInsertArea();
  const addElements = useEditor((s) => s.addElements);

  if (!area) return null;

  const addStyled = (style: TextStyle) =>
    addElements([{ ...createText(area, 'heading'), name: style.text, text: style.text, ...style.patch }]);

  return (
    <div className="h-full space-y-6 overflow-y-auto p-4">
      <section>
        <h3 className={panelHeading}>Add text</h3>
        <div className="space-y-2">
          {BASIC_TEXT.map((t) => (
            <button
              key={t.preset}
              type="button"
              onClick={() => addElements([createText(area, t.preset)])}
              className={`${tile} ${t.sizeClass} text-white`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className={panelHeading}>Styles</h3>
        <div className="grid grid-cols-2 gap-2">
          {STYLES.map((style) => {
            const { fontFamily, fontWeight, color, gradient, outline, letterSpacing } = style.patch;
            return (
              <button
                key={style.name}
                type="button"
                title={style.name}
                onClick={() => addStyled(style)}
                className="flex h-20 items-center justify-center overflow-hidden rounded-lg bg-white p-2 text-center ring-1 ring-ink-800 transition hover:ring-2 hover:ring-brand-500"
              >
                <span
                  className={letterSpacing ? 'text-[11px]' : 'text-xl leading-tight'}
                  style={{
                    fontFamily,
                    fontWeight,
                    color: gradient ? 'transparent' : (color ?? '#111111'),
                    background: gradient ? gradientCss(gradient) : undefined,
                    backgroundClip: gradient ? 'text' : undefined,
                    WebkitTextStroke: outline ? `3px ${outline.color}` : undefined,
                    paintOrder: 'stroke',
                    letterSpacing: letterSpacing ? `${letterSpacing / 1000}em` : undefined,
                  }}
                >
                  {style.text}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
