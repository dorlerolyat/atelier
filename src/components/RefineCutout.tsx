import { useEffect, useRef, useState } from 'react';
import { Eraser, Paintbrush, Undo2 } from 'lucide-react';
import { saveRefinedCutout } from '@/editor/cutout';
import type { ImageElement } from '@/model/doc';
import { loadImage } from '@/platform/cutout';
import { notifyError } from '@/platform/notify';
import { Dialog } from './Dialog';
import { toolButton } from './Popover';

const MAX_SIDE = 2048;
const UNDO_STEPS = 15;

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')!];
}

/** Fix a cutout by hand: brush parts away, or bring them back from the original photo. */
export function RefineCutout({ element, onClose }: { element: ImageElement; onClose: () => void }) {
  const viewRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  /** The photo, its mask (in the transparency channel), and earlier masks for undo. */
  const work = useRef<{ photo: HTMLCanvasElement; mask: HTMLCanvasElement; undo: HTMLCanvasElement[] } | null>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const [mode, setMode] = useState<'erase' | 'restore'>('erase');
  const [size, setSize] = useState(40);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [undoCount, setUndoCount] = useState(0);

  const draw = () => {
    const view = viewRef.current;
    if (!view || !work.current) return;
    const { photo, mask } = work.current;
    const ctx = view.getContext('2d')!;
    ctx.clearRect(0, 0, view.width, view.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(photo, 0, 0);
    // Show the removed parts faintly, so there is something to aim at when restoring.
    ctx.globalCompositeOperation = 'destination-over';
    ctx.globalAlpha = 0.22;
    ctx.drawImage(photo, 0, 0);
    ctx.globalAlpha = 1;
  };

  useEffect(() => {
    let live = true;
    void Promise.all([loadImage(element.src), loadImage(element.cutoutSrc!)])
      .then(([photoImg, cutoutImg]) => {
        const view = viewRef.current;
        if (!live || !view) return;
        const scale = Math.min(1, MAX_SIDE / Math.max(photoImg.naturalWidth, photoImg.naturalHeight));
        const w = (view.width = Math.max(1, Math.round(photoImg.naturalWidth * scale)));
        const h = (view.height = Math.max(1, Math.round(photoImg.naturalHeight * scale)));
        const [photo, photoCtx] = makeCanvas(w, h);
        photoCtx.drawImage(photoImg, 0, 0, w, h);
        const [mask, maskCtx] = makeCanvas(w, h);
        maskCtx.drawImage(cutoutImg, 0, 0, w, h);
        work.current = { photo, mask, undo: [] };
        draw();
        setReady(true);
      })
      .catch(notifyError);
    return () => void (live = false);
  }, [element.src, element.cutoutSrc]);

  /** Position on the mask, and how many mask pixels one screen pixel covers. */
  const locate = (e: React.PointerEvent) => {
    const box = viewRef.current!.getBoundingClientRect();
    const scale = viewRef.current!.width / box.width;
    return { x: (e.clientX - box.left) * scale, y: (e.clientY - box.top) * scale, scale };
  };

  const paint = (e: React.PointerEvent) => {
    const { x, y, scale } = locate(e);
    const ctx = work.current!.mask.getContext('2d')!;
    const from = lastPoint.current ?? { x, y };
    const width = size * scale;
    ctx.save();
    ctx.globalCompositeOperation = mode === 'erase' ? 'destination-out' : 'source-over';
    ctx.lineCap = 'round';
    ctx.lineWidth = width * 0.8;
    ctx.strokeStyle = '#000';
    // A slightly soft edge blends into the automatic cutout.
    ctx.filter = `blur(${width * 0.06}px)`;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(x + 0.01, y);
    ctx.stroke();
    ctx.restore();
    lastPoint.current = { x, y };
    draw();
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!work.current || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { mask, undo } = work.current;
    const [copy, ctx] = makeCanvas(mask.width, mask.height);
    ctx.drawImage(mask, 0, 0);
    undo.push(copy);
    if (undo.length > UNDO_STEPS) undo.shift();
    setUndoCount(undo.length);
    lastPoint.current = null;
    paint(e);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const box = viewRef.current!.getBoundingClientRect();
    if (cursorRef.current) {
      cursorRef.current.style.transform = `translate(${e.clientX - box.left - size / 2}px, ${e.clientY - box.top - size / 2}px)`;
    }
    if (lastPoint.current) paint(e);
  };

  const undo = () => {
    const previous = work.current?.undo.pop();
    if (!previous) return;
    work.current!.mask = previous;
    setUndoCount(work.current!.undo.length);
    draw();
  };

  const save = async () => {
    setSaving(true);
    try {
      await saveRefinedCutout(element, work.current!.mask);
      onClose();
    } catch (err) {
      notifyError(err);
      setSaving(false);
    }
  };

  return (
    <Dialog title="Refine cutout" onClose={onClose} className="w-fit max-w-[94vw]">
      <div
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            undo();
          }
        }}
        className="space-y-4 text-xs"
      >
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={toolButton} aria-pressed={mode === 'erase'} onClick={() => setMode('erase')}>
            <Eraser size={15} /> Erase
          </button>
          <button
            type="button"
            className={toolButton}
            aria-pressed={mode === 'restore'}
            onClick={() => setMode('restore')}
          >
            <Paintbrush size={15} /> Restore
          </button>
          <label className="flex items-center gap-2 text-ink-300">
            Brush size
            <input
              type="range"
              min={6}
              max={160}
              value={size}
              onChange={(e) => setSize(parseInt(e.target.value))}
              className="w-36 cursor-pointer accent-brand-500"
            />
          </label>
          <button type="button" className={toolButton} disabled={!undoCount} onClick={undo}>
            <Undo2 size={15} /> Undo
          </button>
        </div>

        <div
          className="group relative mx-auto w-fit cursor-none touch-none overflow-hidden rounded-lg"
          style={{ background: 'repeating-conic-gradient(#fff 0 25%, #dfe3ea 0 50%) 0 0 / 20px 20px' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => (lastPoint.current = null)}
          onPointerCancel={() => (lastPoint.current = null)}
        >
          <canvas ref={viewRef} data-testid="refine-canvas" className="block max-h-[66vh] max-w-[86vw]" />
          <div
            ref={cursorRef}
            className={`pointer-events-none absolute left-0 top-0 rounded-full border-2 opacity-0 shadow-[0_0_0_1px_#0008] group-hover:opacity-100 ${
              mode === 'erase' ? 'border-red-400' : 'border-emerald-400'
            }`}
            style={{ width: size, height: size }}
          />
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" className={toolButton} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            disabled={!ready || saving || !undoCount}
            onClick={() => void save()}
            className="rounded-lg bg-brand-600 px-4 py-1.5 font-semibold text-white transition hover:bg-brand-500 disabled:opacity-40"
          >
            {saving ? 'Saving…' : 'Save cutout'}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
