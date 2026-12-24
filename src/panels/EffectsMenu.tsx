import { Sparkles } from 'lucide-react';
import { Popover, Slider } from '@/components/Popover';
import { useEditor } from '@/editor/store';
import type { Element, ShadowStyle } from '@/model/doc';

const px = (v: number) => `${v} px`;

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between font-medium text-white">
      {label}
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-brand-500"
      />
    </label>
  );
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  return (
    <label className="flex items-center justify-between text-ink-300">
      {label}
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-14 cursor-pointer rounded border-0 bg-transparent p-0"
      />
    </label>
  );
}

/** Shadow for anything, and an outline for text. Sizes follow the element so defaults look right on any page. */
export function EffectsMenu({ element }: { element: Element }) {
  const updateSelected = useEditor((s) => s.updateSelected);
  const size = element.type === 'text' ? element.fontSize : Math.min(element.w, element.h);
  const unit = Math.max(2, Math.round(size * (element.type === 'text' ? 0.06 : 0.03)));
  const reach = Math.max(20, unit * 5);

  const { shadow } = element;
  const setShadow = (patch: Partial<ShadowStyle>) =>
    updateSelected({ shadow: { ...(shadow as ShadowStyle), ...patch } }, 'shadow');
  // The picker has no transparency, so strength lives in the color's last two digits.
  const shadowColor = shadow?.color.slice(0, 7) ?? '#000000';
  const strength = Math.round((parseInt(shadow?.color.slice(7, 9) || 'ff', 16) / 255) * 100);
  const withStrength = (color: string, percent: number) =>
    color +
    Math.round((percent / 100) * 255)
      .toString(16)
      .padStart(2, '0');

  const outline = element.type === 'text' ? element.outline : null;

  return (
    <Popover
      title="Effects"
      label={
        <>
          <Sparkles size={15} /> Effects
        </>
      }
    >
      <Toggle
        label="Shadow"
        on={!!shadow}
        onChange={(on) =>
          updateSelected({ shadow: on ? { color: '#00000066', blur: unit * 2, offsetX: 0, offsetY: unit } : null })
        }
      />
      {shadow && (
        <>
          <ColorRow
            label="Color"
            value={shadowColor}
            onChange={(color) => setShadow({ color: withStrength(color, strength) })}
          />
          <Slider
            label="Strength"
            value={strength}
            min={5}
            max={100}
            step={5}
            format={(v) => `${v}%`}
            onChange={(v) => setShadow({ color: withStrength(shadowColor, v) })}
          />
          <Slider
            label="Softness"
            value={shadow.blur}
            min={0}
            max={reach * 2}
            format={px}
            onChange={(blur) => setShadow({ blur })}
          />
          <Slider
            label="Across"
            value={shadow.offsetX}
            min={-reach}
            max={reach}
            format={px}
            onChange={(offsetX) => setShadow({ offsetX })}
          />
          <Slider
            label="Down"
            value={shadow.offsetY}
            min={-reach}
            max={reach}
            format={px}
            onChange={(offsetY) => setShadow({ offsetY })}
          />
        </>
      )}

      {element.type === 'text' && (
        <div className="space-y-3 border-t border-ink-800 pt-3">
          <Toggle
            label="Outline"
            on={!!outline}
            onChange={(on) => updateSelected({ outline: on ? { color: '#ffffff', width: unit } : null })}
          />
          {outline && (
            <>
              <ColorRow
                label="Color"
                value={outline.color}
                onChange={(color) => updateSelected({ outline: { ...outline, color } }, 'outline')}
              />
              <Slider
                label="Thickness"
                value={outline.width}
                min={1}
                max={Math.max(10, unit * 3)}
                format={px}
                onChange={(width) => updateSelected({ outline: { ...outline, width } }, 'outline')}
              />
            </>
          )}
        </div>
      )}
    </Popover>
  );
}
