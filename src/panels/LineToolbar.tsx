import { useEditor } from '@/editor/store';
import type { LineCap, LineDash, LineElement } from '@/model/doc';
import { lineBoxHeight } from '@/model/factory';

const select = 'h-7 rounded-md border border-ink-700 bg-ink-800 px-1.5 text-white focus:outline-brand-500';

const CAPS: Record<LineCap, string> = { none: 'Plain', arrow: 'Arrow', dot: 'Dot' };
const DASHES: Record<LineDash, string> = { solid: 'Solid', dashed: 'Dashed', dotted: 'Dotted' };

function Choice<T extends string>(props: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (value: T) => void;
}) {
  return (
    <label className="flex items-center gap-1.5 text-ink-300">
      {props.label}
      <select value={props.value} onChange={(e) => props.onChange(e.target.value as T)} className={select}>
        {(Object.entries(props.options) as [T, string][]).map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function LineToolbar({ element }: { element: LineElement }) {
  const updateSelected = useEditor((s) => s.updateSelected);

  const setThickness = (strokeWidth: number) => {
    // Grow the box evenly so the line itself stays where it is.
    const h = lineBoxHeight(strokeWidth);
    updateSelected({ strokeWidth, h, y: element.y + (element.h - h) / 2 }, 'line-width');
  };

  return (
    <div className="flex items-center gap-3">
      <input
        type="color"
        title="Line Color"
        value={element.stroke}
        onChange={(e) => updateSelected({ stroke: e.target.value }, 'line-color')}
        className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
      />
      <label className="flex items-center gap-1.5 text-ink-300">
        Thickness
        <input
          type="number"
          min={1}
          max={100}
          value={element.strokeWidth}
          onChange={(e) => setThickness(Math.min(100, Math.max(1, parseInt(e.target.value) || 1)))}
          className={`${select} w-14 text-center`}
        />
      </label>
      <Choice
        label="Style"
        value={element.dash}
        options={DASHES}
        onChange={(dash: LineDash) => updateSelected({ dash })}
      />
      <Choice
        label="Start"
        value={element.startCap}
        options={CAPS}
        onChange={(startCap: LineCap) => updateSelected({ startCap })}
      />
      <Choice
        label="End"
        value={element.endCap}
        options={CAPS}
        onChange={(endCap: LineCap) => updateSelected({ endCap })}
      />
    </div>
  );
}
