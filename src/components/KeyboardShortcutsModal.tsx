import { Dialog } from './Dialog';

interface ShortcutCategory {
  title: string;
  items: { keys: string[]; description: string }[];
}

const SHORTCUT_CATEGORIES: ShortcutCategory[] = [
  {
    title: 'Move and rotate',
    items: [
      { keys: ['Drag the round handle'], description: 'Rotate, snapping every 15°' },
      { keys: ['Arrow keys'], description: 'Move by 1 pixel' },
      { keys: ['Shift', 'Arrow keys'], description: 'Move by 10 pixels' },
    ],
  },
  {
    title: 'Add things',
    items: [
      { keys: ['R'], description: 'Rectangle' },
      { keys: ['T'], description: 'Heading' },
      { keys: ['C'], description: 'Circle' },
    ],
  },
  {
    title: 'Layers',
    items: [
      { keys: ['Ctrl / ⌘', ']'], description: 'Bring forward' },
      { keys: ['Ctrl / ⌘', '['], description: 'Send backward' },
      { keys: ['Ctrl / ⌘', 'Shift', ']'], description: 'Bring to front' },
      { keys: ['Ctrl / ⌘', 'Shift', '['], description: 'Send to back' },
      { keys: ['L'], description: 'Lock or unlock' },
      { keys: ['H'], description: 'Hide or show' },
      { keys: ['Alt', 'Click'], description: 'Pick what is underneath' },
    ],
  },
  {
    title: 'Edit and select',
    items: [
      { keys: ['Ctrl / ⌘', 'Z'], description: 'Undo' },
      { keys: ['Ctrl / ⌘', 'Shift', 'Z'], description: 'Redo' },
      { keys: ['Ctrl / ⌘', 'C'], description: 'Copy' },
      { keys: ['Ctrl / ⌘', 'X'], description: 'Cut' },
      { keys: ['Ctrl / ⌘', 'V'], description: 'Paste' },
      { keys: ['Ctrl / ⌘', 'G'], description: 'Group' },
      { keys: ['Ctrl / ⌘', 'Shift', 'G'], description: 'Ungroup' },
      { keys: ['Double-click'], description: 'Crop an image, or pick one item in a group' },
      { keys: ['Ctrl / ⌘', 'D'], description: 'Duplicate' },
      { keys: ['Ctrl / ⌘', 'A'], description: 'Select everything' },
      { keys: ['Delete'], description: 'Delete' },
      { keys: ['Esc'], description: 'Select nothing' },
    ],
  },
  {
    title: 'View',
    items: [
      { keys: ['Ctrl / ⌘', '+'], description: 'Zoom in' },
      { keys: ['Ctrl / ⌘', '-'], description: 'Zoom out' },
      { keys: ['Ctrl / ⌘', '0'], description: 'Fit the page to the window' },
      { keys: ['Shift', '?'], description: 'Show this list' },
    ],
  },
];

export function KeyboardShortcutsModal({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Keyboard shortcuts" onClose={onClose} className="w-full max-w-3xl">
      <div className="columns-1 gap-8 text-xs md:columns-2">
        {SHORTCUT_CATEGORIES.map((cat) => (
          <section key={cat.title} className="mb-6 break-inside-avoid">
            <h3 className="mb-1.5 font-semibold text-white">{cat.title}</h3>
            <dl>
              {cat.items.map((item) => (
                <div key={item.description} className="flex justify-between gap-4 border-t border-ink-800 py-1.5">
                  <dt className="text-ink-300">{item.description}</dt>
                  <dd className="flex shrink-0 gap-1">
                    {item.keys.map((k) => (
                      <kbd key={k} className="rounded border border-ink-700 bg-ink-800 px-1.5 font-sans text-[11px]">
                        {k}
                      </kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
