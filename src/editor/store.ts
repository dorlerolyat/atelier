import { create } from 'zustand';
import { applyPatches, enablePatches, produceWithPatches, type Patch } from 'immer';
import type { Doc, Element, ElementId, ElementPatch, Page } from '@/model/doc';
import { cloneElement } from '@/model/factory';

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

export interface EditorState {
  doc: Doc | null;
  activePageId: string | null;
  selection: ElementId[];
  past: HistoryEntry[];
  future: HistoryEntry[];
  zoom: number;
  clipboard: Element[];

  openDoc: (doc: Doc) => void;
  closeDoc: () => void;
  /** Apply a mutation to the doc as one undoable step. */
  commit: (recipe: (doc: Doc, page: Page) => void, key?: string) => void;
  undo: () => void;
  redo: () => void;

  setTitle: (title: string) => void;
  setSelection: (ids: ElementId[]) => void;
  setZoom: (zoom: number) => void;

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
}

/** The page currently being edited. */
export function activePage(s: Pick<EditorState, 'doc' | 'activePageId'>): Page | null {
  return s.doc?.pages.find((p) => p.id === s.activePageId) ?? null;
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

  openDoc: (doc) => set({ doc, activePageId: doc.pages[0]?.id ?? null, selection: [], past: [], future: [] }),
  closeDoc: () => set({ doc: null, activePageId: null, selection: [], past: [], future: [] }),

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
    // updatedAt is bookkeeping, deliberately kept outside history.
    set({ doc: { ...next, updatedAt: now }, past: nextPast, future: [] });
  },

  undo: () => {
    const { doc, past, future, activePageId, selection } = get();
    const entry = past[past.length - 1];
    if (!doc || !entry) return;
    const next = applyPatches(doc, entry.inverse);
    set({
      doc: next,
      past: past.slice(0, -1),
      future: [...future, entry],
      selection: pruneSelection(next, activePageId, selection),
    });
  },

  redo: () => {
    const { doc, past, future, activePageId, selection } = get();
    const entry = future[future.length - 1];
    if (!doc || !entry) return;
    const next = applyPatches(doc, entry.patches);
    set({
      doc: next,
      past: [...past, { ...entry, key: undefined }],
      future: future.slice(0, -1),
      selection: pruneSelection(next, activePageId, selection),
    });
  },

  setTitle: (title) => get().commit((doc) => void (doc.title = title), 'title'),

  setSelection: (ids) => {
    const cur = get().selection;
    if (cur.length === ids.length && cur.every((id, i) => id === ids[i])) return;
    set({ selection: ids });
  },

  setZoom: (zoom) => set({ zoom }),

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
    const copies = page.elements.filter((e) => want.has(e.id)).map((e) => cloneElement(e));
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
    const copies = clipboard.map((e) => cloneElement(e));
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
}));
