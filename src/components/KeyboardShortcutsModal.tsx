import { useEffect, useRef } from 'react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutCategory {
  title: string;
  items: { keys: string[]; description: string }[];
}

const SHORTCUT_CATEGORIES: ShortcutCategory[] = [
  {
    title: 'Rotation & Transformation',
    items: [
      { keys: ['Drag Rotate Handle'], description: 'Rotate with built-in 15° snapping & angle HUD' },
      { keys: ['Arrow Keys'], description: 'Nudge element position by 1px' },
      { keys: ['Shift', 'Arrow Keys'], description: 'Nudge element position by 10px' },
    ],
  },
  {
    title: 'Quick Creation Tools',
    items: [
      { keys: ['R'], description: 'Insert Rectangle shape' },
      { keys: ['T'], description: 'Insert Heading Text' },
      { keys: ['C'], description: 'Insert Circle / Ellipse shape' },
    ],
  },
  {
    title: 'Layer Arrangement & State',
    items: [
      { keys: ['Ctrl / ⌘', ']'], description: 'Bring Forward' },
      { keys: ['Ctrl / ⌘', '['], description: 'Send Backward' },
      { keys: ['Ctrl / ⌘', 'Shift', ']'], description: 'Bring to Front' },
      { keys: ['Ctrl / ⌘', 'Shift', '['], description: 'Send to Back' },
      { keys: ['L'], description: 'Lock / Unlock selected element' },
      { keys: ['H'], description: 'Hide / Unhide selected element' },
      { keys: ['Alt', 'Click'], description: 'Cycle / Deep-select overlapping layer' },
    ],
  },
  {
    title: 'Editing & Selection',
    items: [
      { keys: ['Ctrl / ⌘', 'Z'], description: 'Undo' },
      { keys: ['Ctrl / ⌘', 'Shift', 'Z'], description: 'Redo' },
      { keys: ['Ctrl / ⌘', 'C'], description: 'Copy' },
      { keys: ['Ctrl / ⌘', 'X'], description: 'Cut' },
      { keys: ['Ctrl / ⌘', 'V'], description: 'Paste elements, images or text' },
      { keys: ['Ctrl / ⌘', 'G'], description: 'Group' },
      { keys: ['Ctrl / ⌘', 'Shift', 'G'], description: 'Ungroup' },
      { keys: ['Double-click'], description: 'Crop an image, or pick one item in a group' },
      { keys: ['Ctrl / ⌘', 'D'], description: 'Duplicate selection' },
      { keys: ['Ctrl / ⌘', 'A'], description: 'Select all elements' },
      { keys: ['Delete'], description: 'Delete selected elements' },
      { keys: ['Esc'], description: 'Deselect all elements' },
    ],
  },
  {
    title: 'View & Navigation',
    items: [
      { keys: ['Ctrl / ⌘', '+'], description: 'Zoom In' },
      { keys: ['Ctrl / ⌘', '-'], description: 'Zoom Out' },
      { keys: ['Ctrl / ⌘', '0'], description: 'Fit Canvas to Screen' },
      { keys: ['Shift', '?'], description: 'Open Keyboard Shortcuts Help' },
    ],
  },
];

export function KeyboardShortcutsModal({ isOpen, onClose }: KeyboardShortcutsModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        ref={modalRef}
        className="w-full max-w-2xl rounded-2xl border border-ink-700 bg-ink-900 p-6 shadow-2xl space-y-5 text-ink-100 select-none max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-ink-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">⌨️</span>
            <h2 className="text-lg font-bold text-white">Keyboard Shortcuts & Workflows</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-800 hover:text-white transition"
          >
            ✕
          </button>
        </div>

        {/* Content list */}
        <div className="overflow-y-auto space-y-6 pr-2">
          {SHORTCUT_CATEGORIES.map((cat) => (
            <div key={cat.title}>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-brand-400">{cat.title}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {cat.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg border border-ink-800 bg-ink-950 px-3 py-2"
                  >
                    <span className="text-xs text-ink-300">{item.description}</span>
                    <div className="flex items-center gap-1">
                      {item.keys.map((k, kIdx) => (
                        <kbd
                          key={kIdx}
                          className="rounded border border-ink-700 bg-ink-800 px-1.5 py-0.5 text-[11px] font-semibold text-white shadow-sm"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-ink-800 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-ink-800 px-4 py-2 text-xs font-semibold text-white hover:bg-ink-700 transition"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
