import { useEditor } from '@/editor/store';

interface ThumbnailGridViewProps {
  onClose: () => void;
}

export function ThumbnailGridView({ onClose }: ThumbnailGridViewProps) {
  const doc = useEditor((s) => s.doc);
  const activePageId = useEditor((s) => s.activePageId);
  const setActivePage = useEditor((s) => s.setActivePage);
  const addPage = useEditor((s) => s.addPage);
  const duplicatePage = useEditor((s) => s.duplicatePage);
  const deletePage = useEditor((s) => s.deletePage);
  const movePage = useEditor((s) => s.movePage);

  if (!doc) return null;

  const pages = doc.pages;

  const handleSelectPage = (pageId: string) => {
    setActivePage(pageId);
    onClose();
  };

  return (
    <div className="flex flex-1 flex-col bg-ink-950 p-6 overflow-y-auto select-none text-ink-100">
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-ink-800 pb-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span>🎴 Page Grid Overview</span>
            <span className="rounded-full bg-ink-800 px-2.5 py-0.5 text-xs text-ink-300">{pages.length} Pages</span>
          </h2>
          <p className="text-xs text-ink-400 mt-1">
            Click any page thumbnail to focus in single-page editor. Reorder, duplicate, or manage pages.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => addPage()}
            className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-brand-500 transition"
          >
            <span>+ Add New Page</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-ink-700 bg-ink-900 px-4 py-2 text-xs font-medium text-ink-300 hover:border-ink-600 hover:text-white transition"
          >
            Close Grid View ✕
          </button>
        </div>
      </div>

      {/* Responsive Thumbnail Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
        {pages.map((p, idx) => {
          const isActive = p.id === activePageId;
          const textCount = p.elements.filter((e) => e.type === 'text').length;
          const imageCount = p.elements.filter((e) => e.type === 'image').length;
          const shapeCount = p.elements.filter((e) => e.type === 'shape' || e.type === 'svg').length;
          const docCount = p.elements.filter((e) => e.type === 'document').length;

          return (
            <div
              key={p.id}
              className={`group relative flex flex-col rounded-xl border bg-ink-900 p-3 transition hover:shadow-xl ${
                isActive ? 'border-brand-500 ring-2 ring-brand-500/30' : 'border-ink-800 hover:border-ink-600'
              }`}
            >
              {/* Thumbnail Container */}
              <div
                onClick={() => handleSelectPage(p.id)}
                className="relative aspect-[3/4] w-full rounded-lg overflow-hidden border border-ink-800/80 cursor-pointer mb-3 flex flex-col items-center justify-center p-3 transition group-hover:scale-[1.02]"
                style={{ backgroundColor: p.background || '#FFFFFF' }}
              >
                {/* Visual Content Summary */}
                <div className="text-center pointer-events-none select-none">
                  {p.elements.length === 0 ? (
                    <span className="text-xs font-medium text-ink-400 italic">Empty Page</span>
                  ) : (
                    <div className="space-y-1 text-ink-900">
                      {docCount > 0 && <div className="text-xs font-bold text-brand-700">📄 {docCount} Document</div>}
                      {textCount > 0 && <div className="text-[11px] font-semibold">T {textCount} Text blocks</div>}
                      {imageCount > 0 && <div className="text-[11px] font-semibold">🖼️ {imageCount} Images</div>}
                      {shapeCount > 0 && <div className="text-[11px] font-semibold">✨ {shapeCount} Shapes</div>}
                    </div>
                  )}
                </div>

                {/* Page Number Badge */}
                <span className="absolute top-2 left-2 rounded-md bg-ink-950/80 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                  {idx + 1}
                </span>

                {isActive && (
                  <span className="absolute top-2 right-2 rounded-md bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                    Active
                  </span>
                )}
              </div>

              {/* Page Actions Footer */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-[11px] font-semibold text-ink-300">Page {idx + 1}</span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePage(p.id, 'up')}
                    className="rounded p-1 text-ink-400 hover:bg-ink-800 hover:text-white disabled:opacity-20"
                    title="Move Page Up/Left"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    disabled={idx === pages.length - 1}
                    onClick={() => movePage(p.id, 'down')}
                    className="rounded p-1 text-ink-400 hover:bg-ink-800 hover:text-white disabled:opacity-20"
                    title="Move Page Down/Right"
                  >
                    →
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicatePage(p.id)}
                    className="rounded p-1 text-ink-400 hover:bg-ink-800 hover:text-white"
                    title="Duplicate Page"
                  >
                    📋
                  </button>
                  {pages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deletePage(p.id)}
                      className="rounded p-1 text-ink-400 hover:bg-red-500/20 hover:text-red-400"
                      title="Delete Page"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
