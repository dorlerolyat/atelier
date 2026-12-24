import { useMemo, useState, useRef, useEffect } from 'react';
import { controllerRef } from '@/editor/CanvasController';
import { activePage, useEditor } from '@/editor/store';
import { TextToolbar } from './TextToolbar';
import { ShapeToolbar } from './ShapeToolbar';
import { DocumentToolbar } from './DocumentToolbar';
import { ImageToolbar } from './ImageToolbar';
import { PositionToolbar } from './PositionToolbar';
import { downloadAtelierFile } from '@/platform/fileIO';
import { ExportModal } from '@/components/ExportModal';
import { ResizeModal } from '@/components/ResizeModal';
import { KeyboardShortcutsModal } from '@/components/KeyboardShortcutsModal';
import { exportPage, runExport, type ExportFormat } from '@/platform/export';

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
  const [showResizeModal, setShowResizeModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    }
    function handleToggleShortcuts() {
      setShowShortcutsModal((prev) => !prev);
    }
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('toggle-shortcuts-modal', handleToggleShortcuts);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('toggle-shortcuts-modal', handleToggleShortcuts);
    };
  }, []);

  if (!doc || !page) return null;

  const firstSel = selected[0];
  const currentW = page.width ?? doc.width;
  const currentH = page.height ?? doc.height;

  const handleQuickExportPage = (fmt: ExportFormat) => {
    if (controllerRef.current) {
      void exportPage(doc, controllerRef.current, page.id, fmt);
    }
    setShowExportMenu(false);
  };

  const handleQuickExportProjectPDF = () => {
    if (controllerRef.current) {
      void runExport(doc, controllerRef.current, {
        format: 'pdf',
        scale: 2,
        transparent: false,
        jpgQuality: 0.92,
        includeBleed: false,
        pageScope: 'all',
        currentPageId: page.id,
      });
    }
    setShowExportMenu(false);
  };

  const handleQuickExportProjectZIP = () => {
    if (controllerRef.current) {
      void runExport(doc, controllerRef.current, {
        format: 'png',
        scale: 2,
        transparent: false,
        jpgQuality: 0.92,
        includeBleed: false,
        pageScope: 'all',
        currentPageId: page.id,
      });
    }
    setShowExportMenu(false);
  };

  return (
    <>
      <div className="flex h-12 items-center justify-between border-b border-ink-800 bg-ink-900 px-4 text-xs">
        {/* Left controls: Home & Doc Title & Resize */}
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
          <div className="h-4 w-px bg-ink-800" />
          <button
            type="button"
            onClick={() => setShowResizeModal(true)}
            className="flex items-center gap-1 rounded border border-ink-700 bg-ink-800 px-2.5 py-1 text-ink-300 hover:border-brand-500 hover:text-white transition font-medium"
            title="Resize Page & Canvas Dimensions"
          >
            <span>📐</span>
            <span>
              Resize ({currentW}×{currentH}px)
            </span>
          </button>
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
            onClick={() => setShowShortcutsModal(true)}
            className="rounded border border-ink-700 bg-ink-800 px-2.5 py-1 text-ink-300 font-medium hover:border-brand-500 hover:text-white transition"
            title="View Keyboard Shortcuts (Shift + ?)"
          >
            ⌨️ Shortcuts
          </button>
          <div className="h-4 w-px bg-ink-800" />
          <button
            onClick={() => doc && downloadAtelierFile(doc)}
            className="rounded border border-ink-700 bg-ink-800 px-2.5 py-1 text-ink-300 font-medium hover:border-brand-500 hover:text-white transition"
            title="Download .atelier project file"
          >
            💾 Save .atelier
          </button>

          {/* Export Split Dropdown */}
          <div className="relative flex items-center" ref={exportMenuRef}>
            <button
              onClick={() => setShowExportModal(true)}
              className="rounded-l bg-brand-600 px-3 py-1 font-semibold text-white shadow hover:bg-brand-500 transition"
            >
              Export ⤓
            </button>
            <button
              onClick={() => setShowExportMenu((prev) => !prev)}
              className="rounded-r border-l border-brand-500 bg-brand-600 px-1.5 py-1 font-semibold text-white shadow hover:bg-brand-500 transition"
              title="Quick Export Options"
            >
              <span className="text-[10px]">▾</span>
            </button>

            {/* Quick Export Popover Menu */}
            {showExportMenu && (
              <div className="absolute right-0 top-full mt-2 z-50 w-60 rounded-2xl border border-ink-700 bg-ink-900 p-2 shadow-2xl space-y-1 text-ink-200">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-500">
                  Export Current Page
                </div>
                <div className="grid grid-cols-4 gap-1 px-1">
                  <button
                    type="button"
                    onClick={() => handleQuickExportPage('png')}
                    className="rounded-lg border border-ink-800 bg-ink-950 py-1 text-center font-bold text-ink-300 hover:border-brand-500 hover:bg-ink-800 hover:text-white transition"
                  >
                    PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickExportPage('jpg')}
                    className="rounded-lg border border-ink-800 bg-ink-950 py-1 text-center font-bold text-ink-300 hover:border-brand-500 hover:bg-ink-800 hover:text-white transition"
                  >
                    JPG
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickExportPage('svg')}
                    className="rounded-lg border border-ink-800 bg-ink-950 py-1 text-center font-bold text-ink-300 hover:border-brand-500 hover:bg-ink-800 hover:text-white transition"
                  >
                    SVG
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickExportPage('pdf')}
                    className="rounded-lg border border-ink-800 bg-ink-950 py-1 text-center font-bold text-ink-300 hover:border-brand-500 hover:bg-ink-800 hover:text-white transition"
                  >
                    PDF
                  </button>
                </div>

                <div className="my-1 border-t border-ink-800" />

                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-500">
                  Export Entire Project
                </div>
                <button
                  type="button"
                  onClick={handleQuickExportProjectPDF}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
                >
                  <span>📄</span>
                  <span>Full Project PDF ({doc.pages.length} pages)</span>
                </button>
                <button
                  type="button"
                  onClick={handleQuickExportProjectZIP}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
                >
                  <span>📦</span>
                  <span>All Pages PNG Archive (.zip)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadAtelierFile(doc);
                    setShowExportMenu(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
                >
                  <span>💾</span>
                  <span>Project Source (.atelier)</span>
                </button>

                <div className="my-1 border-t border-ink-800" />

                <button
                  type="button"
                  onClick={() => {
                    setShowExportMenu(false);
                    setShowExportModal(true);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-brand-400 hover:bg-brand-600/20 hover:text-brand-300 font-semibold"
                >
                  <span>⚙️ Advanced Settings...</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <ExportModal isOpen={showExportModal} onClose={() => setShowExportModal(false)} />
      <ResizeModal isOpen={showResizeModal} onClose={() => setShowResizeModal(false)} />
      <KeyboardShortcutsModal isOpen={showShortcutsModal} onClose={() => setShowShortcutsModal(false)} />
    </>
  );
}
