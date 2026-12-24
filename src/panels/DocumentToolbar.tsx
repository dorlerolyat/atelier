import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { iconButton } from '@/components/styles';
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
    <div className="flex select-none items-center gap-1">
      <FileText size={15} className="text-ink-400" />
      <span className="mr-3 max-w-48 truncate text-ink-200">{element.fileName}</span>
      <button
        type="button"
        disabled={currentIdx <= 0}
        onClick={handlePrevPage}
        className={iconButton}
        title="Previous page of the document"
      >
        <ChevronLeft size={16} />
      </button>
      <span className="tabular-nums text-ink-200">
        {currentIdx + 1} of {totalPages}
      </span>
      <button
        type="button"
        disabled={currentIdx >= totalPages - 1}
        onClick={handleNextPage}
        className={iconButton}
        title="Next page of the document"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
