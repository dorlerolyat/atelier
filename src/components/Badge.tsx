import type { ReactNode } from 'react';

type Tone = 'ok' | 'warn' | 'muted';

const TONES: Record<Tone, string> = {
  ok: 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/30',
  warn: 'bg-amber-500/10 text-amber-300 ring-amber-500/30',
  muted: 'bg-ink-800 text-ink-300 ring-ink-700',
};

const DOTS: Record<Tone, string> = {
  ok: 'bg-emerald-400',
  warn: 'bg-amber-400',
  muted: 'bg-ink-500',
};

export function Badge({ tone, children, title }: { tone: Tone; children: ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${TONES[tone]}`}
    >
      <span className={`size-1.5 rounded-full ${DOTS[tone]}`} />
      {children}
    </span>
  );
}
