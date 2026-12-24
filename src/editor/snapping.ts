import { Line, Text, type Canvas, type FabricObject, type Transform } from 'fabric';
import { pageSize, type Doc, type Page } from '@/model/doc';

const SNAP_THRESHOLD = 6;
const GUIDE_COLOR = '#ec4899'; // Canva vibrant pink guide line
const GAP_COLOR = '#f43f5e'; // Canva vibrant rose for equal spacing indicators

interface SnapTarget {
  pos: number;
  type: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
  minExtent: number;
  maxExtent: number;
}

interface GapMatch {
  gap: number;
  snapPos: number;
  isX: boolean;
  ref1: { start: number; end: number };
  ref2: { start: number; end: number };
  crossPos: number;
}

export class SnapGuideController {
  private guideObjects: FabricObject[] = [];

  /**
   * Evaluates snap targets for an object being moved or resized on the canvas.
   * Performs Canva-style edge alignment, center alignment, and equal distance gap snapping.
   */
  handleObjectMoving(target: FabricObject, doc: Doc, page: Page, canvas: Canvas, movingIds: string[]): void {
    this.clearGuides(canvas);

    const { width: pageW, height: pageH } = pageSize(doc, page);

    // Measure bounding box of dragging target
    const objW = target.width * target.scaleX;
    const objH = target.height * target.scaleY;

    // Centered origin convention
    const objCenterX = target.left;
    const objCenterY = target.top;
    const objLeft = objCenterX - objW / 2;
    const objRight = objCenterX + objW / 2;
    const objTop = objCenterY - objH / 2;
    const objBottom = objCenterY + objH / 2;

    // Build alignment target pools from page boundaries & margins
    const margin = 40; // Safe area margin
    const xTargets: SnapTarget[] = [
      { pos: 0, type: 'left', minExtent: 0, maxExtent: pageH },
      { pos: margin, type: 'left', minExtent: 0, maxExtent: pageH },
      { pos: pageW / 2, type: 'center', minExtent: 0, maxExtent: pageH },
      { pos: pageW - margin, type: 'right', minExtent: 0, maxExtent: pageH },
      { pos: pageW, type: 'right', minExtent: 0, maxExtent: pageH },
    ];

    const yTargets: SnapTarget[] = [
      { pos: 0, type: 'top', minExtent: 0, maxExtent: pageW },
      { pos: margin, type: 'top', minExtent: 0, maxExtent: pageW },
      { pos: pageH / 2, type: 'middle', minExtent: 0, maxExtent: pageW },
      { pos: pageH - margin, type: 'bottom', minExtent: 0, maxExtent: pageW },
      { pos: pageH, type: 'bottom', minExtent: 0, maxExtent: pageW },
    ];

    // Collect element bounds for snapping and gap distribution
    interface ElementBox {
      id: string;
      left: number;
      right: number;
      centerX: number;
      top: number;
      bottom: number;
      centerY: number;
      w: number;
      h: number;
    }

    const otherElements: ElementBox[] = [];

    for (const el of page.elements) {
      if (el.locked || el.hidden || movingIds.includes(el.id)) continue;

      const left = el.x;
      const right = el.x + el.w;
      const centerX = el.x + el.w / 2;
      const top = el.y;
      const bottom = el.y + el.h;
      const centerY = el.y + el.h / 2;

      otherElements.push({ id: el.id, left, right, centerX, top, bottom, centerY, w: el.w, h: el.h });

      xTargets.push(
        { pos: left, type: 'left', minExtent: Math.min(top, objTop), maxExtent: Math.max(bottom, objBottom) },
        { pos: centerX, type: 'center', minExtent: Math.min(top, objTop), maxExtent: Math.max(bottom, objBottom) },
        { pos: right, type: 'right', minExtent: Math.min(top, objTop), maxExtent: Math.max(bottom, objBottom) },
      );

      yTargets.push(
        { pos: top, type: 'top', minExtent: Math.min(left, objLeft), maxExtent: Math.max(right, objRight) },
        { pos: centerY, type: 'middle', minExtent: Math.min(left, objLeft), maxExtent: Math.max(right, objRight) },
        { pos: bottom, type: 'bottom', minExtent: Math.min(left, objLeft), maxExtent: Math.max(right, objRight) },
      );
    }

    let snappedX: number | null = null;
    let snappedY: number | null = null;

    // ───────────────────────── X-Axis Snapping ─────────────────────────
    let bestDistX = SNAP_THRESHOLD;
    let guideX: { x: number; minY: number; maxY: number } | null = null;

    for (const t of xTargets) {
      // Center to Target
      const distCenter = Math.abs(objCenterX - t.pos);
      if (distCenter < bestDistX) {
        bestDistX = distCenter;
        snappedX = t.pos;
        guideX = { x: t.pos, minY: Math.min(t.minExtent, objTop), maxY: Math.max(t.maxExtent, objBottom) };
      }

      // Left Edge to Target
      const distLeft = Math.abs(objLeft - t.pos);
      if (distLeft < bestDistX) {
        bestDistX = distLeft;
        snappedX = t.pos + objW / 2;
        guideX = { x: t.pos, minY: Math.min(t.minExtent, objTop), maxY: Math.max(t.maxExtent, objBottom) };
      }

      // Right Edge to Target
      const distRight = Math.abs(objRight - t.pos);
      if (distRight < bestDistX) {
        bestDistX = distRight;
        snappedX = t.pos - objW / 2;
        guideX = { x: t.pos, minY: Math.min(t.minExtent, objTop), maxY: Math.max(t.maxExtent, objBottom) };
      }
    }

    // ───────────────────────── Y-Axis Snapping ─────────────────────────
    let bestDistY = SNAP_THRESHOLD;
    let guideY: { y: number; minX: number; maxX: number } | null = null;

    for (const t of yTargets) {
      // Center to Target
      const distCenter = Math.abs(objCenterY - t.pos);
      if (distCenter < bestDistY) {
        bestDistY = distCenter;
        snappedY = t.pos;
        guideY = { y: t.pos, minX: Math.min(t.minExtent, objLeft), maxX: Math.max(t.maxExtent, objRight) };
      }

      // Top Edge to Target
      const distTop = Math.abs(objTop - t.pos);
      if (distTop < bestDistY) {
        bestDistY = distTop;
        snappedY = t.pos + objH / 2;
        guideY = { y: t.pos, minX: Math.min(t.minExtent, objLeft), maxX: Math.max(t.maxExtent, objRight) };
      }

      // Bottom Edge to Target
      const distBottom = Math.abs(objBottom - t.pos);
      if (distBottom < bestDistY) {
        bestDistY = distBottom;
        snappedY = t.pos - objH / 2;
        guideY = { y: t.pos, minX: Math.min(t.minExtent, objLeft), maxX: Math.max(t.maxExtent, objRight) };
      }
    }

    // ───────────────────────── Equal Spacing (Gap Snapping) ─────────────────────────
    // Check horizontal gaps (3+ elements in a row)
    if (otherElements.length >= 2) {
      const currentLeft = snappedX !== null ? snappedX - objW / 2 : objLeft;
      const currentTop = snappedY !== null ? snappedY - objH / 2 : objTop;

      const gapX = this.findEqualGap(otherElements, currentLeft, objW, true);
      if (gapX) {
        snappedX = gapX.snapPos + objW / 2;
        this.drawGapIndicators(gapX, canvas);
      }

      const gapY = this.findEqualGap(otherElements, currentTop, objH, false);
      if (gapY) {
        snappedY = gapY.snapPos + objH / 2;
        this.drawGapIndicators(gapY, canvas);
      }
    }

    // Apply snapped position
    if (snappedX !== null) target.set({ left: snappedX });
    if (snappedY !== null) target.set({ top: snappedY });

    // Draw Alignment Guide Lines
    if (guideX) this.drawVerticalGuide(guideX.x, guideX.minY, guideX.maxY, canvas);
    if (guideY) this.drawHorizontalGuide(guideY.y, guideY.minX, guideY.maxX, canvas);
  }

