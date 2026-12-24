import { useState } from 'react';
import { controllerRef } from '@/editor/CanvasController';
import { activePage, useEditor } from '@/editor/store';
import { pageSize, type Page } from '@/model/doc';
import { runExport, type ExportFormat } from '@/platform/export';
import { notifyError } from '@/platform/notify';
import { Dialog } from './Dialog';
import { Slider } from './Popover';
import { choiceTile, panelHeading, primaryButton, quietButton } from './styles';

const FORMATS: Record<ExportFormat, string> = {
  png: 'Sharp picture. Can be see-through.',
  jpg: 'Small picture, good for photos.',
  svg: 'Scales to any size, for other design apps.',
  pdf: 'For printing and sharing. Text stays text.',
};

const check = 'flex cursor-pointer items-center gap-2 text-ink-200';

/** A page with nothing on it but a cut-out photo: people want that without a background. */
const isBareCutout = ({ elements: [el, ...rest], background }: Page) =>
  !rest.length && el?.type === 'image' && !!el.cutoutSrc && background === '#ffffff';

export function ExportModal({ onClose }: { onClose: () => void }) {
  const doc = useEditor((s) => s.doc)!;
  const page = useEditor(activePage)!;
  const [format, setFormat] = useState<ExportFormat>('png');
  const [scale, setScale] = useState(2);
  const [transparent, setTransparent] = useState(() => isBareCutout(page));
  const [jpgQuality, setJpgQuality] = useState(0.92);
  const [includeBleed, setIncludeBleed] = useState(false);
  const [pageScope, setPageScope] = useState<'current' | 'all'>('current');
  const [exporting, setExporting] = useState(false);
  const { width, height } = pageSize(doc, page);

  const start = async () => {
    if (!controllerRef.current) return;
    setExporting(true);
    try {
      await runExport(doc, controllerRef.current, {
        format,
        // In a PDF this only affects pictures: 3× is about 300 dots per inch.
        scale: format === 'pdf' ? 3 : scale,
        transparent,
        jpgQuality,
        includeBleed,
        pageScope,
        currentPageId: page.id,
      });
      onClose();
    } catch (err) {
      notifyError(err);
      setExporting(false);
    }
  };

  return (
    <Dialog title="Export" onClose={onClose}>
      <div className="space-y-5 text-xs">
        <div>
          <div className="grid grid-cols-4 gap-2">
            {(Object.keys(FORMATS) as ExportFormat[]).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={format === f}
                onClick={() => setFormat(f)}
                className={`${choiceTile} py-2.5 text-sm font-semibold uppercase`}
              >
                {f}
              </button>
            ))}
          </div>
          <p className="mt-2 text-ink-300">{FORMATS[format]}</p>
        </div>

        {(format === 'png' || format === 'jpg') && (
          <div>
            <h3 className={panelHeading}>Size</h3>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={scale === s}
                  onClick={() => setScale(s)}
                  className={choiceTile}
                >
                  <span className="block font-semibold">{s}×</span>
                  <span className="text-[11px] tabular-nums text-ink-400">
                    {width * s} × {height * s}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {format === 'png' && (
          <label className={check}>
            <input
              type="checkbox"
              checked={transparent}
              onChange={(e) => setTransparent(e.target.checked)}
              className="accent-brand-500"
            />
            Transparent background
          </label>
        )}
        {format === 'jpg' && (
          <Slider
            label="JPG quality"
            value={jpgQuality}
            min={0.5}
            max={1}
            step={0.05}
            format={(v) => `${Math.round(v * 100)}%`}
            onChange={setJpgQuality}
          />
        )}
        {format === 'pdf' && (
          <label className={check}>
            <input
              type="checkbox"
              checked={includeBleed}
              onChange={(e) => setIncludeBleed(e.target.checked)}
              className="accent-brand-500"
            />
            Add bleed and crop marks (for print shops)
          </label>
        )}

        {doc.pages.length > 1 && (
          <div>
            <h3 className={panelHeading}>Pages</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={pageScope === 'current'}
                onClick={() => setPageScope('current')}
                className={choiceTile}
              >
                This page
              </button>
              <button
                type="button"
                aria-pressed={pageScope === 'all'}
                onClick={() => setPageScope('all')}
                className={choiceTile}
              >
                All {doc.pages.length} pages
              </button>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={quietButton}>
            Cancel
          </button>
          <button type="button" disabled={exporting} onClick={() => void start()} className={primaryButton}>
            {exporting ? 'Exporting…' : `Download ${format.toUpperCase()}`}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
