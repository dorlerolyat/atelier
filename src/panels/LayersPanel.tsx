import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Eye,
  EyeOff,
  FileText,
  Group,
  Image as ImageIcon,
  Lock,
  LockOpen,
  Minus,
  Pin,
  PinOff,
  Star,
  Trash2,
  Type,
} from 'lucide-react';
import { iconButton } from '@/components/styles';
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
          <h3 className="text-xs font-semibold text-white">Layers</h3>
          <span className="text-[11px] tabular-nums text-ink-400">{page.elements.length}</span>
        </div>

        <button
          type="button"
          aria-pressed={isLayersPinned}
          onClick={togglePinLayers}
          className={iconButton}
          title={isLayersPinned ? 'Unpin layers' : 'Pin layers to the right side'}
        >
          {isLayersPinned ? <PinOff size={14} /> : <Pin size={14} />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {reversedElements.length === 0 ? (
          <div className="p-4 text-center text-xs text-ink-500">Nothing on this page yet.</div>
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
                className={`group flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition cursor-pointer select-none ${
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
                    className={`p-1 transition hover:text-white focus-visible:opacity-100 ${el.hidden ? 'text-amber-300' : 'text-ink-400 opacity-0 group-hover:opacity-100'}`}
                  >
                    {el.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>

                  <button
                    title={el.locked ? 'Unlock layer' : 'Lock layer'}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateElements({ [el.id]: { locked: !el.locked } });
                    }}
                    className={`p-1 transition hover:text-white focus-visible:opacity-100 ${el.locked ? 'text-amber-300' : 'text-ink-400 opacity-0 group-hover:opacity-100'}`}
                  >
                    {el.locked ? <Lock size={13} /> : <LockOpen size={13} />}
                  </button>

                  <button
                    title="Delete layer"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteElements([el.id]);
                    }}
                    className="p-1 text-ink-400 opacity-0 transition hover:text-red-300 focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {selection.length > 0 && (
        <div className="flex justify-around border-t border-ink-800 p-1.5">
          {(
            [
              ['front', 'Bring to front', ArrowUpToLine],
              ['forward', 'Bring forward', ArrowUp],
              ['backward', 'Send backward', ArrowDown],
              ['back', 'Send to back', ArrowDownToLine],
            ] as const
          ).map(([op, label, Icon]) => (
            <button
              key={op}
              type="button"
              onClick={() => arrange(selection, op)}
              className={iconButton}
              title={label}
              aria-label={label}
            >
              <Icon size={15} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
