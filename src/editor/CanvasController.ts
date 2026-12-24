import {
  ActiveSelection,
  Canvas,
  InteractiveFabricObject,
  Point,
  Rect,
  Shadow,
  Text,
  cache,
  type FabricObject,
  type Textbox,
} from 'fabric';
import {
  pageSheets,
  pageSize,
  type DocumentElement,
  type Element,
  type ElementPatch,
  type TextElement,
} from '@/model/doc';
import { isFontReady, loadFont } from '@/model/fonts';
import { applyElement, createFabricObject, createFabricObjectAsync, readElementPatch } from './fabricAdapter';
import { SnapGuideController } from './snapping';
import { activePage, useEditor } from './store';

// Canva-like selection chrome, applied to every object and multi-selection.
Object.assign(InteractiveFabricObject.ownDefaults, {
  borderColor: '#8b5cf6',
  borderScaleFactor: 1.5,
  cornerColor: '#ffffff',
  cornerStrokeColor: '#8b5cf6',
  cornerStyle: 'circle',
  cornerSize: 11,
  transparentCorners: false,
  padding: 2,
  perPixelTargetFind: true,
  targetFindTolerance: 4,
  snapAngle: 15,
  snapThreshold: 5,
});

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 8;
const FIT_PADDING = 48;
const DESK_COLOR = '#0f172a';

/**
 * Owns the Fabric canvas and keeps it in sync with the editor store.
 *
 *  store → canvas: `reconcile()` diffs elements by reference (Immer gives
 *                  structural sharing) and only touches changed objects.
 *  canvas → store: user manipulation is read back as a patch and committed,
 *                  which re-enters `reconcile()` to normalize the objects.
 */
export class CanvasController {
  readonly canvas: Canvas;
  private objects = new Map<string, FabricObject>();
  private ids = new WeakMap<FabricObject, string>();
  private applied = new Map<string, Element>();
  private pageCardObjects: FabricObject[] = [];
  private chromeKey = '';
  /** Latest async load per element, so stale loads are discarded. */
  private loadTokens = new Map<string, number>();
  private pageSize = { w: 0, h: 0 };
  /** Height `fit()` frames: the whole page, or one sheet of a flow. */
  private fitHeight = 0;
  private viewSize = { w: 0, h: 0 };
  /** While true, the zoom follows the container size. Cleared by manual zoom. */
  private autoFit = true;
  private heightSyncQueued = false;
  /** Suppresses canvas → store selection echo while we set the selection ourselves. */
  private syncingSelection = false;
  private snapGuides = new SnapGuideController();
  private unsubscribe: () => void;
  public onContextMenu?: (data: {
    x: number;
    y: number;
    canvasX: number;
    canvasY: number;
    targetId: string | null;
    overlappingIds?: string[];
  }) => void;

