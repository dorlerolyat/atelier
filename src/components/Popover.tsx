import { useEffect, useRef, useState, type ReactNode } from 'react';

interface PopoverProps {
  label: ReactNode;
  title: string;
  /** Pass a function to get a way to close the panel from inside it. */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** Which edge of the button the panel hangs from. */
  side?: 'top' | 'bottom';
  align?: 'left' | 'right';
  buttonClass?: string;
  panelClass?: string;
}

export const toolButton =
  'flex h-7 items-center gap-1.5 rounded-md px-2 text-ink-200 transition hover:bg-ink-800 hover:text-white disabled:opacity-30 aria-expanded:bg-ink-800 aria-pressed:bg-brand-600 aria-pressed:text-white';

/** A button that opens a small panel. Closes on Escape or a press anywhere else. */
export function Popover({
  label,
  title,
  children,
  side = 'bottom',
  align = 'left',
  buttonClass,
  panelClass = 'w-64 space-y-3 p-3',
}: PopoverProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPress = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
    };
    // Capture, so the canvas can't swallow the press and Escape doesn't also deselect.
    document.addEventListener('pointerdown', onPress, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPress, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        ref={buttonRef}
        type="button"
        title={title}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={buttonClass ?? toolButton}
      >
        {label}
      </button>
      {open && (
        <div
          className={`absolute z-50 rounded-xl border border-ink-700 bg-ink-900 text-xs shadow-2xl ${panelClass} ${
            side === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2'
          } ${align === 'left' ? 'left-0' : 'right-0'}`}
        >
          {typeof children === 'function' ? children(() => setOpen(false)) : children}
        </div>
      )}
    </div>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  onChange: (value: number) => void;
}

export function Slider({ label, value, min, max, step = 1, format = String, onChange }: SliderProps) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-ink-300">
        <span>{label}</span>
        <span className="tabular-nums">{format(value)}</span>
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full cursor-pointer accent-brand-500"
      />
    </label>
  );
}
