import { useState } from 'react';
import { useEditor, useInsertArea } from '@/editor/store';
import { ShapeGlyph } from '@/components/ShapeGlyph';
import { panelHeading, quietButton, textField } from '@/components/styles';
import type { LineElement, ShapeKind } from '@/model/doc';
import { createFrame, createLine, createShape } from '@/model/factory';
import { createQr } from '@/model/qr';
import { SHAPE_NAMES } from '@/model/shapes';
import { notifyError } from '@/platform/notify';

const SHAPES = Object.keys(SHAPE_NAMES) as ShapeKind[];

const FRAMES: [ShapeKind, string][] = [
  ['rect', 'Square'],
  ['ellipse', 'Circle'],
  ['arch', 'Arch'],
  ['blob', 'Blob'],
  ['heart', 'Heart'],
  ['hexagon', 'Hexagon'],
  ['star', 'Star'],
  ['diamond', 'Diamond'],
];

const LINES: { label: string; patch: Partial<LineElement>; dash?: string }[] = [
  { label: 'Line', patch: {} },
  { label: 'Arrow', patch: { endCap: 'arrow' } },
  { label: 'Dashed line', patch: { dash: 'dashed' }, dash: '9 6' },
  { label: 'Dotted line', patch: { dash: 'dotted' }, dash: '0.01 8' },
];

const tile =
  'flex items-center justify-center rounded-lg bg-ink-950 p-3 text-ink-200 ring-1 ring-ink-800 transition hover:text-white hover:ring-brand-500';

export function ElementsPanel() {
  const area = useInsertArea();
  const addElements = useEditor((s) => s.addElements);

  const [qrText, setQrText] = useState('');

  if (!area) return null;

  return (
    <div className="h-full space-y-6 overflow-y-auto p-4">
      <section>
        <h3 className={panelHeading}>Shapes</h3>
        <div className="grid grid-cols-4 gap-2">
          {SHAPES.map((kind) => (
            <button
              key={kind}
              type="button"
              title={SHAPE_NAMES[kind]}
              aria-label={SHAPE_NAMES[kind]}
              onClick={() => addElements([createShape(area, kind)])}
              className={`${tile} aspect-square`}
            >
              <ShapeGlyph shape={kind} className="size-full" />
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className={panelHeading}>Lines</h3>
        <div className="grid grid-cols-2 gap-2">
          {LINES.map(({ label, patch, dash }) => (
            <button
              key={label}
              type="button"
              title={label}
              aria-label={label}
              onClick={() => addElements([{ ...createLine(area, patch.endCap), ...patch, name: label }])}
              className={tile}
            >
              <svg viewBox="0 0 80 12" className="w-full" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                <path
                  d={patch.endCap ? 'M2 6 H68' : 'M2 6 H78'}
                  strokeDasharray={dash}
                  strokeLinecap={patch.dash === 'dotted' ? 'round' : 'butt'}
                />
                {patch.endCap && <path d="M66 0 L78 6 L66 12 Z" fill="currentColor" stroke="none" />}
              </svg>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className={panelHeading}>Photo frames</h3>
        <p className="mb-2 text-[11px] text-ink-400">Drop a photo on a frame to fill it.</p>
        <div className="grid grid-cols-4 gap-2">
          {FRAMES.map(([mask, label]) => (
            <button
              key={mask}
              type="button"
              title={`${label} photo frame`}
              aria-label={`${label} photo frame`}
              onClick={() => addElements([createFrame(area, mask)])}
              className={`${tile} aspect-square text-sky-300/80`}
            >
              <ShapeGlyph shape={mask} className="size-full" />
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className={panelHeading}>QR code</h3>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              addElements([createQr(area, qrText.trim())]);
              setQrText('');
            } catch (err) {
              notifyError(err);
            }
          }}
        >
          <input
            aria-label="Link or text for the QR code"
            placeholder="Link or text"
            value={qrText}
            onChange={(e) => setQrText(e.target.value)}
            className={textField}
          />
          <button type="submit" className={quietButton}>
            Add
          </button>
        </form>
        <p className="mt-2 text-[11px] text-ink-400">The code holds the link itself, so it never expires.</p>
      </section>
    </div>
  );
}
