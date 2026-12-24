import { useState } from 'react';
import { activePage, useEditor } from '@/editor/store';
import { pageSize, toPx } from '@/model/doc';
import { SIZE_PRESETS, formatSize } from '@/model/presets';
import { Dialog } from './Dialog';
import { choiceTile, panelHeading, primaryButton, quietButton, textField } from './styles';

const MAX = 10000;

export function ResizeModal({ onClose }: { onClose: () => void }) {
  const doc = useEditor((s) => s.doc)!;
  const page = useEditor(activePage)!;
  const resizePage = useEditor((s) => s.resizePage);
  const current = pageSize(doc, page);
  // Kept as text, so a field can be empty while someone types.
  const [width, setWidth] = useState(String(current.width));
  const [height, setHeight] = useState(String(current.height));
  const [all, setAll] = useState(true);

  const [w, h] = [Math.round(Number(width)), Math.round(Number(height))];
  const valid = w >= 1 && h >= 1 && w <= MAX && h <= MAX;

  return (
    <Dialog title="Resize the page" onClose={onClose} className="w-full max-w-lg">
      <form
        className="space-y-5 text-xs"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          resizePage(page.id, w, h, all);
          onClose();
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-ink-300">
            <span>Width in pixels</span>
            <input
              type="number"
              min={1}
              max={MAX}
              value={width}
              onChange={(e) => setWidth(e.target.value)}
              className={textField}
            />
          </label>
          <label className="space-y-1 text-ink-300">
            <span>Height in pixels</span>
            <input
              type="number"
              min={1}
              max={MAX}
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className={textField}
            />
          </label>
        </div>

        <div>
          <h3 className={panelHeading}>Common sizes</h3>
          <div className="grid grid-cols-3 gap-2">
            {SIZE_PRESETS.map((p) => {
              const [pw, ph] = [Math.round(toPx(p.width, p.unit)), Math.round(toPx(p.height, p.unit))];
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={w === pw && h === ph}
                  onClick={() => {
                    setWidth(String(pw));
                    setHeight(String(ph));
                  }}
                  className={`${choiceTile} text-left`}
                >
                  <span className="block truncate font-semibold">{p.name}</span>
                  <span className="text-[11px] text-ink-400">{formatSize(p)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {doc.pages.length > 1 && (
          <label className="flex cursor-pointer items-center gap-2 text-ink-200">
            <input
              type="checkbox"
              checked={all}
              onChange={(e) => setAll(e.target.checked)}
              className="accent-brand-500"
            />
            Resize all {doc.pages.length} pages
          </label>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={quietButton}>
            Cancel
          </button>
          <button type="submit" disabled={!valid} className={primaryButton}>
            Resize
          </button>
        </div>
      </form>
    </Dialog>
  );
}
