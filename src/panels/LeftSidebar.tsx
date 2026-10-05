import { useState } from 'react';
import { TemplatesPanel } from './TemplatesPanel';
import { ElementsPanel } from './ElementsPanel';
import { TextPanel } from './TextPanel';
import { UploadsPanel } from './UploadsPanel';
import { IconsPanel } from './IconsPanel';
import { LayersPanel } from './LayersPanel';

type Tab = 'templates' | 'elements' | 'text' | 'uploads' | 'icons' | 'layers';

export function LeftSidebar() {
  const [activeTab, setActiveTab] = useState<Tab>('templates');

  return (
    <div className="flex h-full border-r border-ink-800 bg-ink-950 select-none">
      {/* Icon Navigation Bar */}
      <div className="flex flex-col items-center gap-4 border-r border-ink-800 bg-ink-900 px-2 py-4">
        <button
          type="button"
          onClick={() => setActiveTab('templates')}
          className={`flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium transition ${
            activeTab === 'templates' ? 'bg-brand-600/20 text-brand-400' : 'text-ink-500 hover:text-white'
          }`}
        >
          <span className="text-base">🎨</span>
          <span>Templates</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('elements')}
          className={`flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium transition ${
            activeTab === 'elements' ? 'bg-brand-600/20 text-brand-400' : 'text-ink-500 hover:text-white'
          }`}
        >
          <span className="text-base">✨</span>
          <span>Elements</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('text')}
          className={`flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium transition ${
            activeTab === 'text' ? 'bg-brand-600/20 text-brand-400' : 'text-ink-500 hover:text-white'
          }`}
        >
          <span className="text-base">T</span>
          <span>Text</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('uploads')}
          className={`flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium transition ${
            activeTab === 'uploads' ? 'bg-brand-600/20 text-brand-400' : 'text-ink-500 hover:text-white'
          }`}
        >
          <span className="text-base">🖼️</span>
          <span>Uploads</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('icons')}
          className={`flex flex-col items-center gap-1 rounded-lg p-2 text-[10px] font-medium transition ${
            activeTab === 'icons' ? 'bg-brand-600/20 text-brand-400' : 'text-ink-500 hover:text-white'
          }`}
        >
          <span className="text-base">⭐</span>
          <span>Icons</span>
        </button>

        <button
          type="button"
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
        {activeTab === 'templates' && <TemplatesPanel />}
        {activeTab === 'elements' && <ElementsPanel />}
        {activeTab === 'text' && <TextPanel />}
        {activeTab === 'uploads' && <UploadsPanel />}
        {activeTab === 'icons' && <IconsPanel />}
        {activeTab === 'layers' && <LayersPanel />}
      </div>
    </div>
  );
}
