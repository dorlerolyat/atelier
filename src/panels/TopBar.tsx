import { useMemo } from 'react';
import { controllerRef } from '@/editor/CanvasController';
import { activePage, useEditor } from '@/editor/store';

export function TopBar() {
  const doc = useEditor((s) => s.doc);
  const page = useEditor(activePage);
  const selection = useEditor((s) => s.selection);
  const past = useEditor((s) => s.past);
  const future = useEditor((s) => s.future);
  const undo = useEditor((s) => s.undo);
  const redo = useEditor((s) => s.redo);
  const closeDoc = useEditor((s) => s.closeDoc);
  const setTitle = useEditor((s) => s.setTitle);
  const updateSelected = useEditor((s) => s.updateSelected);

  const selected = useMemo(() => {
    if (!page) return [];
    const ids = new Set(selection);
    return page.elements.filter((e) => ids.has(e.id));
  }, [page, selection]);

  if (!doc) return null;

  const firstSel = selected[0];

  return (
    <div className="flex h-12 items-center justify-between border-b border-ink-800 bg-ink-900 px-4 text-xs">
      {/* Left controls: Home & Doc Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={closeDoc}
          className="flex items-center gap-1 rounded px-2 py-1 text-ink-300 transition hover:bg-ink-800 hover:text-white"
        >
          ← Home
        </button>
        <div className="h-4 w-px bg-ink-800" />
        <input
          type="text"
          value={doc.title}
          onChange={(e) => setTitle(e.target.value)}
          className="rounded border border-transparent bg-transparent px-2 py-1 font-semibold text-white transition hover:border-ink-700 focus:border-brand-500 focus:outline-none"
        />
      </div>

      {/* Middle controls: Contextual properties of selection */}
      <div className="flex items-center gap-3">
        {selected.length === 1 && firstSel && (
          <>
            {firstSel.type === 'shape' && (
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-ink-400">
                  Fill:
                  <input
                    type="color"
                    value={firstSel.fill}
                    onChange={(e) => updateSelected({ fill: e.target.value }, 'color')}
                    className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>
              </div>
            )}

            {firstSel.type === 'text' && (
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-ink-400">
                  Color:
                  <input
                    type="color"
                    value={firstSel.color}
                    onChange={(e) => updateSelected({ color: e.target.value }, 'color')}
                    className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>
                <div className="h-4 w-px bg-ink-800" />
                <button
                  onClick={() => updateSelected({ fontWeight: firstSel.fontWeight >= 700 ? 400 : 700 })}
                  className={`rounded px-2 py-1 font-bold ${
                    firstSel.fontWeight >= 700 ? 'bg-brand-600/30 text-brand-300' : 'text-ink-400 hover:text-white'
                  }`}
                >
                  B
                </button>
                <button
                  onClick={() => updateSelected({ fontStyle: firstSel.fontStyle === 'italic' ? 'normal' : 'italic' })}
                  className={`rounded px-2 py-1 italic ${
                    firstSel.fontStyle === 'italic' ? 'bg-brand-600/30 text-brand-300' : 'text-ink-400 hover:text-white'
                  }`}
                >
                  I
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Right controls: Undo/Redo & Zoom */}
      <div className="flex items-center gap-2">
        <button
          onClick={undo}
          disabled={past.length === 0}
          className="rounded px-2 py-1 text-ink-300 disabled:opacity-30 hover:bg-ink-800 hover:text-white"
          title="Undo (Ctrl+Z)"
        >
          ↩ Undo
        </button>
        <button
          onClick={redo}
          disabled={future.length === 0}
          className="rounded px-2 py-1 text-ink-300 disabled:opacity-30 hover:bg-ink-800 hover:text-white"
          title="Redo (Ctrl+Y)"
        >
          ↪ Redo
        </button>
        <div className="h-4 w-px bg-ink-800" />
        <button
          onClick={() => controllerRef.current?.fit()}
          className="rounded px-2 py-1 text-ink-300 hover:bg-ink-800 hover:text-white"
        >
          Fit
        </button>
      </div>
    </div>
  );
}
