import { createDoc, createImage } from '@/model/factory';
import { addAsset, assetRef } from '@/platform/assets';
import { removeBackground } from './cutout';
import { useEditor } from './store';

/** Large photos get a page this long; exporting at 2× brings back the detail. */
const MAX_PAGE_SIDE = 2000;

/** Start a design the size of a photo, and take the photo's background away. */
export async function cutOutPhoto(file: File): Promise<void> {
  const asset = await addAsset(file, file.name || 'Photo', true);
  const scale = Math.min(1, MAX_PAGE_SIDE / Math.max(asset.width, asset.height));
  const doc = createDoc({ name: '', width: asset.width * scale, height: asset.height * scale, unit: 'px' });
  doc.title = asset.name.replace(/\.\w+$/, '');
  const photo = createImage(doc, assetRef(asset.id), asset.width, asset.height, asset.name);
  Object.assign(photo, { x: 0, y: 0, w: doc.width, h: doc.height });
  doc.pages[0]!.elements.push(photo);

  const { openDoc, setSelection } = useEditor.getState();
  openDoc(doc);
  setSelection([photo.id]);
  await removeBackground(photo);
}
