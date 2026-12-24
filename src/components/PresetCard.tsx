import { formatSize, type SizePreset } from '@/model/presets';

/** Card showing a proportional thumbnail of a document size. */
export function PresetCard({ preset, onSelect }: { preset: SizePreset; onSelect: (p: SizePreset) => void }) {
  const ratio = preset.width / preset.height;
  const box = 44;
  const w = ratio >= 1 ? box : box * ratio;
  const h = ratio >= 1 ? box / ratio : box;

  return (
    <button
      type="button"
      onClick={() => onSelect(preset)}
      className="group flex flex-col items-center gap-2 rounded-xl bg-ink-900 p-3 text-left ring-1 ring-ink-800 transition hover:bg-ink-800 hover:ring-brand-500/60 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none"
    >
      <div className="flex size-14 items-center justify-center">
        <div
          style={{ width: w, height: h }}
          className="rounded-sm bg-gradient-to-br from-brand-400/80 to-brand-600/80 shadow-lg transition group-hover:scale-105"
        />
      </div>
      <div className="w-full text-center">
        <div className="truncate text-sm font-medium">{preset.name}</div>
        <div className="text-xs text-ink-400">{formatSize(preset)}</div>
      </div>
    </button>
  );
}
