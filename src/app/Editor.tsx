import { useState } from 'react';
import { CanvasComponent } from '@/editor/CanvasComponent';
import { useClipboard } from '@/editor/clipboard';
import { useKeyboardShortcuts } from '@/editor/shortcuts';
import { useEditor } from '@/editor/store';
import { LeftSidebar } from '@/panels/LeftSidebar';
import { TopBar } from '@/panels/TopBar';
import { PropertyBar } from '@/panels/PropertyBar';
import { Notices } from '@/components/Notices';
import { PageBar } from '@/components/PageBar';
import { ThumbnailGridView } from '@/components/ThumbnailGridView';
import { LayersPanel } from '@/panels/LayersPanel';

export function Editor() {
  useKeyboardShortcuts();
  useClipboard();
  const [viewMode, setViewMode] = useState<'canvas' | 'grid'>('canvas');
  const isLayersPinned = useEditor((s) => s.isLayersPinned);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-ink-950 select-none">
      <TopBar />
      <PropertyBar />
      <div className="flex flex-1 overflow-hidden">
        {viewMode === 'grid' ? (
          <ThumbnailGridView onClose={() => setViewMode('canvas')} />
        ) : (
          <>
            <LeftSidebar />
            <CanvasComponent />
            {isLayersPinned && (
              <div className="w-64 h-full border-l border-ink-800 bg-ink-900 shadow-2xl z-20">
                <LayersPanel />
              </div>
            )}
          </>
        )}
      </div>
      <Notices />
      <PageBar viewMode={viewMode} onToggleViewMode={(mode) => setViewMode(mode)} />
    </div>
  );
}
