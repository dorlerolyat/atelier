import { useEffect, useRef, useState } from 'react';
import { Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import { ContextMenu, type ContextMenuData } from '@/components/ContextMenu';
import { iconButton } from '@/components/styles';
import { assetRef, getAsset } from '@/platform/assets';
import { notify, notifyError } from '@/platform/notify';
import { ASSET_DRAG_TYPE, fillFrame, imageFiles, insertAsset, insertImageFiles } from './insert';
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

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    const point = ctrl.canvas.getScenePoint(e.nativeEvent);
    const frame = ctrl.frameAt(e.nativeEvent);
    const files = imageFiles(e.dataTransfer);
    const assetId = e.dataTransfer.getData(ASSET_DRAG_TYPE);
    const other = e.dataTransfer.files.length;
    try {
      if (assetId) {
        const asset = await getAsset(assetRef(assetId));
        if (asset && frame) fillFrame(frame, asset);
        else if (asset) insertAsset(asset, point);
      } else if (files.length) {
        await insertImageFiles(files, point, frame);
      } else if (other) {
        notify('Only pictures can be dropped here. Use Uploads to import a document.');
      }
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <div
      ref={containerRef}
      data-testid="canvas-area"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => void handleDrop(e)}
      className="relative flex-1 overflow-hidden bg-ink-950"
    >
      <div className="absolute inset-0 flex items-center justify-center">
        <canvas ref={canvasElRef} />
      </div>

      <ContextMenu menuData={contextMenuData} onClose={() => setContextMenuData(null)} />

      <div className="absolute bottom-4 right-4 flex items-center rounded-lg bg-ink-900 text-xs text-ink-200 ring-1 ring-ink-800">
        <button
          type="button"
          className={iconButton}
          title="Zoom out (Ctrl+-)"
          onClick={() => controllerRef.current?.zoomTo(zoom / 1.2)}
        >
          <ZoomOut size={15} />
        </button>
        <span className="w-10 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          className={iconButton}
          title="Zoom in (Ctrl++)"
          onClick={() => controllerRef.current?.zoomTo(zoom * 1.2)}
        >
          <ZoomIn size={15} />
        </button>
        <button
          type="button"
          className={iconButton}
          title="Fit the page (Ctrl+0)"
          onClick={() => controllerRef.current?.fit()}
        >
          <Maximize size={14} />
        </button>
      </div>
    </div>
  );
}
