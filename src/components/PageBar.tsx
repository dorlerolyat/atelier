import { useState, useRef, useEffect } from 'react';
import { controllerRef } from '@/editor/CanvasController';
import { activePage, useEditor } from '@/editor/store';
import { exportPage, type ExportFormat } from '@/platform/export';
import { ResizeModal } from '@/components/ResizeModal';

interface PageBarProps {
  viewMode?: 'canvas' | 'grid';
  onToggleViewMode?: (mode: 'canvas' | 'grid') => void;
}

interface PagePresetOption {
  id: string;
  name: string;
  icon: string;
  width: number;
  height: number;
  description: string;
}

const PAGE_PRESETS: PagePresetOption[] = [
  {
    id: 'doc',
    name: 'Doc Page',
    icon: '📄',
    width: 810,
    height: 1080,
    description: 'Multi-page text or document workspace',
  },
  {
    id: 'poster',
    name: 'Poster / Book Cover',
    icon: '🖼️',
    width: 1080,
    height: 1620,
    description: 'Full-page graphic, book cover art, or poster',
  },
  {
    id: 'social',
    name: 'Instagram Post',
    icon: '📱',
    width: 1080,
    height: 1080,
    description: 'Square 1:1 graphics and artwork',
  },
  {
    id: 'story',
    name: 'Instagram Story',
    icon: '📱',
    width: 1080,
    height: 1920,
    description: 'Vertical 9:16 mobile graphic layout',
  },
  {
    id: 'presentation',
    name: 'Presentation Slide',
    icon: '🖥️',
    width: 1920,
    height: 1080,
    description: '16:9 widescreen presentation slide',
  },
  {
    id: 'flyer',
    name: 'Print Flyer (8.5×11")',
    icon: '🖨️',
    width: 816,
    height: 1056,
    description: 'Standard US Letter printable page',
  },
];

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

  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showResizeModal, setShowResizeModal] = useState(false);
  const [contextMenuPageId, setContextMenuPageId] = useState<string | null>(null);

  const addMenuRef = useRef<HTMLDivElement>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setShowAddMenu(false);
      }
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenuPageId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!doc || !page || !activePageId) return null;

  const pages = doc.pages;
  const currentIndex = pages.findIndex((p) => p.id === activePageId);

  const handleSelectPreset = (preset: PagePresetOption) => {
    addPage('#ffffff', preset.width, preset.height, preset.name);
    setShowAddMenu(false);
    if (viewMode === 'grid' && onToggleViewMode) onToggleViewMode('canvas');
  };

  const handleAddDefaultPage = () => {
    addPage('#ffffff', doc.width, doc.height);
    setShowAddMenu(false);
    if (viewMode === 'grid' && onToggleViewMode) onToggleViewMode('canvas');
  };

  return (
    <div className="relative flex h-10 items-center justify-between border-t border-ink-800 bg-ink-900 px-4 text-xs text-ink-300 select-none">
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
        <div className="flex items-center gap-1 max-w-sm overflow-x-auto">
          {pages.map((p, idx) => {
            const isCurrent = p.id === activePageId;
            return (
              <div key={p.id} className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    setActivePage(p.id);
                    if (viewMode === 'grid' && onToggleViewMode) onToggleViewMode('canvas');
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setContextMenuPageId(p.id);
                  }}
                  className={`flex items-center gap-1.5 rounded px-2 py-0.5 font-medium text-[11px] transition ${
                    isCurrent
                      ? 'bg-brand-600 text-white shadow'
                      : 'bg-ink-800 text-ink-400 hover:bg-ink-700 hover:text-white'
                  }`}
                >
                  <span>{idx + 1}</span>
                  {p.name && <span className="text-[10px] opacity-80 truncate max-w-[60px]">{p.name}</span>}
                </button>

                {/* Page Context Menu */}
                {contextMenuPageId === p.id && (
                  <div
                    ref={contextMenuRef}
                    className="absolute bottom-full left-0 mb-2 z-50 w-48 rounded-xl border border-ink-700 bg-ink-900 p-1.5 shadow-2xl space-y-0.5 text-ink-200"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        duplicatePage(p.id);
                        setContextMenuPageId(null);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-ink-800 hover:text-white"
                    >
                      <span>📋</span>
                      <span>Duplicate Page</span>
                    </button>
                    {pages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          deletePage(p.id);
                          setContextMenuPageId(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-500/20 hover:text-red-300"
                      >
                        <span>🗑️</span>
                        <span>Delete Page</span>
                      </button>
                    )}
                    <div className="my-1 border-t border-ink-800" />
                    <button
                      type="button"
                      disabled={idx <= 0}
                      onClick={() => {
                        movePage(p.id, 'up');
                        setContextMenuPageId(null);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-ink-800 hover:text-white disabled:opacity-30"
                    >
                      <span>←</span>
                      <span>Move Left</span>
                    </button>
                    <button
                      type="button"
                      disabled={idx >= pages.length - 1}
                      onClick={() => {
                        movePage(p.id, 'down');
                        setContextMenuPageId(null);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-ink-800 hover:text-white disabled:opacity-30"
                    >
                      <span>→</span>
                      <span>Move Right</span>
                    </button>
                    <div className="my-1 border-t border-ink-800" />
                    <div className="px-2 py-0.5 text-[10px] font-semibold text-ink-500">Export Page:</div>
                    <div className="grid grid-cols-2 gap-1 px-1 py-0.5 text-[11px]">
                      {(['png', 'jpg', 'svg', 'pdf'] as ExportFormat[]).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => {
                            setActivePage(p.id);
                            if (controllerRef.current) {
                              void exportPage(doc, controllerRef.current, p.id, fmt);
                            }
                            setContextMenuPageId(null);
                          }}
                          className="rounded-lg border border-ink-800 bg-ink-950 py-1 text-center font-bold uppercase text-ink-300 hover:border-brand-500 hover:bg-ink-800 hover:text-white transition"
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right controls: Background & Resize & Duplicate/Delete & Add Page */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setShowResizeModal(true)}
          className="rounded px-2 py-1 hover:bg-ink-800 hover:text-white text-ink-300 font-medium"
          title="Resize Current Page Dimensions"
        >
          📐 Resize Page
        </button>

        <div className="h-4 w-px bg-ink-800" />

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

        {/* Add Page Split Button with Canva-Style Size Preset Popover */}
        <div className="relative flex items-center" ref={addMenuRef}>
          <button
            type="button"
            onClick={handleAddDefaultPage}
            className="flex items-center rounded-l-lg bg-brand-600 px-2.5 py-1 font-semibold text-white shadow transition hover:bg-brand-500"
            title="Add Page"
          >
            + Add Page
          </button>
          <button
            type="button"
            onClick={() => setShowAddMenu((prev) => !prev)}
            className="flex items-center rounded-r-lg border-l border-brand-500 bg-brand-600 px-1.5 py-1 font-semibold text-white shadow transition hover:bg-brand-500"
            title="Choose Page Size Preset"
          >
            <span className="text-[10px]">▾</span>
          </button>

          {/* Add Page Preset Popover */}
          {showAddMenu && (
            <div className="absolute bottom-full right-0 mb-2 z-50 w-72 rounded-2xl border border-ink-700 bg-ink-900 p-3 shadow-2xl space-y-2 text-ink-100">
              <div className="flex items-center justify-between border-b border-ink-800 pb-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider">Select Page Size Preset</span>
                <button
                  type="button"
                  onClick={() => setShowAddMenu(false)}
                  className="text-ink-400 hover:text-white text-xs"
                >
                  ✕
                </button>
              </div>

              {/* Preset Options List */}
              <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={handleAddDefaultPage}
                  className="flex w-full items-start gap-2.5 rounded-xl border border-ink-800 bg-ink-950 p-2 text-left transition hover:border-brand-500 hover:bg-ink-800"
                >
                  <span className="text-xl">➕</span>
                  <div>
                    <div className="text-xs font-bold text-white">
                      Same Size ({doc.width}×{doc.height}px)
                    </div>
                    <div className="text-[10px] text-ink-400">Match current project canvas dimensions</div>
                  </div>
                </button>

                {PAGE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPreset(p)}
                    className="flex w-full items-start gap-2.5 rounded-xl border border-ink-800 bg-ink-950 p-2 text-left transition hover:border-brand-500 hover:bg-ink-800"
                  >
                    <span className="text-xl">{p.icon}</span>
                    <div>
                      <div className="text-xs font-bold text-white">{p.name}</div>
                      <div className="text-[10px] text-ink-400">
                        {p.width}×{p.height}px · {p.description}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <ResizeModal isOpen={showResizeModal} onClose={() => setShowResizeModal(false)} />
    </div>
  );
}
