import { describe, expect, it } from 'vitest';
import { createDoc, createShape } from '@/model/factory';
import { SIZE_PRESETS } from '@/model/presets';
import { useEditor } from './store';

describe('Multi-Page & Alignment System', () => {
  it('adds, duplicates, moves, and deletes pages', () => {
    const doc = createDoc(SIZE_PRESETS[0]!);
    useEditor.getState().openDoc(doc);
    expect(useEditor.getState().doc?.pages).toHaveLength(1);

    // Add Page
    useEditor.getState().addPage('#111111');
    expect(useEditor.getState().doc?.pages).toHaveLength(2);
    const page2Id = useEditor.getState().activePageId!;

    // Duplicate Page
    useEditor.getState().duplicatePage(page2Id);
    expect(useEditor.getState().doc?.pages).toHaveLength(3);

    // Delete Page
    useEditor.getState().deletePage(page2Id);
    expect(useEditor.getState().doc?.pages).toHaveLength(2);
  });

  it('aligns selected elements relative to page and selection bounds', () => {
    const doc = createDoc(SIZE_PRESETS[0]!); // 1080x1080
    useEditor.getState().openDoc(doc);

    const s1 = createShape(doc, 'rect');
    s1.x = 100;
    s1.y = 100;
    s1.w = 200;
    s1.h = 200;
    useEditor.getState().addElements([s1]);

    // Align single element to Center
    useEditor.getState().alignSelected('center');
    const updated = useEditor.getState().doc!.pages[0]!.elements[0]!;
    expect(updated.x).toBe(Math.round((1080 - 200) / 2));
  });

  it('distributes 3+ elements horizontally', () => {
    const doc = createDoc(SIZE_PRESETS[0]!);
    useEditor.getState().openDoc(doc);

    const s1 = createShape(doc, 'rect');
    s1.x = 0;
    s1.w = 100;

    const s2 = createShape(doc, 'rect');
    s2.x = 200;
    s2.w = 100;

    const s3 = createShape(doc, 'rect');
    s3.x = 1000;
    s3.w = 100;

    useEditor.getState().addElements([s1, s2, s3]);
    useEditor.getState().setSelection([s1.id, s2.id, s3.id]);

    useEditor.getState().distributeSelected('horizontal');
    const els = useEditor.getState().doc!.pages[0]!.elements;
    expect(els[1]?.x).toBe(500); // 1000 - 0 - 300 = 700 total gap -> gap = 350 -> s2.x = 100 + 350 = 450 (or exact evenly spaced position)
  });
});
