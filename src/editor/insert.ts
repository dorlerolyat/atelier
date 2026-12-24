import { coverCrop } from '@/model/crop';
import { insertArea, type ImageElement } from '@/model/doc';
import { createImage, createText } from '@/model/factory';
import { addAsset, assetRef, type Asset } from '@/platform/assets';
import { activePage, useEditor } from './store';

/** Marks a drag that started in the Uploads panel. Carries the picture's id. */
export const ASSET_DRAG_TYPE = 'application/x-atelier-asset';

export interface PagePoint {
  x: number;
  y: number;
}

/** Put a picture into an existing picture or frame, filling it without stretching. */
export function fillFrame(frame: ImageElement, asset: Pick<Asset, 'id' | 'width' | 'height'>): void {
  useEditor.getState().updateElements({
    [frame.id]: {
      src: assetRef(asset.id),
      cutoutSrc: null,
      crop: coverCrop(asset, { width: frame.w, height: frame.h }),
    },
  });
}

function emptySelectedFrame(): ImageElement | undefined {
  const state = useEditor.getState();
  const id = state.selection.length === 1 ? state.selection[0] : null;
  const el = id ? activePage(state)?.elements.find((e) => e.id === id) : undefined;
  return el?.type === 'image' && !el.src && !el.locked ? el : undefined;
}

/** Place a stored picture: into the selected empty frame if there is one, otherwise on the page. */
export function insertAsset(asset: Asset, at?: PagePoint): void {
  const state = useEditor.getState();
  const page = activePage(state);
  if (!state.doc || !page) return;
  const frame = at ? undefined : emptySelectedFrame();
  if (frame) {
    fillFrame(frame, asset);
    return;
  }
  const el = createImage(insertArea(state.doc, page), assetRef(asset.id), asset.width, asset.height, asset.name);
  if (at) Object.assign(el, { x: Math.round(at.x - el.w / 2), y: Math.round(at.y - el.h / 2) });
  state.addElements([el]);
}

export function imageFiles(data: DataTransfer | null): File[] {
  return Array.from(data?.files ?? []).filter((f) => f.type.startsWith('image/'));
}

/** Add picture files to the library and the page. `target` is a frame they were dropped on. */
export async function insertImageFiles(files: File[], at?: PagePoint, target?: ImageElement | null): Promise<void> {
  for (const [i, file] of files.entries()) {
    const asset = await addAsset(file, file.name || 'Pasted picture', true);
    if (i === 0 && target) fillFrame(target, asset);
    else insertAsset(asset, at && { x: at.x + i * 30, y: at.y + i * 30 });
  }
  notifyLibraryChanged();
}

const LIBRARY_EVENT = 'atelier-library-changed';
export const notifyLibraryChanged = () => window.dispatchEvent(new Event(LIBRARY_EVENT));
export function onLibraryChanged(fn: () => void): () => void {
  window.addEventListener(LIBRARY_EVENT, fn);
  return () => window.removeEventListener(LIBRARY_EVENT, fn);
}

export function insertPlainText(text: string): void {
  const state = useEditor.getState();
  const page = activePage(state);
  const clean = text.trim().slice(0, 20000);
  if (!state.doc || !page || !clean) return;
  state.addElements([{ ...createText(insertArea(state.doc, page), 'body'), text: clean, name: clean.slice(0, 40) }]);
}
