import { activePage, useEditor } from '@/editor/store';

export function LayersPanel() {
  const page = useEditor(activePage);
  const selection = useEditor((s) => s.selection);
  const setSelection = useEditor((s) => s.setSelection);
  const updateElements = useEditor((s) => s.updateElements);
  const deleteElements = useEditor((s) => s.deleteElements);
  const arrange = useEditor((s) => s.arrange);

  if (!page) return null;

  // Elements rendered top-to-bottom in the panel (reverse of z-index array)
  const reversedElements = [...page.elements].reverse();

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-ink-800 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Layers</h3>
        <span className="text-xs text-ink-500">{page.elements.length} elements</span>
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
                    setSelection([el.id]);
                  }
                }}
                className={`flex items-center justify-between rounded-md px-3 py-2 text-xs transition cursor-pointer select-none ${
                  isSelected
                    ? 'bg-brand-600/20 text-white ring-1 ring-brand-500'
                    : 'bg-ink-900 text-ink-300 hover:bg-ink-800'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="font-mono text-[10px] text-ink-500">
                    {el.type === 'text'
                      ? 'T'
                      : el.type === 'image'
                        ? '🖼️'
                        : el.type === 'document'
                          ? '📄'
                          : el.type === 'svg'
                            ? '⭐'
                            : el.type === 'shape' && el.shape === 'rect'
                              ? '▮'
                              : el.type === 'shape' && el.shape === 'ellipse'
                                ? '●'
                                : '▲'}
                  </span>
                  <span className="truncate font-medium">{el.name}</span>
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
