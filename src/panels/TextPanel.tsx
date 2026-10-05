import { useEditor } from '@/editor/store';
import { createText, type TextPreset } from '@/model/factory';

const TEXT_OPTIONS: { preset: TextPreset; label: string; desc: string; sizeClass: string }[] = [
  { preset: 'heading', label: 'Add a heading', desc: 'Large title text', sizeClass: 'text-lg font-bold' },
  {
    preset: 'subheading',
    label: 'Add a subheading',
    desc: 'Medium section title',
    sizeClass: 'text-base font-semibold',
  },
  { preset: 'body', label: 'Add body text', desc: 'Standard body text', sizeClass: 'text-sm font-normal' },
];

export function TextPanel() {
  const doc = useEditor((s) => s.doc);
  const addElements = useEditor((s) => s.addElements);

  if (!doc) return null;

  return (
    <div className="p-4 space-y-3">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-500">Text Styles</h3>
      {TEXT_OPTIONS.map((t) => (
        <button
          key={t.preset}
          onClick={() => addElements([createText(doc, t.preset)])}
          className="flex w-full flex-col rounded-lg bg-ink-900 p-3 text-left ring-1 ring-ink-800 transition hover:bg-ink-800 hover:ring-brand-500"
        >
          <span className={`${t.sizeClass} text-white`}>{t.label}</span>
          <span className="text-xs text-ink-500">{t.desc}</span>
        </button>
      ))}
    </div>
  );
}
