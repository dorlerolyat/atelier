import { useMemo } from 'react';
import { useEditor } from '@/editor/store';
import { docColors, gradientCss } from '@/model/colors';
import type { GradientStyle } from '@/model/doc';
import { useBrand } from '@/platform/brand';
import { Popover, Slider } from './Popover';

const SWATCHES = [
  '#000000',
  '#475569',
  '#94a3b8',
  '#ffffff',
  '#ef4444',
  '#f97316',
  '#facc15',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
];

const GRADIENTS: [string, string][] = [
  ['#7c3aed', '#ec4899'],
  ['#2563eb', '#22d3ee'],
  ['#f97316', '#facc15'],
  ['#be123c', '#fb923c'],
  ['#047857', '#a3e635'],
  ['#0f172a', '#475569'],
  ['#fda4af', '#fde68a'],
  ['#c4b5fd', '#a5f3fc'],
];

const twoStops = (from: string, to: string): GradientStyle['stops'] => [
  { offset: 0, color: from },
  { offset: 1, color: to },
];

interface PaintPickerProps {
  title: string;
  color: string;
  gradient?: GradientStyle | null;
  /** Fires with the solid color and, when chosen, the gradient that covers it. */
  onChange: (color: string, gradient: GradientStyle | null) => void;
  label?: string;
  side?: 'top' | 'bottom';
  align?: 'left' | 'right';
  /** For things that can only be one color. */
  solidOnly?: boolean;
}

function Swatches({ label, colors, onPick }: { label?: string; colors: string[]; onPick: (color: string) => void }) {
  if (!colors.length) return null;
  return (
    <div>
      {label && <div className="mb-1.5 text-ink-300">{label}</div>}
      <div className="grid grid-cols-6 gap-1.5">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            title={c}
            aria-label={`Color ${c}`}
            onClick={() => onPick(c)}
            className="aspect-square rounded-md ring-1 ring-white/20 transition hover:scale-110"
            style={{ background: c }}
          />
        ))}
      </div>
    </div>
  );
}

function SolidColors({ color, onPick }: { color: string; onPick: (color: string) => void }) {
  const brand = useBrand((s) => s.colors);
  const doc = useEditor((s) => s.doc);
  const inDesign = useMemo(
    () =>
      doc
        ? docColors(doc)
            .filter((c) => !SWATCHES.includes(c))
            .slice(0, 12)
        : [],
    [doc],
  );
  return (
    <>
      <Swatches label="Brand" colors={brand} onPick={onPick} />
      <Swatches label={brand.length ? 'Basic' : undefined} colors={SWATCHES} onPick={onPick} />
      <Swatches label="In this design" colors={inDesign} onPick={onPick} />
      <label className="flex items-center justify-between text-ink-300">
        Custom color
        <input
          type="color"
          aria-label="Custom color"
          value={color}
          onChange={(e) => onPick(e.target.value)}
          className="h-8 w-16 cursor-pointer rounded-md border-0 bg-transparent p-0"
        />
      </label>
    </>
  );
}

const tab =
  'flex-1 rounded-md py-1 font-medium text-ink-300 transition hover:text-white aria-pressed:bg-ink-700 aria-pressed:text-white';

export function PaintPicker({
  title,
  color,
  gradient = null,
  onChange,
  label,
  side,
  align,
  solidOnly,
}: PaintPickerProps) {
  const start = gradient ?? { type: 'linear' as const, angle: 45, stops: twoStops(...GRADIENTS[0]!) };
  const setGradient = (patch: Partial<GradientStyle>) => onChange(color, { ...start, ...patch });
  const setStop = (index: number, value: string) =>
    setGradient({ stops: start.stops.map((s, i) => (i === index ? { ...s, color: value } : s)) });

  return (
    <Popover
      title={title}
      side={side}
      align={align}
      label={
        <>
          <span
            className="size-5 rounded-full ring-1 ring-white/40"
            style={{ background: gradient ? gradientCss(gradient) : color }}
          />
          {label}
        </>
      }
    >
      {!solidOnly && (
        <div className="flex gap-1 rounded-lg bg-ink-950 p-1">
          <button type="button" aria-pressed={!gradient} onClick={() => onChange(color, null)} className={tab}>
            Solid
          </button>
          <button type="button" aria-pressed={!!gradient} onClick={() => setGradient({})} className={tab}>
            Gradient
          </button>
        </div>
      )}

      {gradient ? (
        <>
          <div className="grid grid-cols-8 gap-1.5">
            {GRADIENTS.map(([from, to]) => (
              <button
                key={from + to}
                type="button"
                aria-label={`Gradient ${from} to ${to}`}
                onClick={() => setGradient({ stops: twoStops(from, to) })}
                className="aspect-square rounded-md ring-1 ring-white/20 transition hover:scale-110"
                style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {gradient.stops.map((stop, i) => (
              <input
                key={i}
                type="color"
                aria-label={i === 0 ? 'First color' : i === gradient.stops.length - 1 ? 'Last color' : 'Middle color'}
                value={stop.color}
                onChange={(e) => setStop(i, e.target.value)}
                className="h-8 flex-1 cursor-pointer rounded-md border-0 bg-transparent p-0"
              />
            ))}
          </div>
          <div className="flex gap-1 rounded-lg bg-ink-950 p-1">
            <button
              type="button"
              aria-pressed={gradient.type === 'linear'}
              onClick={() => setGradient({ type: 'linear' })}
              className={tab}
            >
              Straight
            </button>
            <button
              type="button"
              aria-pressed={gradient.type === 'radial'}
              onClick={() => setGradient({ type: 'radial' })}
              className={tab}
            >
              Round
            </button>
          </div>
          {gradient.type === 'linear' && (
            <Slider
              label="Angle"
              value={gradient.angle}
              min={0}
              max={360}
              step={15}
              format={(v) => `${v}°`}
              onChange={(angle) => setGradient({ angle })}
            />
          )}
        </>
      ) : (
        <SolidColors color={color} onPick={(c) => onChange(c, null)} />
      )}
    </Popover>
  );
}
