import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface MenuItemProps {
  icon: LucideIcon;
  children: ReactNode;
  /** Keyboard shortcut, shown on the right. */
  keys?: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function MenuItem({ icon: Icon, children, keys, danger, disabled, onClick }: MenuItemProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs transition disabled:opacity-35 ${
        danger ? 'text-red-300 hover:bg-red-500/20' : 'text-ink-200 hover:bg-ink-800 hover:text-white'
      }`}
    >
      <Icon size={14} className="shrink-0 opacity-80" />
      <span className="flex-1 truncate">{children}</span>
      {keys && <kbd className="font-sans text-[10px] text-ink-400">{keys}</kbd>}
    </button>
  );
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold text-ink-400">{children}</div>;
}

export const MenuDivider = () => <div className="my-1 border-t border-ink-800" />;

/** Row of small buttons, one per file format. */
export function FormatButtons<T extends string>({ formats, onPick }: { formats: T[]; onPick: (format: T) => void }) {
  return (
    <div className="flex gap-1 px-1.5 pb-1">
      {formats.map((f) => (
        <button
          key={f}
          type="button"
          onClick={() => onPick(f)}
          className="flex-1 rounded-md border border-ink-700 bg-ink-950 py-1 text-[11px] font-semibold text-ink-200 transition hover:border-brand-500 hover:text-white"
        >
          {f.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
