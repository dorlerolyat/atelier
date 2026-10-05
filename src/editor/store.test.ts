import { describe, expect, it } from 'vitest';
import { createDoc, createShape } from '@/model/factory';
import { SIZE_PRESETS } from '@/model/presets';
import { useEditor } from './store';

describe('useEditor store', () => {
  it('opens a doc and adds elements', () => {
    const doc = createDoc(SIZE_PRESETS[0]!);
    useEditor.getState().openDoc(doc);
    expect(useEditor.getState().doc?.title).toBe('Untitled Instagram Post');

    const shape = createShape(doc, 'rect');
    useEditor.getState().addElements([shape]);

    expect(useEditor.getState().doc?.pages[0]?.elements).toHaveLength(1);
    expect(useEditor.getState().selection).toEqual([shape.id]);
  });

  it('supports undo and redo for element mutations', () => {
    const doc = createDoc(SIZE_PRESETS[0]!);
    useEditor.getState().openDoc(doc);

    const shape = createShape(doc, 'rect');
    useEditor.getState().addElements([shape]);
    expect(useEditor.getState().doc?.pages[0]?.elements).toHaveLength(1);

    useEditor.getState().undo();
    expect(useEditor.getState().doc?.pages[0]?.elements).toHaveLength(0);

    useEditor.getState().redo();
    expect(useEditor.getState().doc?.pages[0]?.elements).toHaveLength(1);
  });

  it('handles reordering and arrangement of elements', () => {
    const doc = createDoc(SIZE_PRESETS[0]!);
    useEditor.getState().openDoc(doc);

    const s1 = createShape(doc, 'rect');
    const s2 = createShape(doc, 'ellipse');
    useEditor.getState().addElements([s1, s2]);

    expect(useEditor.getState().doc?.pages[0]?.elements.map((e) => e.id)).toEqual([s1.id, s2.id]);

    useEditor.getState().arrange([s1.id], 'front');
    expect(useEditor.getState().doc?.pages[0]?.elements.map((e) => e.id)).toEqual([s2.id, s1.id]);
  });
});