  constructor(el: HTMLCanvasElement) {
    this.canvas = new Canvas(el, {
      preserveObjectStacking: true,
      controlsAboveOverlay: true,
      stopContextMenu: true,
      selectionColor: 'rgba(139, 92, 246, 0.12)',
      selectionBorderColor: '#8b5cf6',
      selectionLineWidth: 1,
      perPixelTargetFind: true,
      targetFindTolerance: 4,
    });

    this.canvas.on('mouse:down', (opt) => {
      const e = opt.e as MouseEvent;
      if (e && (e.altKey || e.metaKey)) {
        const scenePoint = this.canvas.getScenePoint(e);
        const candidates = this.getOverlappingTargets(scenePoint);
        if (candidates.length > 1) {
          const currentActive = this.canvas.getActiveObject();
          const currIdx = candidates.findIndex((c) => c === currentActive);
          const nextIdx = (currIdx + 1) % candidates.length;
          const nextTarget = candidates[nextIdx];
          if (nextTarget) {
            const nextId = this.ids.get(nextTarget);
            if (nextId) {
              this.withSelectionSync(() => {
                this.canvas.setActiveObject(nextTarget);
              });
              useEditor.getState().setSelection([nextId]);
              this.canvas.requestRenderAll();
            }
          }
        }
      }
    });

    this.canvas.on('object:moving', ({ target }) => {
      const doc = useEditor.getState().doc;
      const page = activePage(useEditor.getState());
      if (doc && page && target) {
        this.snapGuides.handleObjectMoving(target, doc, page, this.canvas, this.ids.get(target));
      }
    });
    this.canvas.on('object:scaling', ({ target }) => {
      const doc = useEditor.getState().doc;
      const page = activePage(useEditor.getState());
      if (doc && page && target) {
        this.snapGuides.handleObjectScaling(target, doc, page, this.canvas, this.ids.get(target));
      }
    });
    this.canvas.on('object:rotating', ({ target }) => {
      if (target) {
        this.snapGuides.handleObjectRotating(target, this.canvas);
      }
    });
    this.canvas.on('object:modified', ({ target }) => {
      this.snapGuides.clearGuides(this.canvas);
      this.onModified(target);
    });
    this.canvas.on('selection:created', () => this.onCanvasSelection());
    this.canvas.on('selection:updated', () => this.onCanvasSelection());
    this.canvas.on('selection:cleared', () => {
      this.snapGuides.clearGuides(this.canvas);
      this.onCanvasSelection();
    });
    this.canvas.on('text:editing:exited', ({ target }) => this.onTextExited(target));
    this.canvas.on('mouse:wheel', (opt) => this.onWheel(opt.e as WheelEvent));

    this.canvas.on('contextmenu', (opt) => {
      const e = opt.e as MouseEvent;
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }

      const scenePoint = this.canvas.getScenePoint(e);
      const overlappingObjs = this.getOverlappingTargets(scenePoint);
      const overlappingIds = overlappingObjs.map((o) => this.ids.get(o)).filter((id): id is string => !!id);

      const target = opt.target;
      let targetId: string | null = null;

      if (target && !(target instanceof Rect && this.pageCardObjects.includes(target))) {
        const id = this.ids.get(target);
        if (id) {
          targetId = id;
          this.withSelectionSync(() => {
            this.canvas.setActiveObject(target);
          });
          useEditor.getState().setSelection([id]);
          this.canvas.requestRenderAll();
        }
      } else if (overlappingIds.length > 0 && overlappingIds[0]) {
        const chosenId = overlappingIds[0];
        targetId = chosenId;
        const obj = this.objects.get(chosenId);
        if (obj) {
          this.withSelectionSync(() => {
            this.canvas.setActiveObject(obj);
          });
          useEditor.getState().setSelection([chosenId]);
          this.canvas.requestRenderAll();
        }
      }

      if (this.onContextMenu) {
        this.onContextMenu({
          x: e.clientX,
          y: e.clientY,
          canvasX: Math.round(scenePoint.x),
          canvasY: Math.round(scenePoint.y),
          targetId,
          overlappingIds,
        });
      }
    });

