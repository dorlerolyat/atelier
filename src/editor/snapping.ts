import { Line, type Canvas, type FabricObject } from 'fabric';
import type { Doc, Page } from '@/model/doc';

const SNAP_THRESHOLD = 6;
const GUIDE_COLOR = '#ec4899'; // Vibrant pink snapping guide line

export class SnapGuideController {
  private guideLines: Line[] = [];

  /**
   * Evaluates snap targets for an object being moved on the canvas.
   * Snaps the object position when within SNAP_THRESHOLD and draws guide lines.
   */
  handleObjectMoving(target: FabricObject, doc: Doc, page: Page, canvas: Canvas): void {
    this.clearGuides(canvas);
    if (target.type === 'activeSelection') return;

    const objX = target.left;
    const objY = target.top;
    const objW = target.width * target.scaleX;
    const objH = target.height * target.scaleY;

    // Object points to snap (Left, Center, Right & Top, Middle, Bottom)
    const objLeft = objX - objW / 2;
    const objCenterX = objX;
    const objRight = objX + objW / 2;

    const objTop = objY - objH / 2;
    const objCenterY = objY;
    const objBottom = objY + objH / 2;

    // Collect Vertical (X) & Horizontal (Y) targets from Page & other Elements
    const snapXTargets: number[] = [0, doc.width / 2, doc.width];
    const snapYTargets: number[] = [0, doc.height / 2, doc.height];

    for (const el of page.elements) {
      if (el.locked || el.hidden) continue;
      const elCenterX = el.x + el.w / 2;
      const elCenterY = el.y + el.h / 2;
      // Skip target itself
      if (Math.abs(elCenterX - objCenterX) < 1 && Math.abs(elCenterY - objCenterY) < 1) continue;

      snapXTargets.push(el.x, elCenterX, el.x + el.w);
      snapYTargets.push(el.y, elCenterY, el.y + el.h);
    }

    let snappedX: number | null = null;
    let snappedY: number | null = null;

    // Check X snaps (Vertical guide line)
    for (const targetX of snapXTargets) {
      if (Math.abs(objCenterX - targetX) < SNAP_THRESHOLD) {
        snappedX = targetX;
        this.drawVerticalGuide(targetX, doc.height, canvas);
        break;
      } else if (Math.abs(objLeft - targetX) < SNAP_THRESHOLD) {
        snappedX = targetX + objW / 2;
        this.drawVerticalGuide(targetX, doc.height, canvas);
        break;
      } else if (Math.abs(objRight - targetX) < SNAP_THRESHOLD) {
        snappedX = targetX - objW / 2;
        this.drawVerticalGuide(targetX, doc.height, canvas);
        break;
      }
    }

    // Check Y snaps (Horizontal guide line)
    for (const targetY of snapYTargets) {
      if (Math.abs(objCenterY - targetY) < SNAP_THRESHOLD) {
        snappedY = targetY;
        this.drawHorizontalGuide(targetY, doc.width, canvas);
        break;
      } else if (Math.abs(objTop - targetY) < SNAP_THRESHOLD) {
        snappedY = targetY + objH / 2;
        this.drawHorizontalGuide(targetY, doc.height, canvas);
        break;
      } else if (Math.abs(objBottom - targetY) < SNAP_THRESHOLD) {
        snappedY = targetY - objH / 2;
        this.drawHorizontalGuide(targetY, doc.height, canvas);
        break;
      }
    }

    if (snappedX !== null) target.set({ left: snappedX });
    if (snappedY !== null) target.set({ top: snappedY });
  }

  private drawVerticalGuide(x: number, docHeight: number, canvas: Canvas): void {
    const line = new Line([x, -50, x, docHeight + 50], {
      stroke: GUIDE_COLOR,
      strokeWidth: 1,
      selectable: false,
      evented: false,
      strokeDashArray: [4, 4],
    });
    this.guideLines.push(line);
    canvas.add(line);
  }

  private drawHorizontalGuide(y: number, docWidth: number, canvas: Canvas): void {
    const line = new Line([-50, y, docWidth + 50, y], {
      stroke: GUIDE_COLOR,
      strokeWidth: 1,
      selectable: false,
      evented: false,
      strokeDashArray: [4, 4],
    });
    this.guideLines.push(line);
    canvas.add(line);
  }

  clearGuides(canvas: Canvas): void {
    if (this.guideLines.length === 0) return;
    for (const line of this.guideLines) {
      canvas.remove(line);
    }
    this.guideLines = [];
    canvas.requestRenderAll();
  }
}
