import { useState } from 'react';
import { Eraser, ImageOff, LoaderCircle, WandSparkles } from 'lucide-react';
import { toolButton } from '@/components/Popover';
import { RefineCutout } from '@/components/RefineCutout';
import { cancelCutouts, removeBackground, useCutouts } from '@/editor/cutout';
import { useEditor } from '@/editor/store';
import type { ImageElement } from '@/model/doc';

/** Remove a picture's background, then touch it up or go back to the original. */
export function CutoutControls({ element }: { element: ImageElement }) {
  const progress = useCutouts((s) => s[element.id]);
  const updateSelected = useEditor((s) => s.updateSelected);
  const [refining, setRefining] = useState(false);

  if (progress) {
    const text =
      progress.phase === 'download'
        ? `Getting the background remover, only needed once: ${Math.round(progress.fraction * 100)}%`
        : progress.phase === 'prepare'
          ? 'Getting ready…'
          : 'Removing background…';
    return (
      <div className="flex items-center gap-2 text-ink-200" role="status">
        <LoaderCircle size={15} className="animate-spin text-brand-300" />
        <span className="tabular-nums">{text}</span>
        <button type="button" className={toolButton} onClick={cancelCutouts}>
          Cancel
        </button>
      </div>
    );
  }

  if (!element.cutoutSrc) {
    return (
      <button
        type="button"
        disabled={element.locked}
        onClick={() => void removeBackground(element)}
        title="Runs on this device. Your photo is never uploaded."
        className="flex h-7 items-center gap-1.5 rounded-md bg-brand-600 px-2.5 font-semibold text-white transition hover:bg-brand-500 disabled:opacity-40"
      >
        <WandSparkles size={15} /> Remove background
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        className={toolButton}
        title="Erase or restore parts by hand"
        onClick={() => setRefining(true)}
      >
        <Eraser size={15} /> Refine cutout
      </button>
      <button
        type="button"
        className={toolButton}
        title="Bring the background back"
        onClick={() => updateSelected({ cutoutSrc: null })}
      >
        <ImageOff size={15} /> Undo cutout
      </button>
      {refining && <RefineCutout element={element} onClose={() => setRefining(false)} />}
    </>
  );
}
