import { useState } from 'react';
import { activePage, useEditor } from '@/editor/store';

interface ResizeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PresetSize {
  id: string;
  name: string;
  icon: string;
  w: number;
  h: number;
}

const PRESET_SIZES: PresetSize[] = [
  { id: 'doc', name: 'Doc Page', icon: '📄', w: 810, h: 1080 },
  { id: 'poster', name: 'Poster', icon: '🖼️', w: 1080, h: 1620 },
  { id: 'post', name: 'Instagram Post', icon: '📱', w: 1080, h: 1080 },
  { id: 'story', name: 'Instagram Story', icon: '📱', w: 1080, h: 1920 },
  { id: 'presentation', name: 'Presentation Slide', icon: '🖥️', w: 1920, h: 1080 },
  { id: 'flyer', name: 'Print Flyer (8.5×11")', icon: '🖨️', w: 816, h: 1056 },
];

export function ResizeModal({ isOpen, onClose }: ResizeModalProps) {
  const pageId = useEditor((s) => s.activePageId);
  // Remount per open/page so the inputs always start from the current page size.
  return isOpen ? <ResizeDialog key={pageId} onClose={onClose} /> : null;
}

function ResizeDialog({ onClose }: Pick<ResizeModalProps, 'onClose'>) {
  const doc = useEditor((s) => s.doc);
  const page = useEditor(activePage);
  const resizePage = useEditor((s) => s.resizePage);

  const [width, setWidth] = useState<number>(page?.width ?? doc?.width ?? 1080);
  const [height, setHeight] = useState<number>(page?.height ?? doc?.height ?? 1080);
  const [applyToAll, setApplyToAll] = useState<boolean>(true);

  if (!doc || !page) return null;

  const handleApply = () => {
    if (width > 0 && height > 0) {
      resizePage(page.id, width, height, applyToAll);
      onClose();
    }
  };

  const handleSelectPreset = (preset: PresetSize) => {
    setWidth(preset.w);
    setHeight(preset.h);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 select-none">
      <div className="w-full max-w-md rounded-2xl border border-ink-700 bg-ink-900 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-ink-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">📐</span>
            <h2 className="text-lg font-bold text-white">Resize Page & Canvas</h2>
          </div>
          <button type="button" onClick={onClose} className="text-ink-400 hover:text-white text-base">
            ✕
          </button>
        </div>

        {/* Custom Width & Height Inputs */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-ink-500 block mb-2">
            Custom Dimensions (Pixels)
          </label>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-ink-400 block mb-1 font-medium">Width (px)</span>
              <input
                type="number"
                min="100"
                max="10000"
                value={width}
                onChange={(e) => setWidth(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-white focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <span className="text-ink-400 block mb-1 font-medium">Height (px)</span>
              <input
                type="number"
                min="100"
                max="10000"
                value={height}
                onChange={(e) => setHeight(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-white focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Quick Size Presets */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-ink-500 block mb-2">
            Quick Size Presets
          </label>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {PRESET_SIZES.map((p) => {
              const isSelected = width === p.w && height === p.h;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className={`flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                    isSelected
                      ? 'border-brand-500 bg-brand-600/20 text-white'
                      : 'border-ink-800 bg-ink-950 text-ink-300 hover:border-ink-700 hover:text-white'
                  }`}
                >
                  <span className="text-lg">{p.icon}</span>
                  <div className="truncate">
                    <div className="font-bold truncate">{p.name}</div>
                    <div className="text-[10px] text-ink-500">
                      {p.w} × {p.h} px
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scope Checkbox */}
        {doc.pages.length > 1 && (
          <label className="flex items-center gap-2 text-xs text-ink-300 cursor-pointer border-t border-ink-800 pt-3">
            <input
              type="checkbox"
              checked={applyToAll}
              onChange={(e) => setApplyToAll(e.target.checked)}
              className="rounded border-ink-700 bg-ink-950 accent-brand-500"
            />
            <span>Apply resize to all pages ({doc.pages.length})</span>
          </label>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 border-t border-ink-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-medium text-ink-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="rounded-lg bg-brand-600 px-5 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-brand-500"
          >
            Apply Resize
          </button>
        </div>
      </div>
    </div>
  );
}
