import { useEditor, useInsertArea } from '@/editor/store';
import { createShape } from '@/model/factory';

const SHAPE_PRESETS = [
  { kind: 'rect', label: 'Rectangle', color: '#8b5cf6' },
  { kind: 'ellipse', label: 'Circle / Ellipse', color: '#3b82f6' },
  { kind: 'triangle', label: 'Triangle', color: '#10b981' },
] as const;

export function ElementsPanel() {
  const area = useInsertArea();
  const addElements = useEditor((s) => s.addElements);

  if (!area) return null;

  return (
    <div className="p-4">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-500">Shapes</h3>
      <div className="grid grid-cols-3 gap-2">
        {SHAPE_PRESETS.map((s) => (
          <button
            key={s.kind}
            onClick={() => addElements([createShape(area, s.kind, s.color)])}
            className="flex flex-col items-center justify-center rounded-lg bg-ink-900 p-3 ring-1 ring-ink-800 transition hover:bg-ink-800 hover:ring-brand-500"
          >
            <div
              className={`mb-2 size-8 ${
                s.kind === 'rect'
                  ? 'rounded-sm'
                  : s.kind === 'ellipse'
                    ? 'rounded-full'
                    : '[clip-path:polygon(50%_0%,0%_100%,100%_100%)]'
              }`}
              style={{ backgroundColor: s.color }}
            />
            <span className="text-xs font-medium text-ink-300">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