    this.unsubscribe = useEditor.subscribe((s, prev) => {
      if (s.doc !== prev.doc || s.activePageId !== prev.activePageId) {
        this.reconcile();
        if (s.activePageId !== prev.activePageId) {
          this.fit();
        }
      } else if (s.selection !== prev.selection) {
        this.syncSelectionToCanvas();
      }
    });
    this.reconcile();
  }

  getFabricObject(id: string): FabricObject | undefined {
    return this.objects.get(id);
  }

  dispose(): void {
    this.unsubscribe();
    void this.canvas.dispose();
  }

  // ───────────────────────── store → canvas ─────────────────────────

  reconcile(): void {
    const state = useEditor.getState();
    const doc = state.doc;
    const page = activePage(state);
    if (!doc || !page) return;

    const { width: pageW, height: pageH } = pageSize(doc, page);
    const sheets = pageSheets(doc, page);

    const pageChanged = pageW !== this.pageSize.w || pageH !== this.pageSize.h || sheets[0]!.height !== this.fitHeight;
    if (pageChanged) {
      this.pageSize = { w: pageW, h: pageH };
      this.fitHeight = sheets[0]!.height;
      this.canvas.clipPath = page.flow
        ? undefined
        : new Rect({ left: 0, top: 0, width: pageW, height: pageH, originX: 'left', originY: 'top' });
      if (this.autoFit) this.fit();
    }

    // Page chrome (paper cards) only depends on size + background, so rebuild it only when those change.
    const chromeKey = `${pageW}x${pageH}|${page.background}|${page.flow ? `${page.flow.sheetHeight}+${page.flow.gap}` : ''}`;
    if (chromeKey !== this.chromeKey) {
      this.chromeKey = chromeKey;
      this.rebuildPageChrome(pageW, pageH, page.background || '#FFFFFF', page.flow ? sheets : null);
    }

    // Objects inside a multi-selection have group-relative coordinates. Dissolve it so
    // we can write absolute values; the selection is restored at the end.
    if (this.canvas.getActiveObject() instanceof ActiveSelection) {
      this.withSelectionSync(() => this.canvas.discardActiveObject());
    }

    const seen = new Set<string>();
    for (const el of page.elements) {
      seen.add(el.id);
      const existing = this.objects.get(el.id);
      const prev = this.applied.get(el.id);
      if (!existing) {
        const obj = createFabricObject(el);
        this.objects.set(el.id, obj);
        this.ids.set(obj, el.id);
        this.canvas.add(obj);
        if (el.type === 'image' || el.type === 'svg' || el.type === 'document') this.loadAsync(el);
        if (el.type === 'text') this.loadTextFont(el);
      } else if (prev !== el) {
        if (el.type === 'document' && (prev as DocumentElement | undefined)?.currentPageIndex !== el.currentPageIndex) {
          this.loadAsync(el);
        } else {
          applyElement(existing, el);
          if (el.type === 'text') this.loadTextFont(el);
        }
      }
      this.applied.set(el.id, el);
    }
    this.scheduleHeightSync();

    for (const [id, obj] of this.objects) {
      if (seen.has(id)) continue;
      this.canvas.remove(obj);
      this.objects.delete(id);
      this.applied.delete(id);
      this.loadTokens.delete(id);
    }

    this.syncZOrder(page.elements);
    this.syncSelectionToCanvas(true);
    this.canvas.requestRenderAll();
  }

  /** Text drawn before its font arrived was measured with a fallback, so lay it out again. */
  private loadTextFont(el: TextElement): void {
    if (isFontReady(el)) return;
    void loadFont(el).then(() => {
      const latest = this.applied.get(el.id);
      const obj = this.objects.get(el.id);
      if (latest?.type !== 'text' || !obj) return;
      cache.clearFontCache((obj as Textbox).fontFamily);
      applyElement(obj, latest);
      this.scheduleHeightSync();
      this.canvas.requestRenderAll();
    });
  }

  /** Text height comes from its content; the model needs it for aligning and snapping. */
  private scheduleHeightSync(): void {
    if (this.heightSyncQueued) return;
    this.heightSyncQueued = true;
    queueMicrotask(() => {
      this.heightSyncQueued = false;
      const heights: Record<string, number> = {};
      for (const [id, el] of this.applied) {
        const obj = this.objects.get(id) as Textbox | undefined;
        if (el.type !== 'text' || !obj || obj.isEditing || !isFontReady(el)) continue;
        const h = Math.round(obj.height * 100) / 100;
        if (Math.abs(h - el.h) > 0.5) heights[id] = h;
      }
      if (Object.keys(heights).length) useEditor.getState().syncTextHeights(heights);
    });
  }

  /** Swap a placeholder for the real (async-loaded) Fabric object, keeping z-order and latest state. */
  private loadAsync(el: Element): void {
    const token = (this.loadTokens.get(el.id) ?? 0) + 1;
    this.loadTokens.set(el.id, token);
    void createFabricObjectAsync(el).then((asyncObj) => {
      // Element deleted, or a newer load superseded this one.
      if (this.loadTokens.get(el.id) !== token || !this.objects.has(el.id)) return;
      const latest = this.applied.get(el.id) ?? el;
      if (latest !== el) applyElement(asyncObj, latest);

      const old = this.objects.get(el.id)!;
      const wasActive = this.canvas.getActiveObject() === old;
      const index = this.canvas.getObjects().indexOf(old);
      this.canvas.remove(old);
      this.objects.set(el.id, asyncObj);
      this.ids.set(asyncObj, el.id);
      if (index >= 0) this.canvas.insertAt(index, asyncObj);
      else this.canvas.add(asyncObj);
      if (wasActive) this.withSelectionSync(() => this.canvas.setActiveObject(asyncObj));
      this.canvas.requestRenderAll();
    });
  }

  private syncZOrder(elements: Element[]): void {
    const bgOffset = this.pageCardObjects.length;
    elements.forEach((el, i) => {
      const obj = this.objects.get(el.id);
      if (obj && this.canvas.item(bgOffset + i) !== obj) this.canvas.moveObjectTo(obj, bgOffset + i);
    });
  }

  private rebuildPageChrome(
    pageW: number,
    pageH: number,
    fill: string,
    sheets: { top: number; height: number }[] | null,
  ): void {
    for (const bgObj of this.pageCardObjects) this.canvas.remove(bgObj);
    this.pageCardObjects = [];
    this.canvas.backgroundColor = DESK_COLOR;

    const chrome = { selectable: false, evented: false, objectCaching: true } as const;
    if (sheets) {
      sheets.forEach(({ top, height }, i) => {
        const card = new Rect({
          ...chrome,
          left: 0,
          top,
          width: pageW,
          height,
          fill,
          stroke: '#cbd5e1',
          strokeWidth: 1,
          rx: 4,
          ry: 4,
          shadow: new Shadow({ color: 'rgba(0,0,0,0.35)', blur: 16, offsetY: 4 }),
          originX: 'left',
          originY: 'top',
        });
        const label = new Text(`Page ${i + 1}`, {
          ...chrome,
          left: pageW - 40,
          top: top + height - 24,
          fontSize: 11,
          fontFamily: 'system-ui, sans-serif',
          fontWeight: 600,
          fill: '#94a3b8',
          originX: 'right',
          originY: 'bottom',
        });
        this.pageCardObjects.push(card, label);
      });
    } else {
      // Single page: the canvas clipPath hides anything outside the page, so a plain card is enough.
      this.pageCardObjects.push(
        new Rect({ ...chrome, left: 0, top: 0, width: pageW, height: pageH, fill, originX: 'left', originY: 'top' }),
      );
    }
    this.pageCardObjects.forEach((obj, i) => this.canvas.insertAt(i, obj));
  }

  private syncSelectionToCanvas(force = false): void {
    const want = useEditor.getState().selection;
    const have = this.canvas.getActiveObjects().map((o) => this.ids.get(o));
    if (!force && want.length === have.length && want.every((id) => have.includes(id))) return;

    const active = this.canvas.getActiveObject() as Textbox | undefined;
    if (active?.isEditing && want.length === 1 && have[0] === want[0]) return;

    this.withSelectionSync(() => {
      this.canvas.discardActiveObject();
      const objs = want.map((id) => this.objects.get(id)).filter((o): o is FabricObject => !!o?.visible);
      if (objs.length === 1) this.canvas.setActiveObject(objs[0]!);
      else if (objs.length > 1) this.canvas.setActiveObject(new ActiveSelection(objs, { canvas: this.canvas }));
    });
    this.canvas.requestRenderAll();
  }

  // ───────────────────────── canvas → store ─────────────────────────

  private onModified(target: FabricObject | undefined): void {
    if (!target) return;
    const page = activePage(useEditor.getState());
    if (!page) return;
    const byId = new Map(page.elements.map((e) => [e.id, e]));
    const objs = target instanceof ActiveSelection ? target.getObjects() : [target];

    const patches: Record<string, ElementPatch> = {};
    for (const obj of objs) {
      const id = this.ids.get(obj);
      const el = id && byId.get(id);
      if (el) patches[el.id] = readElementPatch(obj, el);
    }
    useEditor.getState().updateElements(patches);
  }

  private onTextExited(target: FabricObject | undefined): void {
    const id = target && this.ids.get(target);
    const el = id && activePage(useEditor.getState())?.elements.find((e) => e.id === id);
    if (!el || el.type !== 'text') return;
    const tb = target as Textbox;
    if (tb.text === el.text) return;
    useEditor.getState().updateElements({ [el.id]: { text: tb.text, h: Math.round(tb.height) } });
  }

  private onCanvasSelection(): void {
    if (this.syncingSelection) return;
    const ids = this.canvas
      .getActiveObjects()
      .map((o) => this.ids.get(o))
      .filter((id): id is string => !!id);
    useEditor.getState().setSelection(ids);
  }

  private withSelectionSync(fn: () => void): void {
    this.syncingSelection = true;
    try {
      fn();
    } finally {
      this.syncingSelection = false;
    }
  }

  // ───────────────────────── viewport ─────────────────────────

  resize(width: number, height: number): void {
    if (width === this.viewSize.w && height === this.viewSize.h) return;
    this.viewSize = { w: width, h: height };
    this.canvas.setDimensions({ width, height });
    if (this.autoFit) this.fit();
    else this.canvas.requestRenderAll();
  }

  /** Zoom so the whole page is visible, centered. */
  fit(): void {
    const { w: vw, h: vh } = this.viewSize;
    const { w: pw, h: ph } = this.pageSize;
    if (!vw || !vh || !pw || !ph) return;

    const targetHeight = this.fitHeight;

    const zoom = clamp(
      Math.min((vw - FIT_PADDING * 2) / pw, (vh - FIT_PADDING * 2) / targetHeight),
      MIN_ZOOM,
      MAX_ZOOM,
    );
    this.canvas.setViewportTransform([zoom, 0, 0, zoom, (vw - pw * zoom) / 2, (vh - targetHeight * zoom) / 2]);
    this.autoFit = true;
    useEditor.getState().setZoom(zoom);
    this.canvas.requestRenderAll();
  }

  /** Set an absolute zoom level, anchored at a viewport point (default: center). */
  zoomTo(zoom: number, at?: Point): void {
    const z = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    this.canvas.zoomToPoint(at ?? new Point(this.viewSize.w / 2, this.viewSize.h / 2), z);
    this.autoFit = false;
    useEditor.getState().setZoom(z);
  }

  private onWheel(e: WheelEvent): void {
    e.preventDefault();
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey) {
      // Pinch-zoom on trackpads also arrives as ctrl+wheel.
      const factor = Math.exp(-e.deltaY * 0.01);
      this.zoomTo(this.canvas.getZoom() * factor, new Point(e.offsetX, e.offsetY));
    } else {
      const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      const dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY;
      this.canvas.relativePan(new Point(-dx, -dy));
      this.autoFit = false;
    }
  }

  // ───────────────────────── queries ─────────────────────────

  getOverlappingTargets(scenePoint: Point): FabricObject[] {
    const objects = this.canvas
      .getObjects()
      .filter((o): o is FabricObject => !!o && o.visible && !(o instanceof Rect && this.pageCardObjects.includes(o)));
    const hits: FabricObject[] = [];
    for (let i = objects.length - 1; i >= 0; i--) {
      const obj = objects[i];
      if (obj && this.canvas._checkTarget(obj, scenePoint)) {
        hits.push(obj);
      }
    }
    return hits;
  }

  isEditingText(): boolean {
    return !!(this.canvas.getActiveObject() as Textbox | undefined)?.isEditing;
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** The single mounted controller, for imperative calls from UI (zoom buttons, shortcuts). */
export const controllerRef: { current: CanvasController | null } = { current: null };
