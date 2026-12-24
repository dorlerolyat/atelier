import { describe, expect, it } from 'vitest';
import { createDoc, createShape } from '@/model/factory';
import { SIZE_PRESETS } from '@/model/presets';
import { useEditor } from './store';

describe('pages with their own size', () => {
  it('aligns to the current page, not the document', () => {
    const doc = createDoc(SIZE_PRESETS[0]!); // 1080 square
    useEditor.getState().openDoc(doc);
    useEditor.getState().addPage('#ffffff', 1920, 1080);
    const shape = createShape(doc, 'rect');
    useEditor.getState().addElements([shape]);
    useEditor.getState().alignSelected('right');
    const s = useEditor.getState();
    const el = s.doc!.pages[1]!.elements[0]!;
    expect(el.x + el.w).toBe(1920);
  });
});
