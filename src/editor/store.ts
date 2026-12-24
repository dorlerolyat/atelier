import { useMemo } from 'react';
import { create } from 'zustand';
import { applyPatches, enablePatches, produce, produceWithPatches, type Patch } from 'immer';
import {
  insertArea,
  pageSize,
  type Size,
  type Doc,
  type Element,
  type ElementId,
  type ElementPatch,
  type GradientStyle,
  type Page,
} from '@/model/doc';
import { cloneElements, newId } from '@/model/factory';
import { saveDocToDB } from '@/platform/db';

enablePatches();

interface HistoryEntry {
  patches: Patch[];
  inverse: Patch[];
  /** Consecutive commits with the same key within COALESCE_MS merge into one undo step. */
  key?: string;
  at: number;
}

const HISTORY_LIMIT = 200;
const COALESCE_MS = 600;
/** Docs can hold large base64 images, so batch rapid edits into one IndexedDB write. */
const SAVE_DEBOUNCE_MS = 500;

let pendingSave: Doc | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleSave(doc: Doc): void {
  pendingSave = doc;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, SAVE_DEBOUNCE_MS);
}

/** Write any pending doc to IndexedDB immediately. */
export function flushSave(): void {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
  if (!pendingSave) return;
  const doc = pendingSave;
  pendingSave = null;
  void saveDocToDB(doc);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSave();
  });
}

export interface EditorState {
  doc: Doc | null;
  activePageId: string | null;
  selection: ElementId[];
  past: HistoryEntry[];
  future: HistoryEntry[];
  zoom: number;
  clipboard: Element[];
  isLayersPinned: boolean;

  openDoc: (doc: Doc) => void;
  closeDoc: () => void;
  /** Apply a mutation to the doc as one undoable step. */
  commit: (recipe: (doc: Doc, page: Page) => void, key?: string) => void;
  undo: () => void;
  redo: () => void;

  setTitle: (title: string) => void;
  setSelection: (ids: ElementId[]) => void;
  setZoom: (zoom: number) => void;
  /** Record measured text heights. Layout bookkeeping, so it isn't an undo step. */
  syncTextHeights: (heights: Record<ElementId, number>) => void;
  togglePinLayers: () => void;

  addElements: (els: Element[], select?: boolean) => void;
  updateElements: (patches: Record<ElementId, ElementPatch>, key?: string) => void;
  updateSelected: (patch: ElementPatch, key?: string) => void;
  deleteElements: (ids: ElementId[]) => void;
  duplicate: (ids: ElementId[]) => void;
  copy: (ids: ElementId[]) => void;
  paste: () => void;
  /** Move one element to an absolute z-index (0 = bottom). */
  moveTo: (id: ElementId, index: number) => void;
  arrange: (ids: ElementId[], op: 'forward' | 'backward' | 'front' | 'back') => void;
  selectAll: () => void;
  /** Picture being repositioned inside its frame, if any. */
  croppingId: ElementId | null;
  setCropping: (id: ElementId | null) => void;
  group: (ids: ElementId[]) => void;
  ungroup: (ids: ElementId[]) => void;

  // Page management
  setActivePage: (pageId: string) => void;
  addPage: (background?: string, width?: number, height?: number, name?: string) => void;
  resizePage: (pageId: string, width: number, height: number, applyToAll?: boolean) => void;
  duplicatePage: (pageId: string) => void;
  deletePage: (pageId: string) => void;
  movePage: (pageId: string, direction: 'up' | 'down') => void;
  setPageBackground: (color: string, gradient?: GradientStyle | null) => void;

