import { FileText, Group, Image as ImageIcon, Minus, Star, Type } from 'lucide-react';
import { ShapeGlyph } from '@/components/ShapeGlyph';
import type { Element } from '@/model/doc';
import { activePage, useEditor, withGroupMembers } from '@/editor/store';

function LayerGlyph({ el }: { el: Element }) {
  if (el.type === 'shape') return <ShapeGlyph shape={el.shape} className="size-3 shrink-0 text-ink-400" />;
  const Icon = { text: Type, image: ImageIcon, svg: Star, line: Minus, document: FileText }[el.type];
  return <Icon size={13} className="shrink-0 text-ink-400" />;
}

export function LayersPanel() {
  const page = useEditor(activePage);
  const selection = useEditor((s) => s.selection);
  const setSelection = useEditor((s) => s.setSelection);
  const updateElements = useEditor((s) => s.updateElements);
  const deleteElements = useEditor((s) => s.deleteElements);
  const arrange = useEditor((s) => s.arrange);
  const isLayersPinned = useEditor((s) => s.isLayersPinned);
  const togglePinLayers = useEditor((s) => s.togglePinLayers);

  if (!page) return null;

  // Elements rendered top-to-bottom in the panel (reverse of z-index array)
  const reversedElements = [...page.elements].reverse();

  return (
    <div className="flex flex-col h-full select-none">
      <div className="p-3 border-b border-ink-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">Layers</h3>
          <span className="text-[10px] text-ink-500 font-semibold">({page.elements.length})</span>
        </div>

        <button
          type="button"
          onClick={togglePinLayers}
          className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold transition ${
            isLayersPinned
              ? 'bg-brand-600/30 text-brand-300 border border-brand-500/50'
              : 'bg-ink-800 text-ink-400 hover:text-white hover:bg-ink-700'
          }`}
          title={isLayersPinned ? 'Unpin Layers Panel' : 'Pin Layers Panel to Side'}
        >
          <span>{isLayersPinned ? '📍 Pinned' : '📌 Pin'}</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {reversedElements.length === 0 ? (
          <div className="p-4 text-center text-xs text-ink-500">No elements on page.</div>
        ) : (
          reversedElements.map((el) => {
            const isSelected = selection.includes(el.id);
            return (
              <div
                key={el.id}
                onClick={(e) => {
                  if (e.shiftKey) {
                    setSelection(isSelected ? selection.filter((id) => id !== el.id) : [...selection, el.id]);
                  } else {
                    setSelection(withGroupMembers(page, [el.id]));
                  }
                }}
                className={`flex items-center justify-between rounded-md px-3 py-2 text-xs transition cursor-pointer select-none ${
                  isSelected
                    ? 'bg-brand-600/20 text-white ring-1 ring-brand-500'
                    : 'bg-ink-900 text-ink-300 hover:bg-ink-800'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <LayerGlyph el={el} />
                  <span className="truncate font-medium">{el.name}</span>
                  {el.groupId && <Group size={12} className="shrink-0 text-ink-400" aria-label="In a group" />}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    title={el.hidden ? 'Show layer' : 'Hide layer'}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateElements({ [el.id]: { hidden: !el.hidden } });
                    }}
                    className="p-1 hover:text-white text-ink-500"
                  >
                    {el.hidden ? '🙈' : '👁️'}
                  </button>

                  <button
                    title={el.locked ? 'Unlock layer' : 'Lock layer'}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateElements({ [el.id]: { locked: !el.locked } });
                    }}
                    className="p-1 hover:text-white text-ink-500"
                  >
                    {el.locked ? '🔒' : '🔓'}
                  </button>

                  <button
                    title="Delete layer"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteElements([el.id]);
                    }}
                    className="p-1 hover:text-red-400 text-ink-500"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {selection.length > 0 && (
        <div className="p-2 border-t border-ink-800 grid grid-cols-4 gap-1 text-[11px]">
          <button
            onClick={() => arrange(selection, 'front')}
            className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center"
            title="Bring to Front"
          >
            Top
          </button>
          <button
            onClick={() => arrange(selection, 'forward')}
            className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center"
            title="Bring Forward"
          >
            Up
          </button>
          <button
            onClick={() => arrange(selection, 'backward')}
            className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center"
            title="Send Backward"
          >
            Down
          </button>
          <button
            onClick={() => arrange(selection, 'back')}
            className="rounded bg-ink-800 py-1 hover:bg-ink-700 text-center"
            title="Send to Back"
          >
            Bottom
          </button>
        </div>
      )}
    </div>
  );
}
