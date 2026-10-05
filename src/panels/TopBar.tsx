import { useMemo, useState } from 'react';
import { controllerRef } from '@/editor/CanvasController';
import { activePage, useEditor } from '@/editor/store';
import { TextToolbar } from './TextToolbar';
import { ShapeToolbar } from './ShapeToolbar';
import { DocumentToolbar } from './DocumentToolbar';
import { ImageToolbar } from './ImageToolbar';
import { PositionToolbar } from './PositionToolbar';
import { downloadAtelierFile } from '@/platform/fileIO';
import { ExportModal } from '@/components/ExportModal';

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

  const selected = useMemo(() => {
    if (!page) return [];
    const ids = new Set(selection);
    return page.elements.filter((e) => ids.has(e.id));
  }, [page, selection]);

  const [showExportModal, setShowExportModal] = useState(false);

  if (!doc) return null;

  const firstSel = selected[0];

  return (
    <>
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
          {selected.length > 0 && <PositionToolbar />}
          {selected.length === 1 && firstSel && (
            <>
              {(firstSel.type === 'shape' || firstSel.type === 'svg') && <ShapeToolbar element={firstSel} />}
              {firstSel.type === 'image' && <ImageToolbar element={firstSel} />}
              {firstSel.type === 'document' && <DocumentToolbar element={firstSel} />}
              {firstSel.type === 'text' && <TextToolbar element={firstSel} />}
            </>
          )}
        </div>

        {/* Right controls: Undo/Redo & Zoom & Export */}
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
          <div className="h-4 w-px bg-ink-800" />
          <button
            onClick={() => doc && downloadAtelierFile(doc)}
            className="rounded border border-ink-700 bg-ink-800 px-2.5 py-1 text-ink-300 font-medium hover:border-brand-500 hover:text-white transition"
            title="Download .atelier project file"
          >
            💾 Save .atelier
          </button>
          <button
            onClick={() => setShowExportModal(true)}
            className="rounded bg-brand-600 px-3 py-1 font-semibold text-white shadow hover:bg-brand-500 transition"
          >
            Export ⤓
          </button>
        </div>
      </div>

      <ExportModal isOpen={showExportModal} onClose={() => setShowExportModal(false)} />
    </>
  );
}
