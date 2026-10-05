import { useEffect, useRef, useState } from 'react';
import { ContextMenu, type ContextMenuData } from '@/components/ContextMenu';
import { CanvasController, controllerRef } from './CanvasController';
import { useEditor } from './store';

export function CanvasComponent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const zoom = useEditor((s) => s.zoom);

  const [contextMenuData, setContextMenuData] = useState<ContextMenuData | null>(null);

  useEffect(() => {
    if (!canvasElRef.current) return;
    const ctrl = new CanvasController(canvasElRef.current);
    controllerRef.current = ctrl;

    ctrl.onContextMenu = (data) => {
      setContextMenuData(data);
    };

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        ctrl.resize(Math.floor(entry.contentRect.width), Math.floor(entry.contentRect.height));
      }
    });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, []);

  return (
    <div ref={containerRef} className="relative flex-1 overflow-hidden bg-ink-950">
      <div className="absolute inset-0 flex items-center justify-center">
        <canvas ref={canvasElRef} />
      </div>

      <ContextMenu menuData={contextMenuData} onClose={() => setContextMenuData(null)} />

      <div className="absolute bottom-4 right-4 rounded-lg bg-ink-900/90 px-3 py-1.5 text-xs text-ink-300 backdrop-blur ring-1 ring-ink-800">
        {Math.round(zoom * 100)}%
      </div>
    </div>
  );
}

