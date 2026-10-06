import { useState, useRef, useEffect } from 'react';
import { activePage, useEditor } from '@/editor/store';

export function PositionToolbar() {
  const selection = useEditor((s) => s.selection);
  const page = useEditor(activePage);
  const alignSelected = useEditor((s) => s.alignSelected);
  const distributeSelected = useEditor((s) => s.distributeSelected);
  const updateSelected = useEditor((s) => s.updateSelected);

  const [isOpen, setIsOpen] = useState(false);
  const [showOpacity, setShowOpacity] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const opacityRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
      if (opacityRef.current && !opacityRef.current.contains(e.target as Node)) {
        setShowOpacity(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!page || selection.length === 0) return null;

  const selectedEls = page.elements.filter((e) => selection.includes(e.id));
  const firstEl = selectedEls[0];
  if (!firstEl) return null;

  const allHidden = selectedEls.every((e) => e.hidden);
  const currentOpacity = firstEl.opacity ?? 1;

  const handleToggleHide = () => {
    const nextHidden = !allHidden;
    const patches = Object.fromEntries(selectedEls.map((e) => [e.id, { hidden: nextHidden }]));
    useEditor.getState().updateElements(patches, 'hide');
  };

  const handleOpacityChange = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    updateSelected({ opacity: clamped }, 'opacity');
  };

  return (
    <div className="flex items-center gap-1.5 text-xs select-none">
      {/* Hide / Show Toggle Button */}
      <button
        type="button"
        onClick={handleToggleHide}
        className={`flex items-center gap-1 rounded border border-ink-700 bg-ink-800 px-2 py-1 text-ink-300 hover:text-white transition ${
          allHidden ? 'border-amber-500/50 bg-amber-500/10 text-amber-300' : ''
        }`}
        title={allHidden ? 'Unhide Element' : 'Hide Element'}
      >
        <span>{allHidden ? '🙈' : '👁️'}</span>
        <span>{allHidden ? 'Hidden' : 'Hide'}</span>
      </button>

      {/* Opacity Control Button & Popover */}
      <div ref={opacityRef} className="relative inline-block">
        <button
          type="button"
          onClick={() => setShowOpacity(!showOpacity)}
          className={`flex items-center gap-1.5 rounded border border-ink-700 bg-ink-800 px-2 py-1 text-ink-300 hover:text-white transition ${
            showOpacity ? 'border-brand-500 text-white' : ''
          }`}
          title="Element Opacity / Transparency"
        >
          <span>🏁</span>
          <span>{Math.round(currentOpacity * 100)}%</span>
        </button>

        {showOpacity && (
          <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-xl border border-ink-700 bg-ink-900 p-3 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-ink-800 pb-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider">Opacity</span>
              <span className="text-xs font-bold text-brand-400">{Math.round(currentOpacity * 100)}%</span>
            </div>

            <div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={currentOpacity}
                onChange={(e) => handleOpacityChange(parseFloat(e.target.value))}
                className="w-full accent-brand-500 cursor-pointer"
              />
            </div>

            {/* Quick Percentage Presets */}
            <div className="grid grid-cols-4 gap-1 text-[11px]">
              {[25, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handleOpacityChange(pct / 100)}
                  className={`rounded-lg border py-1 text-center font-bold transition ${
                    Math.round(currentOpacity * 100) === pct
                      ? 'border-brand-500 bg-brand-600/20 text-white'
                      : 'border-ink-800 bg-ink-950 text-ink-400 hover:border-ink-700 hover:text-white'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="h-4 w-px bg-ink-800 mx-0.5" />

      {/* Position & Alignment Dropdown */}
      <div ref={containerRef} className="relative inline-block">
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
          <div className="absolute left-0 top-full z-50 mt-1 w-64 rounded-xl border border-ink-700 bg-ink-900 p-3 shadow-2xl space-y-3">
            {/* Alignment Grid */}
            <div>
              <span className="text-[11px] font-semibold text-ink-400 block mb-1.5">
                Align {selection.length === 1 ? 'to Page' : 'Selection'}
              </span>
              <div className="grid grid-cols-3 gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => alignSelected('left')}
                  className="rounded-lg bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
                >
                  Left
                </button>
                <button
                  type="button"
                  onClick={() => alignSelected('center')}
                  className="rounded-lg bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
                >
                  Center
                </button>
                <button
                  type="button"
                  onClick={() => alignSelected('right')}
                  className="rounded-lg bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
                >
                  Right
                </button>
                <button
                  type="button"
                  onClick={() => alignSelected('top')}
                  className="rounded-lg bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
                >
                  Top
                </button>
                <button
                  type="button"
                  onClick={() => alignSelected('middle')}
                  className="rounded-lg bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
                >
                  Middle
                </button>
                <button
                  type="button"
                  onClick={() => alignSelected('bottom')}
                  className="rounded-lg bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
                >
                  Bottom
                </button>
              </div>
            </div>

            {/* Distribute Space */}
            {selection.length >= 3 && (
              <div className="border-t border-ink-800 pt-2">
                <span className="text-[11px] font-semibold text-ink-400 block mb-1.5">Distribute Spacing</span>
                <div className="grid grid-cols-2 gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => distributeSelected('horizontal')}
                    className="rounded-lg bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
                  >
                    Horizontal
                  </button>
                  <button
                    type="button"
                    onClick={() => distributeSelected('vertical')}
                    className="rounded-lg bg-ink-800 py-1 hover:bg-ink-700 text-center text-ink-200"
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
    </div>
  );
}
