import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  Blend,
  Eye,
  EyeOff,
  Move,
} from 'lucide-react';
import { Popover, Slider, toolButton } from '@/components/Popover';
import { iconButton, panelHeading, textField } from '@/components/styles';
import { activePage, useEditor } from '@/editor/store';

const ALIGN = [
  ['left', 'Left', AlignStartVertical],
  ['center', 'Center', AlignCenterVertical],
  ['right', 'Right', AlignEndVertical],
  ['top', 'Top', AlignStartHorizontal],
  ['middle', 'Middle', AlignCenterHorizontal],
  ['bottom', 'Bottom', AlignEndHorizontal],
] as const;

export function PositionToolbar() {
  const selection = useEditor((s) => s.selection);
  const page = useEditor(activePage);
  const { alignSelected, distributeSelected, updateSelected, updateElements } = useEditor.getState();

  const selected = page?.elements.filter((e) => selection.includes(e.id)) ?? [];
  const first = selected[0];
  if (!first) return null;
  const hidden = selected.every((e) => e.hidden);
  const percent = Math.round(first.opacity * 100);

  const number = (label: string, value: number, min: number, set: (v: number) => void) => (
    <label className="text-ink-300">
      {label}
      <input
        type="number"
        value={Math.round(value)}
        onChange={(e) => set(Math.max(min, parseInt(e.target.value) || 0))}
        className={`${textField} mt-1`}
      />
    </label>
  );

  return (
    <div className="flex select-none items-center gap-1">
      <Popover
        title="Transparency"
        label={
          <>
            <Blend size={15} /> <span className="tabular-nums">{percent}%</span>
          </>
        }
      >
        <Slider
          label="Opacity"
          value={first.opacity}
          min={0}
          max={1}
          step={0.01}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(opacity) => updateSelected({ opacity }, 'opacity')}
        />
      </Popover>

      <Popover
        title="Position and size"
        label={
          <>
            <Move size={15} /> Position
          </>
        }
      >
        <div>
          <h3 className={panelHeading}>{selected.length === 1 ? 'Align to the page' : 'Align to each other'}</h3>
          <div className="flex justify-between">
            {ALIGN.map(([op, label, Icon]) => (
              <button
                key={op}
                type="button"
                title={label}
                aria-label={label}
                onClick={() => alignSelected(op)}
                className={iconButton}
              >
                <Icon size={17} />
              </button>
            ))}
          </div>
        </div>
        {selected.length > 2 && (
          <div>
            <h3 className={panelHeading}>Space evenly</h3>
            <div className="flex gap-1">
              <button type="button" onClick={() => distributeSelected('horizontal')} className={toolButton}>
                <AlignHorizontalSpaceAround size={16} /> Across
              </button>
              <button type="button" onClick={() => distributeSelected('vertical')} className={toolButton}>
                <AlignVerticalSpaceAround size={16} /> Down
              </button>
            </div>
          </div>
        )}
        {selected.length === 1 && (
          <div className="grid grid-cols-2 gap-2">
            {number('X', first.x, -Infinity, (x) => updateSelected({ x }, 'x'))}
            {number('Y', first.y, -Infinity, (y) => updateSelected({ y }, 'y'))}
            {number('Width', first.w, 1, (w) => updateSelected({ w }, 'w'))}
            {first.type !== 'text' && number('Height', first.h, 1, (h) => updateSelected({ h }, 'h'))}
            {number('Rotation', first.rotation, -360, (rotation) => updateSelected({ rotation }, 'rotation'))}
          </div>
        )}
      </Popover>

      <button
        type="button"
        aria-pressed={hidden}
        onClick={() => updateElements(Object.fromEntries(selected.map((e) => [e.id, { hidden: !hidden }])), 'hide')}
        className={iconButton}
        title={hidden ? 'Show' : 'Hide'}
      >
        {hidden ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}
