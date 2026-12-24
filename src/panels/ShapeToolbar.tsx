import { PaintPicker } from '@/components/PaintPicker';
import type { ShapeElement, SvgElement } from '@/model/doc';
import { useEditor } from '@/editor/store';

interface ShapeToolbarProps {
  element: ShapeElement | SvgElement;
}

export function ShapeToolbar({ element }: ShapeToolbarProps) {
  const updateSelected = useEditor((s) => s.updateSelected);

  return (
    <div className="flex items-center gap-3 text-xs">
      {element.type === 'shape' ? (
        <PaintPicker
          title="Fill Color"
          label="Fill"
          color={element.fill}
          gradient={element.gradient}
          onChange={(fill, gradient) => updateSelected({ fill, gradient }, 'fill-color')}
        />
      ) : (
        <label className="flex cursor-pointer items-center gap-1.5 text-ink-300" title="Fill Color">
          <span>Color</span>
          <input
            type="color"
            value={element.fill || '#8b5cf6'}
            onChange={(e) => updateSelected({ fill: e.target.value }, 'fill-color')}
            className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>
      )}

      <div className="h-4 w-px bg-ink-800" />

      {/* Stroke Color */}
      <label className="flex items-center gap-1.5 cursor-pointer text-ink-400" title="Border / Stroke Color">
        <span>Border:</span>
        <input
          type="color"
          value={element.stroke || '#000000'}
          onChange={(e) =>
            // A border with no width would look like nothing happened.
            updateSelected({ stroke: e.target.value, strokeWidth: element.strokeWidth || 4 }, 'stroke-color')
          }
          className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
        />
      </label>

      {/* Stroke Width Stepper */}
      <div className="flex items-center gap-1 text-ink-400">
        <span>Width:</span>
        <input
          type="number"
          min="0"
          max="50"
          value={element.strokeWidth}
          onChange={(e) => updateSelected({ strokeWidth: Math.max(0, parseInt(e.target.value) || 0) })}
          className="w-12 rounded border border-ink-700 bg-ink-800 px-1.5 py-0.5 text-center text-xs text-white focus:outline-none"
        />
        <span>px</span>
      </div>

      {element.type === 'shape' && element.shape === 'rect' && (
        <>
          <div className="h-4 w-px bg-ink-800" />

          {/* Corner Radius */}
          <div className="flex items-center gap-1.5 text-ink-400">
            <span>Radius:</span>
            <input
              type="range"
              min="0"
              max={Math.round(Math.min(element.w, element.h) / 2)}
              value={element.cornerRadius}
              onChange={(e) => updateSelected({ cornerRadius: parseInt(e.target.value) || 0 }, 'corner-radius')}
              className="w-20 accent-brand-500"
            />
            <span className="w-6 text-[11px] text-ink-300">{element.cornerRadius}px</span>
          </div>
        </>
      )}
    </div>
  );
}
