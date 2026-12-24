import { ArrowLeft, ArrowRight, Copy, Plus, Trash2, X } from 'lucide-react';
import { useEditor } from '@/editor/store';
import { PageThumb } from './PageThumb';
import { iconButton, primaryButton, quietButton } from './styles';

/** Every page at once, for finding and reordering them. */
export function ThumbnailGridView({ onClose }: { onClose: () => void }) {
  const doc = useEditor((s) => s.doc);
  const activePageId = useEditor((s) => s.activePageId);
  const { setActivePage, addPage, duplicatePage, deletePage, movePage } = useEditor.getState();
  if (!doc) return null;
  const { pages } = doc;

  return (
    <div className="flex-1 select-none overflow-y-auto p-6 text-xs">
      <div className="mb-6 flex items-center gap-3">
        <h2 className="flex-1 text-base font-semibold text-white">
          {pages.length === 1 ? '1 page' : `${pages.length} pages`}
        </h2>
        <button type="button" onClick={() => addPage()} className={primaryButton}>
          <Plus size={15} /> Add a page
        </button>
        <button type="button" onClick={onClose} className={quietButton}>
          <X size={15} /> Back to editing
        </button>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-5">
        {pages.map((p, i) => (
          <div key={p.id} className="group">
            <button
              type="button"
              aria-label={`Open page ${i + 1}`}
              aria-current={p.id === activePageId ? 'page' : undefined}
              onClick={() => {
                setActivePage(p.id);
                onClose();
              }}
              className="flex aspect-square w-full items-center justify-center rounded-xl bg-ink-900 p-3 ring-1 ring-ink-800 transition hover:ring-ink-600 aria-[current]:ring-2 aria-[current]:ring-brand-500"
            >
              <PageThumb doc={doc} page={p} className="max-h-full min-h-0 max-w-full shadow-lg" />
            </button>
            <div className="mt-1.5 flex items-center text-ink-300">
              <span className="flex-1 truncate">
                {i + 1}
                {p.name && ` · ${p.name}`}
              </span>
              <button
                type="button"
                disabled={i === 0}
                onClick={() => movePage(p.id, 'up')}
                className={iconButton}
                title="Move page left"
              >
                <ArrowLeft size={14} />
              </button>
              <button
                type="button"
                disabled={i === pages.length - 1}
                onClick={() => movePage(p.id, 'down')}
                className={iconButton}
                title="Move page right"
              >
                <ArrowRight size={14} />
              </button>
              <button type="button" onClick={() => duplicatePage(p.id)} className={iconButton} title="Duplicate page">
                <Copy size={14} />
              </button>
              <button
                type="button"
                disabled={pages.length === 1}
                onClick={() => deletePage(p.id)}
                className={iconButton}
                title="Delete page"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
