import { useState } from 'react';
import { useEditor } from '@/editor/store';
import {
  parseDocxToPages,
  parseDocumentToContainer,
  parseMarkdownToPages,
  parsePdfToPages,
} from '@/platform/docImport';

interface ImportDocModalProps {
  file: File | null;
  onClose: () => void;
}

export function ImportDocModal({ file, onClose }: ImportDocModalProps) {
  const doc = useEditor((s) => s.doc);
  const addElements = useEditor((s) => s.addElements);
  const commit = useEditor((s) => s.commit);

  const [mode, setMode] = useState<'container' | 'pages'>('pages');
  const [startPage, setStartPage] = useState<number>(1);
  const [endPage, setEndPage] = useState<number>(50);
  const [importing, setImporting] = useState<boolean>(false);

  const setActivePage = useEditor((s) => s.setActivePage);

  if (!file || !doc) return null;

  const fileName = file.name;
  const isPdf = fileName.toLowerCase().endsWith('.pdf');

  const handleImport = async () => {
    setImporting(true);
    try {
      if (mode === 'container') {
        // Embed document preview as container
        const docEl = await parseDocumentToContainer(file, doc.width, doc.height);
        addElements([docEl]);
      } else {
        // Extract document as native editable Atelier pages
        let generatedPages = [];
        if (isPdf) {
          const buffer = await file.arrayBuffer();
          const res = await parsePdfToPages(buffer, startPage, endPage);
          generatedPages = res.pages;
        } else if (fileName.toLowerCase().endsWith('.docx')) {
          const buffer = await file.arrayBuffer();
          const allPages = await parseDocxToPages(buffer, doc.width, doc.height);
          generatedPages = allPages.slice(Math.max(0, startPage - 1), endPage);
        } else {
          const text = await file.text();
          const allPages = parseMarkdownToPages(text, doc.width, doc.height);
          generatedPages = allPages.slice(Math.max(0, startPage - 1), endPage);
        }

        if (generatedPages.length > 0) {
          const firstPageId = generatedPages[0]?.id;
          commit((d) => {
            if (d.pages.length === 1 && d.pages[0]?.elements.length === 0) {
              d.pages = generatedPages;
            } else {
              d.pages.push(...generatedPages);
            }
          });
          if (firstPageId) {
            setActivePage(firstPageId);
          }
        }
      }
      onClose();
    } catch (err) {
      alert(`Document import failed: ${(err as Error).message}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 select-none">
      <div className="w-full max-w-md rounded-2xl border border-ink-700 bg-ink-900 p-6 shadow-2xl space-y-5 text-ink-100">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-ink-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-white">Import Document</h2>
            <p className="text-xs text-ink-400 truncate max-w-[300px]">{fileName}</p>
          </div>
          <button type="button" onClick={onClose} className="text-ink-400 hover:text-white text-base">
            ✕
          </button>
        </div>

        {/* Import Mode Selection */}
        <div className="space-y-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-ink-500 block">
            How would you like to import this document?
          </label>

          {/* Extract Pages Option (Recommended for Markdown & Text) */}
          <div
            onClick={() => setMode('pages')}
            className={`flex items-start gap-3 rounded-xl border p-3.5 transition cursor-pointer ${
              mode === 'pages'
                ? 'border-brand-500 bg-brand-600/15 text-white'
                : 'border-ink-800 bg-ink-950 text-ink-400 hover:border-ink-700 hover:text-ink-200'
            }`}
          >
            <span className="text-2xl mt-0.5">📝</span>
            <div>
              <div className="text-xs font-bold text-white">Extract as Editable Text Pages (Recommended)</div>
              <p className="text-[11px] text-ink-400 mt-0.5 leading-relaxed">
                Parses all chapters, headings, and paragraphs into real, editable text elements across canvas pages.
                Every line is 100% editable!
              </p>
            </div>
          </div>

          {/* Container Option */}
          <div
            onClick={() => setMode('container')}
            className={`flex items-start gap-3 rounded-xl border p-3.5 transition cursor-pointer ${
              mode === 'container'
                ? 'border-brand-500 bg-brand-600/15 text-white'
                : 'border-ink-800 bg-ink-950 text-ink-400 hover:border-ink-700 hover:text-ink-200'
            }`}
          >
            <span className="text-2xl mt-0.5">📦</span>
            <div>
              <div className="text-xs font-bold text-white">Embed as Single Container Element</div>
              <p className="text-[11px] text-ink-400 mt-0.5 leading-relaxed">
                Embeds document preview as a single element box on your current canvas page.
              </p>
            </div>
          </div>
        </div>

        {/* Page Range Filter for Extracting Document Pages */}
        {mode === 'pages' && (
          <div className="rounded-xl border border-ink-800 bg-ink-950 p-3 space-y-2">
            <label className="text-[11px] font-semibold text-ink-400 block">Extract Page Range</label>
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-ink-400">From Page</span>
                <input
                  type="number"
                  min={1}
                  value={startPage}
                  onChange={(e) => setStartPage(parseInt(e.target.value) || 1)}
                  className="w-16 rounded border border-ink-800 bg-ink-900 px-2 py-1 text-center text-white"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-ink-400">To Page</span>
                <input
                  type="number"
                  min={startPage}
                  value={endPage}
                  onChange={(e) => setEndPage(parseInt(e.target.value) || 50)}
                  className="w-16 rounded border border-ink-800 bg-ink-900 px-2 py-1 text-center text-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-ink-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-medium text-ink-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="submit-import-doc"
            disabled={importing}
            onClick={() => void handleImport()}
            className="flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-brand-500 disabled:opacity-50"
          >
            {importing ? 'Importing...' : 'Import Document'}
          </button>
        </div>
      </div>
    </div>
  );
}
