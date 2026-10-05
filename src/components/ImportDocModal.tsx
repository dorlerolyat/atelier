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

  const [mode, setMode] = useState<'container' | 'pages'>('container');
  const [startPage, setStartPage] = useState<number>(1);
  const [endPage, setEndPage] = useState<number>(10);
  const [importing, setImporting] = useState<boolean>(false);

  if (!file || !doc) return null;

  const fileName = file.name;
  const isPdf = fileName.toLowerCase().endsWith('.pdf');

  const handleImport = async () => {
    setImporting(true);
    try {
      if (mode === 'container') {
        // Embed document as single multi-page DocumentElement container on current page
        const docEl = await parseDocumentToContainer(file, doc.width, doc.height);
        addElements([docEl]);
      } else {
        // Extract document pages as individual project pages
        if (isPdf) {
          const buffer = await file.arrayBuffer();
          const res = await parsePdfToPages(buffer, startPage, endPage);
          commit((d) => {
            d.pages.push(...res.pages);
          });
        } else if (fileName.toLowerCase().endsWith('.docx')) {
          const buffer = await file.arrayBuffer();
          const pages = await parseDocxToPages(buffer, doc.width, doc.height);
          commit((d) => {
            d.pages.push(...pages);
          });
        } else {
          const text = await file.text();
          const pages = parseMarkdownToPages(text, doc.width, doc.height);
          commit((d) => {
            d.pages.push(...pages);
          });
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
              <div className="text-xs font-bold text-white">Embed as Document Container (Recommended)</div>
              <p className="text-[11px] text-ink-400 mt-0.5 leading-relaxed">
                Keeps your project pages clean! Embeds the document as an interactive multi-page element on your current
                page with page-flipping controls.
              </p>
            </div>
          </div>

          {/* Extract Pages Option */}
          <div
            onClick={() => setMode('pages')}
            className={`flex items-start gap-3 rounded-xl border p-3.5 transition cursor-pointer ${
              mode === 'pages'
                ? 'border-brand-500 bg-brand-600/15 text-white'
                : 'border-ink-800 bg-ink-950 text-ink-400 hover:border-ink-700 hover:text-ink-200'
            }`}
          >
            <span className="text-2xl mt-0.5">📑</span>
            <div>
              <div className="text-xs font-bold text-white">Extract as Individual Project Pages</div>
              <p className="text-[11px] text-ink-400 mt-0.5 leading-relaxed">
                Appends document pages as separate canvas pages in your project.
              </p>
            </div>
          </div>
        </div>

        {/* Page Range Filter for PDF Extracting */}
        {mode === 'pages' && isPdf && (
          <div className="rounded-xl border border-ink-800 bg-ink-950 p-3 space-y-2">
            <label className="text-[11px] font-semibold text-ink-400 block">Extract Page Range</label>
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-ink-400">From</span>
                <input
                  type="number"
                  min={1}
                  value={startPage}
                  onChange={(e) => setStartPage(parseInt(e.target.value) || 1)}
                  className="w-16 rounded border border-ink-800 bg-ink-900 px-2 py-1 text-center text-white"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-ink-400">To</span>
                <input
                  type="number"
                  min={startPage}
                  value={endPage}
                  onChange={(e) => setEndPage(parseInt(e.target.value) || 10)}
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