  /**
   * Snaps the edge being dragged to other edges and centers while resizing.
   * The opposite edge stays where it is.
   */
  handleObjectScaling(
    target: FabricObject,
    transform: Transform,
    doc: Doc,
    page: Page,
    canvas: Canvas,
    movingIds: string[],
  ): void {
    this.clearGuides(canvas);
    if (target.angle % 360 !== 0) return;
    const { corner } = transform;
    const { width: pageW, height: pageH } = pageSize(doc, page);
    const others = page.elements.filter((e) => !e.hidden && !movingIds.includes(e.id));
    const [w, h] = [target.width * target.scaleX, target.height * target.scaleY];
    const nearest = (pos: number, targets: number[]) =>
      targets.reduce<number | null>(
        (best, t) =>
          Math.abs(t - pos) < Math.min(SNAP_THRESHOLD, best === null ? Infinity : Math.abs(best - pos)) ? t : best,
        null,
      );

    const dirX = corner.includes('r') ? 1 : corner.includes('l') ? -1 : 0;
    const dirY = corner.includes('b') && corner !== 'mtr' ? 1 : corner.includes('t') && corner !== 'mtr' ? -1 : 0;
    const proportional = dirX !== 0 && dirY !== 0;
    const anchor = target.getPointByOrigin(
      dirX > 0 ? 'left' : dirX < 0 ? 'right' : 'center',
      dirY > 0 ? 'top' : dirY < 0 ? 'bottom' : 'center',
    );

    const x =
      dirX &&
      nearest(anchor.x + dirX * w, [0, pageW / 2, pageW, ...others.flatMap((e) => [e.x, e.x + e.w / 2, e.x + e.w])]);
    const y =
      dirY &&
      nearest(anchor.y + dirY * h, [0, pageH / 2, pageH, ...others.flatMap((e) => [e.y, e.y + e.h / 2, e.y + e.h])]);
    const factorX = dirX && x !== null ? Math.abs(x - anchor.x) / w : null;
    const factorY = dirY && y !== null ? Math.abs(y - anchor.y) / h : null;
    const useX = factorX !== null && factorX > 0;
    const useY = !(proportional && useX) && factorY !== null && factorY > 0;
    if (!useX && !useY) return;

    if (useX) target.scaleX *= factorX;
    if (useY) target.scaleY *= factorY;
    if (proportional) {
      if (useX) target.scaleY *= factorX;
      else target.scaleX *= factorY!;
    }
    target.setPositionByOrigin(
      anchor,
      dirX > 0 ? 'left' : dirX < 0 ? 'right' : 'center',
      dirY > 0 ? 'top' : dirY < 0 ? 'bottom' : 'center',
    );
    if (useX) this.drawVerticalGuide(x as number, 0, pageH, canvas);
    if (useY) this.drawHorizontalGuide(y as number, 0, pageW, canvas);
  }

