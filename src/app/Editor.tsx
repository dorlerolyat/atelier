import { CanvasComponent } from '@/editor/CanvasComponent';
import { useKeyboardShortcuts } from '@/editor/shortcuts';
import { LeftSidebar } from '@/panels/LeftSidebar';
import { TopBar } from '@/panels/TopBar';
import { PageBar } from '@/components/PageBar';

export function Editor() {
  useKeyboardShortcuts();

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-ink-950 select-none">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <LeftSidebar />
        <CanvasComponent />
      </div>
      <PageBar />
    </div>
  );
}
