import { useState } from 'react';
import {
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Palette,
  PinOff,
  Shapes,
  Star,
  Type,
  type LucideIcon,
} from 'lucide-react';
import { quietButton } from '@/components/styles';
import { useEditor } from '@/editor/store';
import { BrandPanel } from './BrandPanel';
import { ElementsPanel } from './ElementsPanel';
import { IconsPanel } from './IconsPanel';
import { LayersPanel } from './LayersPanel';
import { TemplatesPanel } from './TemplatesPanel';
import { TextPanel } from './TextPanel';
import { UploadsPanel } from './UploadsPanel';

const TABS = {
  templates: { label: 'Templates', icon: LayoutTemplate, Panel: TemplatesPanel },
  elements: { label: 'Elements', icon: Shapes, Panel: ElementsPanel },
  text: { label: 'Text', icon: Type, Panel: TextPanel },
  uploads: { label: 'Uploads', icon: ImageIcon, Panel: UploadsPanel },
  icons: { label: 'Icons', icon: Star, Panel: IconsPanel },
  brand: { label: 'Brand', icon: Palette, Panel: BrandPanel },
  layers: { label: 'Layers', icon: Layers, Panel: LayersTab },
} satisfies Record<string, { label: string; icon: LucideIcon; Panel: () => React.ReactNode }>;

type Tab = keyof typeof TABS;

function LayersTab() {
  const pinned = useEditor((s) => s.isLayersPinned);
  const togglePin = useEditor((s) => s.togglePinLayers);
  if (!pinned) return <LayersPanel />;
  return (
    <div className="space-y-3 p-6 text-center text-xs text-ink-300">
      <p>Layers are pinned to the right side of the window.</p>
      <button type="button" onClick={togglePin} className={quietButton}>
        <PinOff size={14} /> Move them back here
      </button>
    </div>
  );
}

export function LeftSidebar() {
  const [tab, setTab] = useState<Tab>('templates');
  const { Panel } = TABS[tab];

  return (
    <div className="flex h-full shrink-0 select-none border-r border-ink-800">
      <nav className="flex w-[72px] flex-col gap-1 overflow-y-auto border-r border-ink-800 bg-ink-900 p-1.5">
        {(Object.keys(TABS) as Tab[]).map((id) => {
          const { label, icon: Icon } = TABS[id];
          return (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className="flex flex-col items-center gap-1 rounded-lg py-2 text-[11px] font-medium text-ink-300 transition hover:bg-ink-800 hover:text-white aria-pressed:bg-brand-600/20 aria-pressed:text-brand-300"
            >
              <Icon size={19} strokeWidth={1.75} />
              {label}
            </button>
          );
        })}
      </nav>
      <div className="h-full w-72 bg-ink-900">
        <Panel />
      </div>
    </div>
  );
}
