import { useEffect } from 'react';
import { notifyError } from '@/platform/notify';
import { controllerRef } from './CanvasController';
import { imageFiles, insertImageFiles, insertPlainText } from './insert';
import { activePage, useEditor } from './store';

/** Marks clipboard contents as ours, so pasting something newer from another app wins. */
const MARKER = 'application/x-atelier';

/** The text we last copied. Some browsers drop the marker, so this recognizes our copy without it. */
let copiedText: string | null = null;

function isTyping(target: EventTarget | null): boolean {
  if (controllerRef.current?.isEditingText()) return true;
  const el = target instanceof HTMLElement ? target : null;
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
}

function onCopy(e: ClipboardEvent): void {
  if (isTyping(e.target) || !e.clipboardData) return;
  const state = useEditor.getState();
  if (!state.selection.length) return;
  state.copy(state.selection);
  const texts = (activePage(state)?.elements ?? []).flatMap((el) =>
    el.type === 'text' && state.selection.includes(el.id) ? [el.text] : [],
  );
  copiedText = texts.join('\n\n');
  e.clipboardData.setData(MARKER, '1');
  e.clipboardData.setData('text/plain', copiedText);
  e.preventDefault();
  if (e.type === 'cut') state.deleteElements(state.selection);
}

function onPaste(e: ClipboardEvent): void {
  if (isTyping(e.target) || !e.clipboardData) return;
  e.preventDefault();
  const files = imageFiles(e.clipboardData);
  const state = useEditor.getState();
  const text = e.clipboardData.getData('text/plain');
  // Windows may hand back text with different line endings.
  const ours = e.clipboardData.types.includes(MARKER) || (!files.length && text.replace(/\r\n/g, '\n') === copiedText);
  if (ours && state.clipboard.length) state.paste();
  else if (files.length) insertImageFiles(files).catch(notifyError);
  else insertPlainText(text);
}

/** Copy from menus, through the same path as the keyboard shortcut. */
export function copySelection(): void {
  if (!document.execCommand('copy')) useEditor.getState().copy(useEditor.getState().selection);
}

export function useClipboard(): void {
  useEffect(() => {
    // A file dropped beside the canvas must not make the browser leave the editor.
    const blockDrop = (e: DragEvent) => e.preventDefault();
    document.addEventListener('copy', onCopy);
    document.addEventListener('cut', onCopy);
    document.addEventListener('paste', onPaste);
    window.addEventListener('dragover', blockDrop);
    window.addEventListener('drop', blockDrop);
    return () => {
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('cut', onCopy);
      document.removeEventListener('paste', onPaste);
      window.removeEventListener('dragover', blockDrop);
      window.removeEventListener('drop', blockDrop);
    };
  }, []);
}