  /**
   * Rotation handle snapping & angle HUD feedback.
   * Snaps rotation to common angles (0°, 15°, 30°, 45°, 60°, 75°, 90°, etc.)
   * and renders a visual guide line + angle degree badge overlay.
   */
  handleObjectRotating(target: FabricObject, canvas: Canvas): void {
    this.clearGuides(canvas);

    const COMMON_ANGLES = [
      0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 255, 270, 285, 300, 315, 330, 360,
    ];
    const MAJOR_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315, 360];

    const currentAngle = ((Math.round(target.angle) % 360) + 360) % 360;

    let nearestAngle = currentAngle;
    let minDiff = 5;

    for (const a of COMMON_ANGLES) {
      const diff = Math.abs(currentAngle - a);
      if (diff < minDiff) {
        minDiff = diff;
        nearestAngle = a % 360;
      }
    }

    if (minDiff < 5) {
      target.set({ angle: nearestAngle });
    }

    const displayAngle = ((Math.round(target.angle) % 360) + 360) % 360;
    const isMajor = MAJOR_ANGLES.includes(displayAngle);

    // Draw alignment guide line for major cardinal/diagonal angles
    if (isMajor) {
      const rad = (displayAngle * Math.PI) / 180;
      const len = 400;
      const x1 = target.left - len * Math.sin(rad);
      const y1 = target.top + len * Math.cos(rad);
      const x2 = target.left + len * Math.sin(rad);
      const y2 = target.top - len * Math.cos(rad);

      const guideLine = new Line([x1, y1, x2, y2], {
        stroke: '#ec4899',
        strokeWidth: 1.5,
        strokeDashArray: [4, 4],
        selectable: false,
        evented: false,
      });
      this.guideObjects.push(guideLine);
      canvas.add(guideLine);
    }

    // Floating Angle HUD Badge (e.g. "45°")
    const badgeText = `${displayAngle}°`;
    const targetH = target.height * target.scaleY;
    const hudBadge = new Text(badgeText, {
      left: target.left,
      top: target.top - targetH / 2 - 42,
      fontSize: 12,
      fontFamily: 'system-ui, sans-serif',
      fontWeight: 700,
      fill: '#ffffff',
      backgroundColor: isMajor ? '#ec4899' : '#8b5cf6',
      padding: 4,
      rx: 4,
      ry: 4,
      selectable: false,
      evented: false,
      originX: 'center',
      originY: 'center',
    });

