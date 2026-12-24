import { useEditor, useInsertArea } from '@/editor/store';
import { createText, type TextPreset, newId } from '@/model/factory';
import type { TextElement } from '@/model/doc';

const BASIC_TEXT: { preset: TextPreset; label: string; desc: string; sizeClass: string }[] = [
  { preset: 'heading', label: 'Add a heading', desc: 'Large title text', sizeClass: 'text-lg font-bold' },
  {
    preset: 'subheading',
    label: 'Add a subheading',
    desc: 'Medium section title',
    sizeClass: 'text-base font-semibold',
  },
  { preset: 'body', label: 'Add body text', desc: 'Standard body text', sizeClass: 'text-sm font-normal' },
];

interface FontPairing {
  id: string;
  name: string;
  fontFamily: string;
  fontWeight: number;
  fontStyle: 'normal' | 'italic';
  previewText: string;
  color: string;
}

const FONT_PAIRINGS: FontPairing[] = [
  {
    id: 'playfair',
    name: 'Classic Elegance',
    fontFamily: "'Playfair Display', serif",
    fontWeight: 700,
    fontStyle: 'italic',
    previewText: 'Elegance & Style',
    color: '#fef08a',
  },
  {
    id: 'bebas',
    name: 'Bold Headline',
    fontFamily: "'Bebas Neue', sans-serif",
    fontWeight: 400,
    fontStyle: 'normal',
    previewText: 'BIG IMPACT TITLE',
    color: '#60a5fa',
  },
  {
    id: 'caveat',
    name: 'Handwritten Script',
    fontFamily: "'Caveat', cursive",
    fontWeight: 700,
    fontStyle: 'normal',
    previewText: 'Handmade Notes',
    color: '#f472b6',
  },
  {
    id: 'montserrat',
    name: 'Modern Geometric',
    fontFamily: "'Montserrat', sans-serif",
    fontWeight: 800,
    fontStyle: 'normal',
    previewText: 'GEOMETRIC SANS',
    color: '#a78bfa',
  },
  {
    id: 'mono',
    name: 'Tech Code',
    fontFamily: "'Fira Code', monospace",
    fontWeight: 500,
    fontStyle: 'normal',
    previewText: 'const atelier = true;',
    color: '#34d399',
  },
];

export function TextPanel() {
  const area = useInsertArea();
  const addElements = useEditor((s) => s.addElements);

  if (!area) return null;

  const handleAddPairing = (p: FontPairing) => {
    const base = createText(area, 'heading');
    const styledText: TextElement = {
      ...base,
      id: newId(),
      name: p.name,
      text: p.previewText,
      fontFamily: p.fontFamily,
      fontWeight: p.fontWeight,
      fontStyle: p.fontStyle,
      color: p.color,
    };
    addElements([styledText]);
  };

  return (
    <div className="p-4 space-y-6 overflow-y-auto max-h-full">
      {/* Basic Text Insertions */}
      <div>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-500">Default Text</h3>
        <div className="space-y-2">
          {BASIC_TEXT.map((t) => (
            <button
              key={t.preset}
              onClick={() => addElements([createText(area, t.preset)])}
              className="flex w-full flex-col rounded-lg bg-ink-900 p-3 text-left ring-1 ring-ink-800 transition hover:bg-ink-800 hover:ring-brand-500"
            >
              <span className={`${t.sizeClass} text-white`}>{t.label}</span>
              <span className="text-xs text-ink-500">{t.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Font Pairings & Curated Styles */}
      <div>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-500">Font Combinations</h3>
        <div className="space-y-2">
          {FONT_PAIRINGS.map((p) => (
            <button
              key={p.id}
              onClick={() => handleAddPairing(p)}
              className="flex w-full flex-col rounded-lg bg-ink-900 p-3 text-left ring-1 ring-ink-800 transition hover:bg-ink-800 hover:ring-brand-500"
            >
              <span style={{ fontFamily: p.fontFamily, color: p.color }} className="text-base font-semibold truncate">
                {p.previewText}
              </span>
              <span className="text-[11px] text-ink-500">{p.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
