import { activePage, useEditor } from '@/editor/store';

interface PageBarProps {
  viewMode?: 'canvas' | 'grid';
  onToggleViewMode?: (mode: 'canvas' | 'grid') => void;
}

export function PageBar({ viewMode = 'canvas', onToggleViewMode }: PageBarProps) {
  const doc = useEditor((s) => s.doc);
  const page = useEditor(activePage);
  const activePageId = useEditor((s) => s.activePageId);
  const setActivePage = useEditor((s) => s.setActivePage);
  const addPage = useEditor((s) => s.addPage);
  const duplicatePage = useEditor((s) => s.duplicatePage);
  const deletePage = useEditor((s) => s.deletePage);
  const movePage = useEditor((s) => s.movePage);
  const setPageBackground = useEditor((s) => s.setPageBackground);

  if (!doc || !page || !activePageId) return null;

  const pages = doc.pages;
  const currentIndex = pages.findIndex((p) => p.id === activePageId);

  return (
    <div className="flex h-10 items-center justify-between border-t border-ink-800 bg-ink-900 px-4 text-xs text-ink-300 select-none">
      {/* Left controls: Page switcher & View Mode Toggle */}
      <div className="flex items-center gap-2">
        <span className="font-medium text-white">
          Page {currentIndex + 1} of {pages.length}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={currentIndex <= 0}
            onClick={() => setActivePage(pages[currentIndex - 1]!.id)}
            className="rounded p-1 disabled:opacity-30 hover:bg-ink-800 hover:text-white"
            title="Previous Page"
          >
            ←
          </button>
          <button
            type="button"
            disabled={currentIndex >= pages.length - 1}
            onClick={() => setActivePage(pages[currentIndex + 1]!.id)}
            className="rounded p-1 disabled:opacity-30 hover:bg-ink-800 hover:text-white"
            title="Next Page"
          >
            →
          </button>
        </div>

        <div className="h-4 w-px bg-ink-800 mx-1" />

        {/* View Mode Toggle Button */}
        {onToggleViewMode && (
          <button
            type="button"
            onClick={() => onToggleViewMode(viewMode === 'canvas' ? 'grid' : 'canvas')}
            className={`flex items-center gap-1.5 rounded px-2 py-1 font-semibold transition ${
              viewMode === 'grid'
                ? 'bg-brand-600 text-white'
                : 'border border-ink-700 bg-ink-800 text-ink-200 hover:border-ink-600 hover:text-white'
            }`}
            title="Toggle Page Thumbnail Grid View"
          >
            <span>{viewMode === 'grid' ? '📄 Single View' : '🎴 Grid View'}</span>
          </button>
        )}

        <div className="h-4 w-px bg-ink-800 mx-1" />

        {/* Page List Pills */}
        <div className="flex items-center gap-1 max-w-xs overflow-x-auto">
          {pages.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setActivePage(p.id);
                if (viewMode === 'grid' && onToggleViewMode) onToggleViewMode('canvas');
              }}
              className={`rounded px-2 py-0.5 font-medium text-[11px] transition ${
                p.id === activePageId
                  ? 'bg-brand-600 text-white'
                  : 'bg-ink-800 text-ink-400 hover:bg-ink-700 hover:text-white'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Right controls: Page Background & Actions */}
      <div className="flex items-center gap-3">
        {/* Background Color Picker */}
        <label className="flex items-center gap-1.5 cursor-pointer text-ink-400" title="Page Background Color">
          <span>Background:</span>
          <input
            type="color"
            value={page.background}
            onChange={(e) => setPageBackground(e.target.value)}
            className="size-5 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>

        <div className="h-4 w-px bg-ink-800" />

        {/* Re-order Page */}
        <button
          type="button"
          disabled={currentIndex <= 0}
          onClick={() => movePage(activePageId, 'up')}
          className="rounded px-1.5 py-0.5 disabled:opacity-30 hover:bg-ink-800 hover:text-white"
          title="Move Page Up"
        >
          ↑
        </button>
        <button
          type="button"
          disabled={currentIndex >= pages.length - 1}
          onClick={() => movePage(activePageId, 'down')}
          className="rounded px-1.5 py-0.5 disabled:opacity-30 hover:bg-ink-800 hover:text-white"
          title="Move Page Down"
        >
          ↓
        </button>

        <div className="h-4 w-px bg-ink-800" />

        {/* Duplicate & Delete */}
        <button
          type="button"
          onClick={() => duplicatePage(activePageId)}
          className="rounded px-2 py-1 hover:bg-ink-800 hover:text-white"
          title="Duplicate Page"
        >
          📋 Duplicate
        </button>
        <button
          type="button"
          disabled={pages.length <= 1}
          onClick={() => deletePage(activePageId)}
          className="rounded px-2 py-1 text-red-400 disabled:opacity-30 hover:bg-ink-800 hover:text-red-300"
          title="Delete Page"
        >
          🗑️ Delete
        </button>

        <div className="h-4 w-px bg-ink-800" />

        {/* Add Page */}
        <button
          type="button"
          onClick={() => addPage()}
          className="rounded bg-brand-600 px-2.5 py-1 font-medium text-white hover:bg-brand-500"
        >
          + Add Page
        </button>
      </div>
    </div>
  );
}
