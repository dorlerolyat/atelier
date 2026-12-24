import { describe, expect, it } from 'vitest';
import { DOC_VERSION, pageSheets, type Doc } from './doc';
import { migrateDoc, parseDoc } from './migrate';

function v1(height: number, names: string[] = [], elementHeight = 100): Doc {
  return {
    id: 'd',
    version: 1,
    title: 'Old',
    width: 1080,
    height,
    unit: 'px',
    createdAt: 1,
    updatedAt: 1,
    pages: [
      { id: 'p', background: '#fff', elements: names.map((name, i) => ({ id: `${i}`, name, h: elementHeight })) },
    ],
  } as unknown as Doc;
}

describe('migrating v1 designs', () => {
  it('stops slicing Stories and posters', () => {
    for (const height of [1920, 2304, 1620]) {
      const doc = migrateDoc(v1(height, ['Heading']));
      expect(doc.version).toBe(DOC_VERSION);
      expect(pageSheets(doc, doc.pages[0]!)).toEqual([{ top: 0, height }]);
    }
  });

  it('keeps imported text documents split into sheets', () => {
    const doc = v1(1080);
    doc.pages[0]!.height = 3 * 1080 + 2 * 40;
    doc.pages[0]!.elements = v1(0, ['Page 1 Text Frame', 'Page 2 Text Frame']).pages[0]!.elements;
    const next = migrateDoc(doc);
    expect(next.pages[0]!.flow).toEqual({ sheetHeight: 1080, gap: 40 });
    expect(pageSheets(next, next.pages[0]!).map((s) => s.top)).toEqual([0, 1120, 2240]);
  });

  it('uses the real sheet height of imported PDFs', () => {
    const doc = v1(1080);
    doc.pages[0]!.height = 2 * 792 + 40;
    doc.pages[0]!.elements = v1(0, ['PDF Page 1', 'PDF Page 2'], 792).pages[0]!.elements;
    expect(migrateDoc(doc).pages[0]!.flow).toEqual({ sheetHeight: 792, gap: 40 });
  });

  it('does not change its input', () => {
    const doc = v1(1920, ['Heading']);
    const before = structuredClone(doc);
    migrateDoc(doc);
    expect(doc).toEqual(before);
  });

  it('rejects files that are newer or not designs', () => {
    expect(() => parseDoc({ ...v1(100), version: 99 })).toThrow(/newer version/);
    for (const bad of [null, 3, {}, { id: 'x', pages: [] }, { ...v1(100), pages: [{}] }]) {
      expect(() => parseDoc(bad)).toThrow(/valid Atelier design/);
    }
  });
});
