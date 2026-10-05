import { ActiveSelection, Canvas, InteractiveFabricObject, Point, Rect, Shadow, Text, type FabricObject, type Textbox } from 'fabric';
import type { DocumentElement, Element, ElementPatch } from '@/model/doc';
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
});

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 8;
const FIT_PADDING = 48;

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
  private pageSize = { w: 0, h: 0 };
  private viewSize = { w: 0, h: 0 };
  /** While true, the zoom follows the container size. Cleared by manual zoom. */
  private autoFit = true;
  /** Suppresses canvas → store selection echo while we set the selection ourselves. */
  private syncingSelection = false;
  private snapGuides = new SnapGuideController();
  private unsubscribe: () => void;
  public onContextMenu?: (data: { x: number; y: number; canvasX: number; canvasY: number; targetId: string | null }) => void;

  constructor(el: HTMLCanvasElement) {
    this.canvas = new Canvas(el, {
      preserveObjectStacking: true,
      controlsAboveOverlay: true,
      stopContextMenu: true,
      selectionColor: 'rgba(139, 92, 246, 0.12)',
      selectionBorderColor: '#8b5cf6',
      selectionLineWidth: 1,
    });

    this.canvas.on('object:moving', ({ target }) => {
      const doc = useEditor.getState().doc;
      const page = activePage(useEditor.getState());
      if (doc && page && target) {
        this.snapGuides.handleObjectMoving(target, doc, page, this.canvas);
      }
    });
    this.canvas.on('object:modified', ({ target }) => {
      this.snapGuides.clearGuides(this.canvas);
      this.onModified(target);
    });
    this.canvas.on('selection:created', () => this.onCanvasSelection());
    this.canvas.on('selection:updated', () => this.onCanvasSelection());
    this.canvas.on('selection:cleared', () => this.onCanvasSelection());
    this.canvas.on('text:editing:exited', ({ target }) => this.onTextExited(target));
    this.canvas.on('mouse:wheel', (opt) => this.onWheel(opt.e as WheelEvent));

    this.canvas.on('contextmenu', (opt) => {
      const e = opt.e as MouseEvent;
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }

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
      }

      const scenePoint = this.canvas.getScenePoint(e);

      if (this.onContextMenu) {
        this.onContextMenu({
          x: e.clientX,
          y: e.clientY,
          canvasX: Math.round(scenePoint.x),
          canvasY: Math.round(scenePoint.y),
          targetId,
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

    const pageW = page.width ?? doc.width;
    const pageH = page.height ?? doc.height;

    const isDocWorkspace = pageH > 1150;

    const pageChanged = pageW !== this.pageSize.w || pageH !== this.pageSize.h;
    if (pageChanged) {
      this.pageSize = { w: pageW, h: pageH };
    }

    if (isDocWorkspace) {
      this.canvas.clipPath = undefined;
    } else {
      this.canvas.clipPath = new Rect({
        left: 0,
        top: 0,
        width: pageW,
        height: pageH,
        originX: 'left',
        originY: 'top',
      });
    }

    if (pageChanged && this.autoFit) {
      this.fit();
    }

    const singlePageHeight = 1080;
    const pageGap = 40;

    // Clear previous background page cards
    for (const bgObj of this.pageCardObjects) {
      this.canvas.remove(bgObj);
    }
    this.pageCardObjects = [];

    // Always use dark slate canvas desk background
    this.canvas.backgroundColor = '#0f172a';

    if (isDocWorkspace) {
      const numDocPages = Math.max(1, Math.ceil((pageH + pageGap) / (singlePageHeight + pageGap)));

      for (let i = 0; i < numDocPages; i++) {
        const topY = i * (singlePageHeight + pageGap);
        const card = new Rect({
          left: pageW / 2,
          top: topY + singlePageHeight / 2,
          width: pageW,
          height: singlePageHeight,
          fill: page.background || '#FFFFFF',
          stroke: '#cbd5e1',
          strokeWidth: 1,
          rx: 4,
          ry: 4,
          shadow: new Shadow({ color: 'rgba(0,0,0,0.35)', blur: 16, offsetY: 4 }),
          selectable: false,
          evented: false,
          originX: 'center',
          originY: 'center',
        });
        const label = new Text(`Page ${i + 1}`, {
          left: pageW - 40,
          top: topY + singlePageHeight - 24,
          fontSize: 11,
          fontFamily: 'system-ui, sans-serif',
          fontWeight: 600,
          fill: '#94a3b8',
          selectable: false,
          evented: false,
          originX: 'right',
          originY: 'bottom',
        });
        this.pageCardObjects.push(card, label);
        this.canvas.add(card);
        this.canvas.add(label);
      }
    } else {
      // Single Page Paper Card representation
      const currentIndex = doc.pages.findIndex((p) => p.id === page.id);
      const pageNameLabel = page.name
        ? `${page.name} (${pageW} × ${pageH} px)`
        : `Page ${currentIndex + 1} (${pageW} × ${pageH} px)`;

      const card = new Rect({
        left: 0,
        top: 0,
        width: pageW,
        height: pageH,
        fill: page.background || '#FFFFFF',
        stroke: '#334155',
        strokeWidth: 1,
        rx: 4,
        ry: 4,
        shadow: new Shadow({ color: 'rgba(0,0,0,0.4)', blur: 24, offsetY: 6 }),
        selectable: false,
        evented: false,
        originX: 'left',
        originY: 'top',
      });

      const label = new Text(pageNameLabel, {
        left: 0,
        top: -24,
        fontSize: 12,
        fontFamily: 'system-ui, sans-serif',
        fontWeight: 600,
        fill: '#94a3b8',
        selectable: false,
        evented: false,
        originX: 'left',
        originY: 'bottom',
      });

      this.pageCardObjects.push(card, label);
      this.canvas.add(card);
      this.canvas.add(label);
    }

    this.pageCardObjects.forEach((bgObj, idx) => {
      this.canvas.moveObjectTo(bgObj, idx);
    });


    // Objects inside a multi-selection have group-relative coordinates. Dissolve it so
    // we can write absolute values; the selection is restored at the end.
    if (this.canvas.getActiveObject() instanceof ActiveSelection) {
      this.withSelectionSync(() => this.canvas.discardActiveObject());
    }

    const seen = new Set<string>();
    for (const el of page.elements) {
      seen.add(el.id);
      const existing = this.objects.get(el.id);
      if (!existing) {
        const obj = createFabricObject(el);
        this.objects.set(el.id, obj);
        this.ids.set(obj, el.id);
        this.canvas.add(obj);

        if (el.type === 'image' || el.type === 'svg' || el.type === 'document') {
          void createFabricObjectAsync(el).then((asyncObj) => {
            if (!this.objects.has(el.id)) return; // Object was deleted before load finished
            const currentObj = this.objects.get(el.id);
            if (currentObj) this.canvas.remove(currentObj);
            this.objects.set(el.id, asyncObj);
            this.ids.set(asyncObj, el.id);
            this.canvas.add(asyncObj);
            this.canvas.requestRenderAll();
          });
        }
      } else if (this.applied.get(el.id) !== el) {
        if (
          el.type === 'document' &&
          (this.applied.get(el.id) as DocumentElement | undefined)?.currentPageIndex !== el.currentPageIndex
        ) {
          void createFabricObjectAsync(el).then((asyncObj) => {
            if (!this.objects.has(el.id)) return;
            const currentObj = this.objects.get(el.id);
            if (currentObj) this.canvas.remove(currentObj);
            this.objects.set(el.id, asyncObj);
            this.ids.set(asyncObj, el.id);
            this.canvas.add(asyncObj);
            this.canvas.requestRenderAll();
          });
        } else {
          applyElement(existing, el);
        }
      }

      this.applied.set(el.id, el);
    }

    for (const [id, obj] of this.objects) {
      if (seen.has(id)) continue;
      this.canvas.remove(obj);
      this.objects.delete(id);
      this.applied.delete(id);
    }

    const bgOffset = this.pageCardObjects.length;
    page.elements.forEach((el, i) => {
      const obj = this.objects.get(el.id)!;
      const targetIndex = bgOffset + i;
      if (this.canvas.item(targetIndex) !== obj) this.canvas.moveObjectTo(obj, targetIndex);
    });

    this.syncSelectionToCanvas(true);
    this.canvas.requestRenderAll();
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

    const isDocWorkspace = ph > 1150;
    const targetHeight = isDocWorkspace ? 1080 : ph;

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

  isEditingText(): boolean {
    return !!(this.canvas.getActiveObject() as Textbox | undefined)?.isEditing;
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** The single mounted controller, for imperative calls from UI (zoom buttons, shortcuts). */
export const controllerRef: { current: CanvasController | null } = { current: null };
