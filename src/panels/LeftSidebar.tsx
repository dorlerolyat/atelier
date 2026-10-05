import { useState } from 'react';
import { ElementsPanel } from './ElementsPanel';
import { TextPanel } from './TextPanel';
import { LayersPanel } from './LayersPanel';

type Tab = 'elements' | 'text' | 'layers';

export function LeftSidebar() {
  const [activeTab, setActiveTab] = useState<Tab>('elements');

  return (
    <div className="flex h-full border-r border-ink-800 bg-ink-950">
      {/* Icon Navigation Bar */}
      <div className="flex flex-col items-center gap-4 border-r border-ink-800 bg-ink-900 px-2 py-4">
        <button
          onClick={() => setActiveTab('elements')}
          className={`flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium transition ${
            activeTab === 'elements' ? 'bg-brand-600/20 text-brand-400' : 'text-ink-500 hover:text-white'
          }`}
        >
          <span className="text-base">✨</span>
          <span>Elements</span>
        </button>

        <button
          onClick={() => setActiveTab('text')}
          className={`flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium transition ${
            activeTab === 'text' ? 'bg-brand-600/20 text-brand-400' : 'text-ink-500 hover:text-white'
          }`}
        >
          <span className="text-base">T</span>
          <span>Text</span>
        </button>

        <button
          onClick={() => setActiveTab('layers')}
          className={`flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium transition ${
            activeTab === 'layers' ? 'bg-brand-600/20 text-brand-400' : 'text-ink-500 hover:text-white'
          }`}
        >
          <span className="text-base">🥞</span>
          <span>Layers</span>
        </button>
      </div>

      {/* Tab Panel Drawer */}
      <div className="w-64 h-full bg-ink-900">
        {activeTab === 'elements' && <ElementsPanel />}
        {activeTab === 'text' && <TextPanel />}
        {activeTab === 'layers' && <LayersPanel />}
      </div>
    </div>
  );
}
