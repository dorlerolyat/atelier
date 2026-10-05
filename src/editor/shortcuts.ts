import { useEffect } from 'react';
import { controllerRef } from './CanvasController';
import { useEditor } from './store';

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

      if (isMod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          useEditor.getState().redo();
        } else {
          useEditor.getState().undo();
        }
        return;
      }

      if (isMod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        useEditor.getState().redo();
        return;
      }

      if (isMod && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        const sel = useEditor.getState().selection;
        if (sel.length) useEditor.getState().copy(sel);
        return;
      }

      if (isMod && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        useEditor.getState().paste();
        return;
      }

      if (isMod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        const sel = useEditor.getState().selection;
        if (sel.length) useEditor.getState().duplicate(sel);
        return;
      }

      if (isMod && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        useEditor.getState().selectAll();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        const sel = useEditor.getState().selection;
        if (sel.length) useEditor.getState().deleteElements(sel);
        return;
      }

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        const sel = useEditor.getState().selection;
        if (!sel.length) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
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
