import { beforeEach, describe, expect, it } from 'vitest';
import { createDoc, createLine, createShape } from '@/model/factory';
import { activePage, useEditor, withGroupMembers } from './store';

const area = { width: 1000, height: 1000 };
const page = () => activePage(useEditor.getState())!;
const names = () => page().elements.map((e) => e.name);

describe('groups', () => {
  beforeEach(() => {
    useEditor.getState().openDoc(createDoc({ name: 'T', width: 1000, height: 1000, unit: 'px' }));
    const els = ['a', 'b', 'c', 'd'].map((name) => ({ ...createShape(area, 'rect'), id: name, name }));
    useEditor.getState().addElements(els);
  });

  it('gathers members at the topmost member and can be undone', () => {
    useEditor.getState().group(['a', 'c']);
    expect(names()).toEqual(['b', 'a', 'c', 'd']);
    expect(withGroupMembers(page(), ['a'])).toEqual(['a', 'c']);
    useEditor.getState().undo();
    expect(names()).toEqual(['a', 'b', 'c', 'd']);
    expect(withGroupMembers(page(), ['a'])).toEqual(['a']);
  });

  it('gives a duplicated group its own identity', () => {
    useEditor.getState().group(['a', 'b']);
    useEditor.getState().duplicate(['a', 'b']);
    const copies = page().elements.slice(-2);
    expect(copies[0]!.groupId).toBeTruthy();
    expect(copies[0]!.groupId).toBe(copies[1]!.groupId);
    expect(withGroupMembers(page(), ['a'])).toEqual(['a', 'b']);
  });

  it('ungroups', () => {
    useEditor.getState().group(['a', 'b']);
    useEditor.getState().ungroup(['a']);
    expect(page().elements.some((e) => e.groupId)).toBe(false);
  });
});

it('names lines by their ends', () => {
  expect(createLine(area).name).toBe('Line');
  expect(createLine(area, 'arrow').name).toBe('Arrow');
});
