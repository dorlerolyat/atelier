import { useState } from 'react';
import { CanvasComponent } from '@/editor/CanvasComponent';
import { useKeyboardShortcuts } from '@/editor/shortcuts';
import { LeftSidebar } from '@/panels/LeftSidebar';
import { TopBar } from '@/panels/TopBar';
import { PageBar } from '@/components/PageBar';
import { ThumbnailGridView } from '@/components/ThumbnailGridView';

export function Editor() {
  useKeyboardShortcuts();
  const [viewMode, setViewMode] = useState<'canvas' | 'grid'>('canvas');

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-ink-950 select-none">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        {viewMode === 'grid' ? (
          <ThumbnailGridView onClose={() => setViewMode('canvas')} />
        ) : (
          <>
            <LeftSidebar />
            <CanvasComponent />
          </>
        )}
      </div>
      <PageBar viewMode={viewMode} onToggleViewMode={(mode) => setViewMode(mode)} />
    </div>
  );
}
