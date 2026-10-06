import { useEffect } from 'react';
import { controllerRef } from './CanvasController';
import { activePage, useEditor } from './store';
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

      // Copy / Paste / Duplicate / Select All
      if (isMod && key === 'c') {
        e.preventDefault();
        const sel = useEditor.getState().selection;
        if (sel.length) useEditor.getState().copy(sel);
        return;
      }

      if (isMod && key === 'v') {
        e.preventDefault();
        useEditor.getState().paste();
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
      if (e.key === 'Escape') {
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

      // Rotate / Rectangle: 'R' key
      if (!isMod && key === 'r') {
        e.preventDefault();
        const state = useEditor.getState();
        const sel = state.selection;
        const page = activePage(state);
        const doc = state.doc;

        if (sel.length > 0 && page) {
          // Rotate selected elements by +90° (or -90° with Shift)
          const patches: Record<string, { rotation: number }> = {};
          for (const id of sel) {
            const el = page.elements.find((e) => e.id === id);
            if (el && !el.locked) {
              const delta = isShift ? -90 : 90;
              const nextRotation = (el.rotation + delta + 360) % 360;
              patches[id] = { rotation: nextRotation };
            }
          }
          state.updateElements(patches, 'rotate');
        } else if (sel.length === 0 && doc) {
          // Insert a Rectangle shape when no element is selected
          const rect = createShape(doc, 'rect');
          state.addElements([rect]);
        }
        return;
      }

      // Insert Text: 'T' key (when no modifier)
      if (!isMod && key === 't') {
        e.preventDefault();
        const state = useEditor.getState();
        const doc = state.doc;
        if (doc) {
          const textEl = createText(doc, 'heading');
          state.addElements([textEl]);
        }
        return;
      }

      // Insert Circle: 'C' key (when no modifier)
      if (!isMod && key === 'c') {
        e.preventDefault();
        const state = useEditor.getState();
        const doc = state.doc;
        if (doc) {
          const circle = createShape(doc, 'ellipse');
          state.addElements([circle]);
        }
        return;
      }

      // Lock / Unlock: 'L' key
      if (key === 'l' && (!isMod || isMod)) {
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
