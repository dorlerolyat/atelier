import { useState, useRef, useEffect } from 'react';
import { activePage, useEditor } from '@/editor/store';

export function PositionToolbar() {
  const selection = useEditor((s) => s.selection);
  const page = useEditor(activePage);
  const alignSelected = useEditor((s) => s.alignSelected);
  const distributeSelected = useEditor((s) => s.distributeSelected);
  const updateSelected = useEditor((s) => s.updateSelected);

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!page || selection.length === 0) return null;

  const selectedEls = page.elements.filter((e) => selection.includes(e.id));
  const firstEl = selectedEls[0];

  return (
    <div ref={containerRef} className="relative inline-block text-xs">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`rounded border border-ink-700 bg-ink-800 px-2.5 py-1 text-ink-300 hover:text-white transition ${
          isOpen ? 'border-brand-500 text-white' : ''
        }`}
        title="Position & Alignment"
      >
        📐 Position
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-50 mt-1 w-64 rounded-lg border border-ink-700 bg-ink-900 p-3 shadow-xl space-y-3">
          {/* Alignment Grid */}
          <div>
            <span className="text-[11px] font-semibold text-ink-400 block mb-1.5">
              Align {selection.length === 1 ? 'to Page' : 'Selection'}
            </span>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => alignSelected('left')}
                className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
              >
                Left
              </button>
              <button
                type="button"
                onClick={() => alignSelected('center')}
                className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
              >
                Center
              </button>
              <button
                type="button"
                onClick={() => alignSelected('right')}
                className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
              >
                Right
              </button>
              <button
                type="button"
                onClick={() => alignSelected('top')}
                className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
              >
                Top
              </button>
              <button
                type="button"
                onClick={() => alignSelected('middle')}
                className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
              >
                Middle
              </button>
              <button
                type="button"
                onClick={() => alignSelected('bottom')}
                className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
              >
                Bottom
              </button>
            </div>
          </div>

          {/* Distribute Space */}
          {selection.length >= 3 && (
            <div className="border-t border-ink-800 pt-2">
              <span className="text-[11px] font-semibold text-ink-400 block mb-1.5">Distribute Spacing</span>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => distributeSelected('horizontal')}
                  className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
                >
                  Horizontal
                </button>
                <button
                  type="button"
                  onClick={() => distributeSelected('vertical')}
                  className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
                >
                  Vertical
                </button>
              </div>
            </div>
          )}

          {/* Numeric Position & Dimensions */}
          {selection.length === 1 && firstEl && (
            <div className="border-t border-ink-800 pt-2 grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-ink-400 block">X Position</label>
                <input
                  type="number"
                  value={firstEl.x}
                  onChange={(e) => updateSelected({ x: parseInt(e.target.value) || 0 })}
                  className="w-full rounded border border-ink-700 bg-ink-950 px-1.5 py-0.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-ink-400 block">Y Position</label>
                <input
                  type="number"
                  value={firstEl.y}
                  onChange={(e) => updateSelected({ y: parseInt(e.target.value) || 0 })}
                  className="w-full rounded border border-ink-700 bg-ink-950 px-1.5 py-0.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-ink-400 block">Width</label>
                <input
                  type="number"
                  value={firstEl.w}
                  onChange={(e) => updateSelected({ w: Math.max(1, parseInt(e.target.value) || 1) })}
                  className="w-full rounded border border-ink-700 bg-ink-950 px-1.5 py-0.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-ink-400 block">Height</label>
                <input
                  type="number"
                  value={firstEl.h}
                  onChange={(e) => updateSelected({ h: Math.max(1, parseInt(e.target.value) || 1) })}
                  className="w-full rounded border border-ink-700 bg-ink-950 px-1.5 py-0.5 text-xs text-white"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
