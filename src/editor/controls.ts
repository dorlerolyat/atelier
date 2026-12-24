import { FabricImage, controlsUtils, type Control, type TransformActionHandler } from 'fabric';
import { resizeCropSide } from '@/model/crop';
import { getPixelCrop, setPixelCrop } from './fabricAdapter';

/** Side handles crop pictures instead of squashing them. */
function cropSide(axis: 'x' | 'y'): TransformActionHandler {
  return controlsUtils.wrapWithFireEvent(
    'resizing',
    controlsUtils.wrapWithFixedAnchor((_event, transform, x, y) => {
      const target = transform.target;
      if (!(target instanceof FabricImage)) return false;
      const local = controlsUtils.getLocalPoint(transform, transform.originX, transform.originY, x, y);
      const draggingEnd = axis === 'x' ? transform.corner === 'mr' : transform.corner === 'mb';
      if (draggingEnd ? local[axis] <= 0 : local[axis] >= 0) return false;
      const flipped = axis === 'x' ? target.flipX : target.flipY;
      const next = resizeCropSide(
        getPixelCrop(target),
        target.getOriginalSize(),
        axis,
        Math.abs(local[axis]),
        draggingEnd === flipped,
      );
      setPixelCrop(target, next);
      return true;
    }),
  );
}

export function imageControls(): Record<string, Control> {
  const controls = controlsUtils.createObjectDefaultControls();
  controls.ml!.actionHandler = controls.mr!.actionHandler = cropSide('x');
  controls.mt!.actionHandler = controls.mb!.actionHandler = cropSide('y');
  for (const side of [controls.ml, controls.mr, controls.mt, controls.mb]) side!.getActionName = () => 'resizing';
  return controls;
}

/** A line only has a length and a direction. */
export function lineControls(): Record<string, Control> {
  const { ml, mr, mtr } = controlsUtils.createObjectDefaultControls();
  for (const end of [ml, mr]) end!.actionHandler = controlsUtils.changeWidth;
  return { ml: ml!, mr: mr!, mtr: mtr! };
}
