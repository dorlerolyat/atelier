import { useState } from 'react';
import { controllerRef } from '@/editor/CanvasController';
import { activePage, useEditor } from '@/editor/store';
import { runExport, type ExportFormat, type ExportOptions } from '@/platform/export';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ExportModal({ isOpen, onClose }: ExportModalProps) {
  const doc = useEditor((s) => s.doc);
  const page = useEditor(activePage);

  const [format, setFormat] = useState<ExportFormat>('png');
  const [scale, setScale] = useState<number>(2);
  const [transparent, setTransparent] = useState<boolean>(false);
  const [jpgQuality, setJpgQuality] = useState<number>(0.92);
  const [includeBleed, setIncludeBleed] = useState<boolean>(false);
  const [pageScope, setPageScope] = useState<'current' | 'all'>('current');
  const [exporting, setExporting] = useState<boolean>(false);

  if (!isOpen || !doc || !page) return null;

  const handleExport = async () => {
    if (!controllerRef.current) return;
    setExporting(true);
    try {
      const options: ExportOptions = {
        format,
        scale,
        transparent,
        jpgQuality,
        includeBleed,
        pageScope,
        currentPageId: page.id,
      };
      await runExport(doc, controllerRef.current, options);
      onClose();
    } catch (err) {
      alert(`Export failed: ${(err as Error).message}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-ink-700 bg-ink-900 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-ink-800 pb-3">
          <h2 className="text-lg font-bold text-white">Export Design</h2>
          <button type="button" onClick={onClose} className="text-ink-400 hover:text-white text-base">
            ✕
          </button>
        </div>

        {/* Format Selection Tabs */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-ink-500 block mb-2">File Format</label>
          <div className="grid grid-cols-4 gap-1.5 rounded-lg border border-ink-800 bg-ink-950 p-1 text-xs">
            {(['png', 'jpg', 'svg', 'pdf'] as ExportFormat[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                className={`rounded-md py-1.5 font-bold uppercase transition ${
                  format === f ? 'bg-brand-600 text-white' : 'text-ink-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Resolution / Scale */}
        {(format === 'png' || format === 'jpg' || format === 'pdf') && (
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-500 block mb-2">
              Quality / Resolution
            </label>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {[
                { label: '1x (Standard)', val: 1 },
                { label: '2x (HD)', val: 2 },
                { label: '3x (300 DPI)', val: 3 },
              ].map((s) => (
                <button
                  key={s.val}
                  type="button"
                  onClick={() => setScale(s.val)}
                  className={`rounded-lg border px-2 py-2 text-center font-medium transition ${
                    scale === s.val
                      ? 'border-brand-500 bg-brand-600/20 text-brand-300'
                      : 'border-ink-800 bg-ink-950 text-ink-400 hover:border-ink-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Format Specific Options */}
        {format === 'png' && (
          <label className="flex items-center gap-2 text-xs text-ink-300 cursor-pointer">
            <input
              type="checkbox"
              checked={transparent}
              onChange={(e) => setTransparent(e.target.checked)}
              className="rounded border-ink-700 bg-ink-950 accent-brand-500"
            />
            <span>Transparent Background</span>
          </label>
        )}

        {format === 'jpg' && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-ink-400">
              <span>JPG Quality</span>
              <span>{Math.round(jpgQuality * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="1.0"
              step="0.05"
              value={jpgQuality}
              onChange={(e) => setJpgQuality(parseFloat(e.target.value))}
              className="w-full accent-brand-500 cursor-pointer"
            />
          </div>
        )}

        {format === 'pdf' && (
          <label className="flex items-center gap-2 text-xs text-ink-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeBleed}
              onChange={(e) => setIncludeBleed(e.target.checked)}
              className="rounded border-ink-700 bg-ink-950 accent-brand-500"
            />
            <span>Add bleed and crop marks (for print shops)</span>
          </label>
        )}

        {/* Page Scope Selection */}
        {doc.pages.length > 1 && (
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-500 block mb-2">
              Pages to Export
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setPageScope('current')}
                className={`rounded-lg border p-2 text-center font-medium transition ${
                  pageScope === 'current'
                    ? 'border-brand-500 bg-brand-600/20 text-brand-300'
                    : 'border-ink-800 bg-ink-950 text-ink-400 hover:border-ink-700'
                }`}
              >
                Current Page Only
              </button>
              <button
                type="button"
                onClick={() => setPageScope('all')}
                className={`rounded-lg border p-2 text-center font-medium transition ${
                  pageScope === 'all'
                    ? 'border-brand-500 bg-brand-600/20 text-brand-300'
                    : 'border-ink-800 bg-ink-950 text-ink-400 hover:border-ink-700'
                }`}
              >
                All Pages ({doc.pages.length})
              </button>
            </div>
          </div>
        )}

        {/* Action Buttons */}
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
            disabled={exporting}
            onClick={() => void handleExport()}
            className="flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-brand-500 disabled:opacity-50"
          >
            {exporting ? 'Generating...' : `Download ${format.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
}
