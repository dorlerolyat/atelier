import { useState } from 'react';
import { useEditor, useInsertArea } from '@/editor/store';
import { createSvg } from '@/model/factory';

interface BUNDLED_ICON {
  id: string;
  name: string;
  category: 'General' | 'Commerce' | 'Badges' | 'Arrows';
  svg: string;
}

const BUNDLED_ICONS: BUNDLED_ICON[] = [
  {
    id: 'star',
    name: 'Star',
    category: 'General',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  },
  {
    id: 'heart',
    name: 'Heart',
    category: 'General',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l8.78-8.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  },
  {
    id: 'sparkles',
    name: 'Sparkles',
    category: 'Badges',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2z"/></svg>',
  },
  {
    id: 'shopping-bag',
    name: 'Shopping Bag',
    category: 'Commerce',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
  },
  {
    id: 'badge-check',
    name: 'Verified Badge',
    category: 'Badges',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 2.1 3.2-.4 1 3 3 1.3-.4 3.2 2.1 2.4-2.1 2.4.4 3.2-3 1.3-1 3-3.2-.4L12 22l-2.4-2.1-3.2.4-1-3-3-1.3.4-3.2L.7 12l2.1-2.4-.4-3.2 3-1.3 1-3 3.2.4L12 2zM10 15.5l6-6-1.4-1.4-4.6 4.6-2.6-2.6-1.4 1.4 4 4z"/></svg>',
  },
  {
    id: 'arrow-right',
    name: 'Arrow Right',
    category: 'Arrows',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
  },
  {
    id: 'shield-check',
    name: 'Shield Check',
    category: 'Badges',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
  },
  {
    id: 'flame',
    name: 'Flame',
    category: 'General',
    svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c0 0-4 4-4 8 0 2.2 1.8 4 4 4s4-1.8 4-4c0-4-4-8-4-8zm-6 9c0 0-2 2-2 4 0 3.3 2.7 6 6 6s6-2.7 6-6c0-2-2-4-2-4s-1 2-2 2-1-2-1-2-2 2-2 2-1-2-2-2z"/></svg>',
  },
];

export function IconsPanel() {
  const area = useInsertArea();
  const addElements = useEditor((s) => s.addElements);
  const [search, setSearch] = useState('');

  if (!area) return null;

  const filtered = BUNDLED_ICONS.filter(
    (icon) =>
      icon.name.toLowerCase().includes(search.toLowerCase()) ||
      icon.category.toLowerCase().includes(search.toLowerCase()),
  );

  const handleInsertIcon = (icon: BUNDLED_ICON) => {
    const el = createSvg(area, icon.svg, icon.name);
    addElements([el]);
  };

  return (
    <div className="p-4 space-y-4 overflow-y-auto max-h-full">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Vector Icons</h3>

      {/* Search Bar */}
      <input
        type="text"
        placeholder="Search icons..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded border border-ink-700 bg-ink-950 px-2.5 py-1 text-xs text-white placeholder-ink-500 focus:border-brand-500 focus:outline-none"
      />

      {/* Icons Grid */}
      <div className="grid grid-cols-3 gap-2">
        {filtered.map((icon) => (
          <button
            key={icon.id}
            onClick={() => handleInsertIcon(icon)}
            className="flex flex-col items-center justify-center rounded-lg bg-ink-950 p-3 ring-1 ring-ink-800 transition hover:bg-ink-900 hover:ring-brand-500"
          >
            <div
              className="size-7 text-brand-400 mb-1 flex items-center justify-center [&>svg]:size-full"
              dangerouslySetInnerHTML={{ __html: icon.svg }}
            />
            <span className="text-[10px] text-ink-400 truncate w-full text-center">{icon.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