  // Alignment & Distribution
  alignSelected: (op: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  distributeSelected: (axis: 'horizontal' | 'vertical') => void;
}

/** The page currently being edited. */
export function activePage(s: Pick<EditorState, 'doc' | 'activePageId'>): Page | null {
  return s.doc?.pages.find((p) => p.id === s.activePageId) ?? null;
}

/** Size of the area new elements should be centered in, for the current page. */
export function useInsertArea(): Size | null {
  const doc = useEditor((s) => s.doc);
  const page = useEditor(activePage);
  return useMemo(() => (doc && page ? insertArea(doc, page) : null), [doc, page]);
}

/** Add every other member of the groups these elements belong to. */
export function withGroupMembers(page: Page, ids: ElementId[]): ElementId[] {
  const chosen = new Set(ids);
  const groups = new Set(page.elements.flatMap((e) => (chosen.has(e.id) && e.groupId ? [e.groupId] : [])));
  if (!groups.size) return ids;
  return page.elements.filter((e) => chosen.has(e.id) || (e.groupId && groups.has(e.groupId))).map((e) => e.id);
}

export function selectedElements(s: EditorState): Element[] {
  const page = activePage(s);
  if (!page) return [];
  const ids = new Set(s.selection);
  return page.elements.filter((e) => ids.has(e.id));
}

function pruneSelection(doc: Doc | null, pageId: string | null, selection: ElementId[]): ElementId[] {
  const page = doc?.pages.find((p) => p.id === pageId);
  if (!page) return [];
  const ids = new Set(page.elements.map((e) => e.id));
  const next = selection.filter((id) => ids.has(id));
  return next.length === selection.length ? selection : next;
}

export const useEditor = create<EditorState>()((set, get) => ({
  doc: null,
  activePageId: null,
  selection: [],
  past: [],
  future: [],
  zoom: 1,
  clipboard: [],
  croppingId: null,

  openDoc: (doc) => {
    flushSave();
    set({ doc, activePageId: doc.pages[0]?.id ?? null, selection: [], past: [], future: [], croppingId: null });
    void saveDocToDB(doc);
  },
  closeDoc: () => {
    flushSave();
    set({ doc: null, activePageId: null, selection: [], past: [], future: [] });
  },

  commit: (recipe, key) => {
    const { doc, activePageId, past } = get();
    if (!doc) return;
    const [next, patches, inverse] = produceWithPatches(doc, (draft) => {
      const page = draft.pages.find((p) => p.id === activePageId);
      if (page) recipe(draft, page);
    });
    if (!patches.length) return;
    const now = Date.now();
    const last = past[past.length - 1];
    let nextPast: HistoryEntry[];
    if (key && last?.key === key && now - last.at < COALESCE_MS) {
      nextPast = [
        ...past.slice(0, -1),
        { patches: [...last.patches, ...patches], inverse: [...inverse, ...last.inverse], key, at: now },
      ];
    } else {
      nextPast = [...past, { patches, inverse, key, at: now }].slice(-HISTORY_LIMIT);
    }
    const updatedDoc = { ...next, updatedAt: now };
    const nextActivePageId = updatedDoc.pages.some((p) => p.id === activePageId)
      ? activePageId
      : (updatedDoc.pages[0]?.id ?? null);
    set({ doc: updatedDoc, activePageId: nextActivePageId, past: nextPast, future: [] });
    scheduleSave(updatedDoc);
  },

  undo: () => {
    const { doc, past, future, activePageId, selection } = get();
    const entry = past[past.length - 1];
    if (!doc || !entry) return;
    const next = applyPatches(doc, entry.inverse);
    const nextActivePageId = next.pages.some((p) => p.id === activePageId) ? activePageId : (next.pages[0]?.id ?? null);
    set({
      doc: next,
      activePageId: nextActivePageId,
      past: past.slice(0, -1),
      future: [...future, entry],
      selection: pruneSelection(next, nextActivePageId, selection),
    });
    scheduleSave(next);
  },

  redo: () => {
    const { doc, past, future, activePageId, selection } = get();
    const entry = future[future.length - 1];
    if (!doc || !entry) return;
    const next = applyPatches(doc, entry.patches);
    const nextActivePageId = next.pages.some((p) => p.id === activePageId) ? activePageId : (next.pages[0]?.id ?? null);
    set({
      doc: next,
      activePageId: nextActivePageId,
      past: [...past, { ...entry, key: undefined }],
      future: future.slice(0, -1),
      selection: pruneSelection(next, nextActivePageId, selection),
    });
    scheduleSave(next);
  },

  setTitle: (title) => get().commit((doc) => void (doc.title = title), 'title'),

  setSelection: (ids) => {
    const cur = get().selection;
    if (cur.length === ids.length && cur.every((id, i) => id === ids[i])) return;
    set({ selection: ids });
    const { croppingId } = get();
    if (croppingId && (ids.length !== 1 || ids[0] !== croppingId)) set({ croppingId: null });
  },

  setCropping: (id) => {
    if (id) get().setSelection([id]);
    set({ croppingId: id });
  },

  setZoom: (zoom) => set({ zoom }),

  syncTextHeights: (heights) => {
    const { doc } = get();
    if (!doc) return;
    const next = produce(doc, (draft) => {
      for (const page of draft.pages) {
        for (const el of page.elements) if (el.type === 'text' && heights[el.id]) el.h = heights[el.id]!;
      }
    });
    if (next !== doc) set({ doc: next });
  },

  addElements: (els, select = true) => {
    get().commit((_, page) => void page.elements.push(...structuredClone(els)));
    if (select) set({ selection: els.map((e) => e.id) });
  },

  updateElements: (patches, key) =>
    get().commit((_, page) => {
      for (const el of page.elements) {
        const p = patches[el.id];
        if (p) Object.assign(el, p);
      }
    }, key),

  updateSelected: (patch, key) => {
    const ids = get().selection;
    if (!ids.length) return;
    get().updateElements(Object.fromEntries(ids.map((id) => [id, patch])), key);
  },

  deleteElements: (ids) => {
    if (!ids.length) return;
    const drop = new Set(ids);
    get().commit((_, page) => {
      page.elements = page.elements.filter((e) => !drop.has(e.id) || e.locked);
    });
    set((s) => ({ selection: pruneSelection(s.doc, s.activePageId, s.selection) }));
  },

  duplicate: (ids) => {
    const page = activePage(get());
    if (!page || !ids.length) return;
    const want = new Set(ids);
    const copies = cloneElements(page.elements.filter((e) => want.has(e.id)));
    get().addElements(copies);
  },

  copy: (ids) => {
    const page = activePage(get());
    if (!page) return;
    const want = new Set(ids);
    set({ clipboard: structuredClone(page.elements.filter((e) => want.has(e.id))) });
  },

  paste: () => {
    const { clipboard } = get();
    if (!clipboard.length) return;
    const copies = cloneElements(clipboard);
    get().addElements(copies);
    // Next paste cascades further from the original.
    set({ clipboard: copies });
  },

  moveTo: (id, index) =>
    get().commit((_, page) => {
      const from = page.elements.findIndex((e) => e.id === id);
      if (from < 0) return;
      const clamped = Math.max(0, Math.min(page.elements.length - 1, index));
      if (from === clamped) return;
      const [el] = page.elements.splice(from, 1);
      page.elements.splice(clamped, 0, el!);
    }),

  arrange: (ids, op) =>
    get().commit((_, page) => {
      const want = new Set(ids);
      const els = page.elements;
      if (op === 'front' || op === 'back') {
        const picked = els.filter((e) => want.has(e.id));
        const rest = els.filter((e) => !want.has(e.id));
        page.elements = op === 'front' ? [...rest, ...picked] : [...picked, ...rest];
        return;
      }
      // Step each selected element one slot, iterating so neighbours in the selection don't swap with each other.
      if (op === 'forward') {
        for (let i = els.length - 2; i >= 0; i--) {
          if (want.has(els[i]!.id) && !want.has(els[i + 1]!.id)) [els[i], els[i + 1]] = [els[i + 1]!, els[i]!];
        }
      } else {
        for (let i = 1; i < els.length; i++) {
          if (want.has(els[i]!.id) && !want.has(els[i - 1]!.id)) [els[i], els[i - 1]] = [els[i - 1]!, els[i]!];
        }
      }
    }),

  selectAll: () => {
    const page = activePage(get());
    if (page) get().setSelection(page.elements.filter((e) => !e.hidden).map((e) => e.id));
  },

  group: (ids) => {
    if (ids.length < 2) return;
    const want = new Set(ids);
    const groupId = newId();
    get().commit((_, page) => {
      // A group sits together in the stack, where its topmost member was.
      const members = page.elements.filter((e) => want.has(e.id));
      const top = page.elements.indexOf(members[members.length - 1]!);
      const below = page.elements.slice(0, top).filter((e) => !want.has(e.id));
      const above = page.elements.slice(top + 1);
      for (const el of members) el.groupId = groupId;
      page.elements = [...below, ...members, ...above];
    });
  },

  ungroup: (ids) => {
    const want = new Set(ids);
    get().commit((_, page) => {
      const groups = new Set(page.elements.filter((e) => want.has(e.id)).map((e) => e.groupId));
      for (const el of page.elements) if (el.groupId && groups.has(el.groupId)) delete el.groupId;
    });
  },

  // Page management
  setActivePage: (pageId) => {
    const doc = get().doc;
    if (doc?.pages.some((p) => p.id === pageId)) {
      set({ activePageId: pageId, selection: [] });
    }
  },

  addPage: (background = '#ffffff', width?: number, height?: number, name?: string) => {
    const pid = newId();
    get().commit((doc) => {
      doc.pages.push({
        id: pid,
        background,
        width: width ?? doc.width,
        height: height ?? doc.height,
        name,
        elements: [],
      });
    });
    set({ activePageId: pid, selection: [] });
  },

  duplicatePage: (pageId) => {
    const doc = get().doc;
    const srcPage = doc?.pages.find((p) => p.id === pageId);
    if (!srcPage) return;
    const newPid = newId();
    const copy: Page = {
      id: newPid,
      background: srcPage.background,
      width: srcPage.width,
      height: srcPage.height,
      flow: srcPage.flow,
      name: srcPage.name ? `${srcPage.name} (Copy)` : undefined,
      gradient: srcPage.gradient,
      elements: cloneElements(srcPage.elements, 0),
    };
    get().commit((docDraft) => {
      const idx = docDraft.pages.findIndex((p) => p.id === pageId);
      docDraft.pages.splice(idx + 1, 0, copy);
    });
    set({ activePageId: newPid, selection: [] });
  },

  deletePage: (pageId) => {
    const doc = get().doc;
    if (!doc || doc.pages.length <= 1) return;
    const idx = doc.pages.findIndex((p) => p.id === pageId);
    if (idx < 0) return;
    const nextActive = doc.pages[idx === 0 ? 1 : idx - 1]!.id;
    get().commit((docDraft) => {
      docDraft.pages = docDraft.pages.filter((p) => p.id !== pageId);
    });
    set({ activePageId: nextActive, selection: [] });
  },

  movePage: (pageId, direction) => {
    get().commit((docDraft) => {
      const idx = docDraft.pages.findIndex((p) => p.id === pageId);
      if (idx < 0) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= docDraft.pages.length) return;
      const [p] = docDraft.pages.splice(idx, 1);
      docDraft.pages.splice(targetIdx, 0, p!);
    });
  },

  setPageBackground: (color, gradient = null) => {
    get().commit((_, page) => {
      page.background = color;
      page.gradient = gradient;
    }, 'page-background');
  },

  resizePage: (pageId, width, height, applyToAll = false) => {
    get().commit((docDraft) => {
      if (applyToAll) {
        docDraft.width = width;
        docDraft.height = height;
        for (const p of docDraft.pages) {
          p.width = width;
          p.height = height;
          delete p.flow;
        }
      } else {
        const page = docDraft.pages.find((p) => p.id === pageId);
        if (page) {
          page.width = width;
          page.height = height;
          delete page.flow;
        }
      }
    });
  },

  isLayersPinned: false,
  togglePinLayers: () => set((s) => ({ isLayersPinned: !s.isLayersPinned })),

  // Alignment & Distribution
  alignSelected: (op) => {
    const { doc, selection } = get();
    const page = activePage(get());
    if (!doc || !page || !selection.length) return;

    const patches: Record<ElementId, ElementPatch> = {};
    const selected = page.elements.filter((e) => selection.includes(e.id) && !e.locked);
    if (!selected.length) return;

    if (selected.length === 1) {
      // Align single element relative to PAGE
      const el = selected[0]!;
      const { width, height } = pageSize(doc, page);
      let x = el.x;
      let y = el.y;
      if (op === 'left') x = 0;
      if (op === 'center') x = Math.round((width - el.w) / 2);
      if (op === 'right') x = width - el.w;
      if (op === 'top') y = 0;
      if (op === 'middle') y = Math.round((height - el.h) / 2);
      if (op === 'bottom') y = height - el.h;
      patches[el.id] = { x, y };
    } else {
      // Align multiple elements relative to SELECTION BOUNDS
      const minX = Math.min(...selected.map((e) => e.x));
      const maxX = Math.max(...selected.map((e) => e.x + e.w));
      const minY = Math.min(...selected.map((e) => e.y));
      const maxY = Math.max(...selected.map((e) => e.y + e.h));
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;

      for (const el of selected) {
        let x = el.x;
        let y = el.y;
        if (op === 'left') x = minX;
        if (op === 'center') x = Math.round(centerX - el.w / 2);
        if (op === 'right') x = maxX - el.w;
        if (op === 'top') y = minY;
        if (op === 'middle') y = Math.round(centerY - el.h / 2);
        if (op === 'bottom') y = maxY - el.h;
        patches[el.id] = { x, y };
      }
    }

    get().updateElements(patches, 'align');
  },

  distributeSelected: (axis) => {
    const page = activePage(get());
    const selection = get().selection;
    if (!page || selection.length < 3) return;

    const selected = page.elements.filter((e) => selection.includes(e.id) && !e.locked);
    if (selected.length < 3) return;

    const patches: Record<ElementId, ElementPatch> = {};

    if (axis === 'horizontal') {
      const sorted = [...selected].sort((a, b) => a.x - b.x);
      const minX = sorted[0]!.x;
      const lastEl = sorted[sorted.length - 1]!;
      const maxX = lastEl.x + lastEl.w;
      const totalElementsWidth = sorted.reduce((sum, e) => sum + e.w, 0);
      const totalGap = maxX - minX - totalElementsWidth;
      const gap = totalGap / (sorted.length - 1);

      let currentX = minX;
      for (const el of sorted) {
        patches[el.id] = { x: Math.round(currentX) };
        currentX += el.w + gap;
      }
    } else {
      const sorted = [...selected].sort((a, b) => a.y - b.y);
      const minY = sorted[0]!.y;
      const lastEl = sorted[sorted.length - 1]!;
      const maxY = lastEl.y + lastEl.h;
      const totalElementsHeight = sorted.reduce((sum, e) => sum + e.h, 0);
      const totalGap = maxY - minY - totalElementsHeight;
      const gap = totalGap / (sorted.length - 1);

      let currentY = minY;
      for (const el of sorted) {
        patches[el.id] = { y: Math.round(currentY) };
        currentY += el.h + gap;
      }
    }

    get().updateElements(patches, 'distribute');
  },
}));
