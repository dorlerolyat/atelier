import { useEditor } from '@/editor/store';
import type { DocumentElement } from '@/model/doc';

interface DocumentToolbarProps {
  element: DocumentElement;
}

export function DocumentToolbar({ element }: DocumentToolbarProps) {
  const updateSelected = useEditor((s) => s.updateSelected);

  const totalPages = element.pages.length;
  const currentIdx = element.currentPageIndex;

  const handlePrevPage = () => {
    if (currentIdx > 0) {
      updateSelected({ currentPageIndex: currentIdx - 1 });
    }
  };

  const handleNextPage = () => {
    if (currentIdx < totalPages - 1) {
      updateSelected({ currentPageIndex: currentIdx + 1 });
    }
  };

  return (
    <div className="flex items-center gap-2 text-xs select-none">
      {/* File Name Pill */}
      <div className="flex items-center gap-1.5 rounded-md bg-ink-800 px-2.5 py-1 text-ink-200 font-semibold truncate max-w-[200px]">
        <span>📄</span>
        <span className="truncate">{element.fileName}</span>
      </div>

      <div className="h-4 w-px bg-ink-800" />

      {/* Internal Page Turning Controls */}
      <div className="flex items-center gap-1 rounded-md border border-ink-800 bg-ink-950 p-0.5">
        <button
          type="button"
          disabled={currentIdx <= 0}
          onClick={handlePrevPage}
          className="rounded px-2 py-0.5 font-bold text-white transition hover:bg-ink-800 disabled:opacity-30"
          title="Previous Page in Document"
        >
          ←
        </button>

        <span className="px-2 text-[11px] font-bold text-brand-300">
          Doc Page {currentIdx + 1} of {totalPages}
        </span>

        <button
          type="button"
          disabled={currentIdx >= totalPages - 1}
          onClick={handleNextPage}
          className="rounded px-2 py-0.5 font-bold text-white transition hover:bg-ink-800 disabled:opacity-30"
          title="Next Page in Document"
        >
          →
        </button>
      </div>
    </div>
  );
}
