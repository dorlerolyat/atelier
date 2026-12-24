import { create } from 'zustand';
import type { ImageElement } from '@/model/doc';
import { addAsset, assetRef } from '@/platform/assets';
import { CutoutCancelled, cancelCutouts, cutAlongMask, cutOutSubject, type CutoutProgress } from '@/platform/cutout';
import { notifyError } from '@/platform/notify';
import { useEditor } from './store';

/** Progress of running background removals, by element id. */
export const useCutouts = create<Record<string, CutoutProgress>>()(() => ({}));

/** Finished cutouts by picture, so switching back and forth is instant. */
const finished = new Map<string, string>();

/** Set the cutout on whichever page the picture is on; the user may have moved to another one. */
function applyCutout(id: string, src: string, cutoutSrc: string): void {
  useEditor.getState().commit((doc) => {
    for (const page of doc.pages) {
      for (const el of page.elements) {
        if (el.id === id && el.type === 'image' && el.src === src) el.cutoutSrc = cutoutSrc;
      }
    }
  });
}

export async function removeBackground(el: ImageElement): Promise<void> {
  const { id, src } = el;
  if (useCutouts.getState()[id]) return;
  const known = finished.get(src);
  if (known) {
    applyCutout(id, src, known);
    return;
  }
  useCutouts.setState({ [id]: { phase: 'prepare', fraction: 0 } });
  try {
    const blob = await cutOutSubject(src, (progress) => useCutouts.setState({ [id]: progress }));
    const ref = assetRef((await addAsset(blob, 'Cutout', false)).id);
    finished.set(src, ref);
    applyCutout(id, src, ref);
  } catch (err) {
    if (!(err instanceof CutoutCancelled)) notifyError(err);
  } finally {
    useCutouts.setState((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)), true);
  }
}

export { cancelCutouts };

/** Save a cutout whose mask was corrected by hand. */
export async function saveRefinedCutout(el: ImageElement, mask: HTMLCanvasElement): Promise<void> {
  const blob = await cutAlongMask(el.src, mask);
  applyCutout(el.id, el.src, assetRef((await addAsset(blob, 'Cutout', false)).id));
}