    this.guideObjects.push(hudBadge);
    canvas.add(hudBadge);
  }

  /**
   * Detects equal spacing gaps between elements.
   */
  private findEqualGap(
    elements: Array<{ left: number; right: number; top: number; bottom: number; w: number; h: number }>,
    objStart: number,
    objSize: number,
    isX: boolean,
  ): GapMatch | null {
    // Sort elements along primary axis
    const sorted = [...elements].sort((a, b) => (isX ? a.left - b.left : a.top - b.top));

    for (let i = 0; i < sorted.length - 1; i++) {
      const e1 = sorted[i]!;
      const e2 = sorted[i + 1]!;

      const e1End = isX ? e1.right : e1.bottom;
      const e2Start = isX ? e2.left : e2.top;
      const gap = e2Start - e1End;

      if (gap <= 4) continue; // Ignore overlapping or touching elements

      // Check if dragging object can fit AFTER e2 with matching gap
      const candidateStartAfter = (isX ? e2.right : e2.bottom) + gap;
      if (Math.abs(objStart - candidateStartAfter) < SNAP_THRESHOLD) {
        return {
          gap: Math.round(gap),
          snapPos: candidateStartAfter,
          isX,
          ref1: { start: isX ? e1.right : e1.bottom, end: isX ? e2.left : e2.top },
          ref2: { start: isX ? e2.right : e2.bottom, end: candidateStartAfter },
          crossPos: isX ? (e1.top + e1.bottom) / 2 : (e1.left + e1.right) / 2,
        };
      }

      // Check if dragging object can fit BEFORE e1 with matching gap
      const candidateStartBefore = (isX ? e1.left : e1.top) - gap - objSize;
      if (Math.abs(objStart - candidateStartBefore) < SNAP_THRESHOLD) {
        return {
          gap: Math.round(gap),
          snapPos: candidateStartBefore,
          isX,
          ref1: { start: isX ? e1.right : e1.bottom, end: isX ? e2.left : e2.top },
          ref2: { start: candidateStartBefore + objSize, end: isX ? e1.left : e1.top },
          crossPos: isX ? (e1.top + e1.bottom) / 2 : (e1.left + e1.right) / 2,
        };
      }
    }

    return null;
  }

  private drawVerticalGuide(x: number, minY: number, maxY: number, canvas: Canvas): void {
    const line = new Line([x, Math.max(-50, minY - 20), x, maxY + 20], {
      stroke: GUIDE_COLOR,
      strokeWidth: 1.5,
      selectable: false,
      evented: false,
      strokeDashArray: [4, 4],
    });
    this.guideObjects.push(line);
    canvas.add(line);
  }

  private drawHorizontalGuide(y: number, minX: number, maxX: number, canvas: Canvas): void {
    const line = new Line([Math.max(-50, minX - 20), y, maxX + 20, y], {
      stroke: GUIDE_COLOR,
      strokeWidth: 1.5,
      selectable: false,
      evented: false,
      strokeDashArray: [4, 4],
    });
    this.guideObjects.push(line);
    canvas.add(line);
  }

  private drawGapIndicators(gapMatch: GapMatch, canvas: Canvas): void {
    const { gap, isX, ref1, ref2, crossPos } = gapMatch;

    const createGapLine = (start: number, end: number) => {
      if (isX) {
        return new Line([start, crossPos, end, crossPos], {
          stroke: GAP_COLOR,
          strokeWidth: 2,
          selectable: false,
          evented: false,
        });
      } else {
        return new Line([crossPos, start, crossPos, end], {
          stroke: GAP_COLOR,
          strokeWidth: 2,
          selectable: false,
          evented: false,
        });
      }
    };

    const l1 = createGapLine(ref1.start, ref1.end);
    const l2 = createGapLine(ref2.start, ref2.end);

    // Distance Label Badge (e.g., "24 px")
    const labelText = `${gap} px`;
    const text = new Text(labelText, {
      left: isX ? (ref1.start + ref1.end) / 2 : crossPos + 12,
      top: isX ? crossPos - 14 : (ref1.start + ref1.end) / 2,
      fontSize: 10,
      fontFamily: 'system-ui, sans-serif',
      fontWeight: 700,
      fill: '#ffffff',
      backgroundColor: GAP_COLOR,
      padding: 3,
      rx: 3,
      ry: 3,
      selectable: false,
      evented: false,
      originX: 'center',
      originY: 'center',
    });

    this.guideObjects.push(l1, l2, text);
    canvas.add(l1, l2, text);
  }

  clearGuides(canvas: Canvas): void {
    if (this.guideObjects.length === 0) return;
    for (const obj of this.guideObjects) {
      canvas.remove(obj);
    }
    this.guideObjects = [];
    canvas.requestRenderAll();
  }
}
