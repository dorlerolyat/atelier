import { useEffect } from 'react';
import { controllerRef } from './CanvasController';
import { activePage, useEditor } from './store';
import { insertArea } from '@/model/doc';
import { createShape, createText } from '@/model/factory';

export function useKeyboardShortcuts() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs or editing text on canvas
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (controllerRef.current?.isEditingText()) {
        return;
      }

      const isMod = e.ctrlKey || e.metaKey;
      const isShift = e.shiftKey;
      const key = e.key.toLowerCase();

      // Undo / Redo
      if (isMod && key === 'z') {
        e.preventDefault();
        if (isShift) {
          useEditor.getState().redo();
        } else {
          useEditor.getState().undo();
        }
        return;
      }

      if (isMod && key === 'y') {
        e.preventDefault();
        useEditor.getState().redo();
        return;
      }

      // Copy, cut and paste are handled as clipboard events (see clipboard.ts).

      if (isMod && key === 'g') {
        e.preventDefault();
        const { selection, group, ungroup } = useEditor.getState();
        if (isShift) ungroup(selection);
        else group(selection);
        return;
      }

      if (isMod && key === 'd') {
        e.preventDefault();
        const sel = useEditor.getState().selection;
        if (sel.length) useEditor.getState().duplicate(sel);
        return;
      }

      if (isMod && key === 'a') {
        e.preventDefault();
        useEditor.getState().selectAll();
        return;
      }

      // Delete
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        const sel = useEditor.getState().selection;
        if (sel.length) useEditor.getState().deleteElements(sel);
        return;
      }

      // Escape -> Deselect
      if (e.key === 'Escape' || e.key === 'Enter') {
        const { croppingId, setCropping } = useEditor.getState();
        if (croppingId) {
          setCropping(null);
          return;
        }
        if (e.key === 'Enter') return;
        useEditor.getState().setSelection([]);
        return;
      }

      // Shortcuts help modal (Shift + ?)
      if (e.key === '?' || (isShift && key === '/')) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('toggle-shortcuts-modal'));
        return;
      }

      // Layer Arrangement (Ctrl+[ / Ctrl+], Ctrl+Shift+[ / Ctrl+Shift+])
      if (isMod && e.key === ']') {
        e.preventDefault();
        const sel = useEditor.getState().selection;
        if (sel.length) {
          useEditor.getState().arrange(sel, isShift ? 'front' : 'forward');
        }
        return;
      }

      if (isMod && e.key === '[') {
        e.preventDefault();
        const sel = useEditor.getState().selection;
        if (sel.length) {
          useEditor.getState().arrange(sel, isShift ? 'back' : 'backward');
        }
        return;
      }

      // Insert Rectangle shape: 'R' key (when no modifier)
      if (!isMod && key === 'r') {
        e.preventDefault();
        const state = useEditor.getState();
        const page = activePage(state);
        if (state.doc && page) {
          const area = insertArea(state.doc, page);
          const rect = createShape(area, 'rect');
          state.addElements([rect]);
        }
        return;
      }

      // Insert Text: 'T' key (when no modifier)
      if (!isMod && key === 't') {
        e.preventDefault();
        const state = useEditor.getState();
        const page = activePage(state);
        if (state.doc && page) {
          const area = insertArea(state.doc, page);
          const textEl = createText(area, 'heading');
          state.addElements([textEl]);
        }
        return;
      }

      // Insert Circle: 'C' key (when no modifier)
      if (!isMod && key === 'c') {
        e.preventDefault();
        const state = useEditor.getState();
        const page = activePage(state);
        if (state.doc && page) {
          const area = insertArea(state.doc, page);
          const circle = createShape(area, 'ellipse');
          state.addElements([circle]);
        }
        return;
      }

      // Lock / Unlock: 'L' key
      if (key === 'l' && !isMod) {
        const state = useEditor.getState();
        const sel = state.selection;
        const page = activePage(state);
        if (sel.length > 0 && page) {
          e.preventDefault();
          const selectedObjs = page.elements.filter((e) => sel.includes(e.id));
          const allLocked = selectedObjs.every((e) => e.locked);
          const patches = Object.fromEntries(sel.map((id) => [id, { locked: !allLocked }]));
          state.updateElements(patches, 'lock');
          return;
        }
      }

      // Hide / Unhide: 'H' key (when element selected)
      if (key === 'h' && (!isMod || (isMod && isShift))) {
        const state = useEditor.getState();
        const sel = state.selection;
        const page = activePage(state);
        if (sel.length > 0 && page) {
          e.preventDefault();
          const selectedObjs = page.elements.filter((e) => sel.includes(e.id));
          const allHidden = selectedObjs.every((e) => e.hidden);
          const patches = Object.fromEntries(sel.map((id) => [id, { hidden: !allHidden }]));
          state.updateElements(patches, 'hide');
          return;
        }
      }

      // Arrow keys nudge
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        const sel = useEditor.getState().selection;
        if (!sel.length) return;
        e.preventDefault();
        const step = isShift ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;

        const patches: Record<string, { x?: number; y?: number }> = {};
        const state = useEditor.getState();
        const page = state.doc?.pages.find((p) => p.id === state.activePageId);
        if (!page) return;

        for (const id of sel) {
          const el = page.elements.find((e) => e.id === id);
          if (el && !el.locked) {
            patches[id] = { x: el.x + dx, y: el.y + dy };
          }
        }
        state.updateElements(patches, 'nudge');
        return;
      }

      // Zoom controls
      if (isMod && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        controllerRef.current?.zoomTo(useEditor.getState().zoom * 1.2);
        return;
      }

      if (isMod && e.key === '-') {
        e.preventDefault();
        controllerRef.current?.zoomTo(useEditor.getState().zoom / 1.2);
        return;
      }

      if (isMod && e.key === '0') {
        e.preventDefault();
        controllerRef.current?.fit();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
