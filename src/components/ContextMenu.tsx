import { useEffect, useRef } from 'react';
import { Crop, Group, Ungroup } from 'lucide-react';
import { controllerRef } from '@/editor/CanvasController';
import { copySelection } from '@/editor/clipboard';
import { activePage, useEditor, withGroupMembers } from '@/editor/store';
import { createDefaultShape, createDefaultText } from '@/model/factory';
import { exportPage, exportSelectedElement } from '@/platform/export';

export interface ContextMenuData {
  x: number;
  y: number;
  canvasX: number;
  canvasY: number;
  targetId: string | null;
  overlappingIds?: string[];
}

interface ContextMenuProps {
  menuData: ContextMenuData | null;
  onClose: () => void;
}

export function ContextMenu({ menuData, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const doc = useEditor((s) => s.doc);
  const page = useEditor(activePage);
  const selection = useEditor((s) => s.selection);
  const clipboard = useEditor((s) => s.clipboard);

  const paste = useEditor((s) => s.paste);
  const duplicate = useEditor((s) => s.duplicate);
  const deleteElements = useEditor((s) => s.deleteElements);
  const arrange = useEditor((s) => s.arrange);
  const addElements = useEditor((s) => s.addElements);
  const group = useEditor((s) => s.group);
  const ungroup = useEditor((s) => s.ungroup);
  const updateElements = useEditor((s) => s.updateElements);
  const duplicatePage = useEditor((s) => s.duplicatePage);
  const deletePage = useEditor((s) => s.deletePage);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  if (!menuData || !doc || !page) return null;

  // Determine active elements for selection actions
  const effectiveSelection = selection.length > 0 ? selection : menuData.targetId ? [menuData.targetId] : [];
  const selectedObjs = page.elements.filter((e) => effectiveSelection.includes(e.id));
  const hasSelection = selectedObjs.length > 0;
  const targetElement = selectedObjs[0];

  const allLocked = hasSelection && selectedObjs.every((e) => e.locked);
  const groupId = targetElement?.groupId;
  const isGroup = !!groupId && selectedObjs.every((e) => e.groupId === groupId);
  const allHidden = hasSelection && selectedObjs.every((e) => e.hidden);

  // Position clamping to keep context menu within window boundaries
  const menuWidth = 220;
  const menuHeight = hasSelection ? 445 : 360;
  const posX = Math.min(menuData.x, window.innerWidth - menuWidth - 12);
  const posY = Math.min(menuData.y, window.innerHeight - menuHeight - 12);

  const handleCut = () => {
    if (effectiveSelection.length) {
      copySelection();
      deleteElements(effectiveSelection);
    }
    onClose();
  };

  const handleCopy = () => {
    if (effectiveSelection.length) {
      copySelection();
    }
    onClose();
  };

  const handlePaste = () => {
    paste();
    onClose();
  };

  const handleDuplicate = () => {
    if (effectiveSelection.length) {
      duplicate(effectiveSelection);
    }
    onClose();
  };

  const handleDelete = () => {
    if (effectiveSelection.length) {
      deleteElements(effectiveSelection);
    }
    onClose();
  };

  const handleArrange = (op: 'forward' | 'backward' | 'front' | 'back') => {
    if (effectiveSelection.length) {
      arrange(effectiveSelection, op);
    }
    onClose();
  };

  const handleToggleLock = () => {
    if (effectiveSelection.length) {
      const patches = Object.fromEntries(effectiveSelection.map((id) => [id, { locked: !allLocked }]));
      updateElements(patches, 'lock');
    }
    onClose();
  };

  const handleToggleHide = () => {
    if (effectiveSelection.length) {
      const patches = Object.fromEntries(effectiveSelection.map((id) => [id, { hidden: !allHidden }]));
      updateElements(patches, 'hide');
    }
    onClose();
  };

  const handleAddTextAtPosition = () => {
    const textEl = createDefaultText(menuData.canvasX, menuData.canvasY);
    addElements([textEl]);
    onClose();
  };

  const handleAddRectAtPosition = () => {
    const rectEl = createDefaultShape('rect', menuData.canvasX, menuData.canvasY);
    addElements([rectEl]);
    onClose();
  };

  const handleAddCircleAtPosition = () => {
    const circleEl = createDefaultShape('ellipse', menuData.canvasX, menuData.canvasY);
    addElements([circleEl]);
    onClose();
  };

  const handleExportElement = (format: 'png' | 'svg') => {
    if (targetElement && controllerRef.current) {
      void exportSelectedElement(controllerRef.current, targetElement.id, targetElement.name, format);
    }
    onClose();
  };

  const handleExportPageQuick = (format: 'png' | 'jpg' | 'svg' | 'pdf') => {
    if (controllerRef.current) {
      void exportPage(doc, controllerRef.current, page.id, format);
    }
    onClose();
  };

  return (
    <div
      ref={menuRef}
      style={{ left: `${posX}px`, top: `${posY}px` }}
      className="fixed z-50 w-56 rounded-2xl border border-ink-700 bg-ink-900/95 p-1.5 shadow-2xl backdrop-blur text-xs text-ink-200 select-none animate-in fade-in zoom-in-95 duration-100"
    >
      {menuData.overlappingIds && menuData.overlappingIds.length > 1 && (
        <div className="mb-2 border-b border-ink-800 pb-1.5">
          <div className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-500">
            Select Layer Under Pointer
          </div>
          <div className="mt-1 space-y-0.5 max-h-28 overflow-y-auto">
            {menuData.overlappingIds.map((id) => {
              const el = page.elements.find((e) => e.id === id);
              if (!el) return null;
              const isSelected = effectiveSelection.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    useEditor.getState().setSelection(withGroupMembers(page, [id]));
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1 text-left transition ${
                    isSelected
                      ? 'bg-brand-600/30 text-brand-300 font-medium'
                      : 'hover:bg-ink-800 hover:text-white text-ink-300'
                  }`}
                >
                  <span className="truncate">{el.name || el.type}</span>
                  {isSelected && <span className="text-[10px] text-brand-400">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {hasSelection ? (
        <>
          {/* Element Selection Context Actions */}
          <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-500 border-b border-ink-800 mb-1">
            {selectedObjs.length === 1
              ? targetElement?.name || 'Selected Element'
              : `${selectedObjs.length} Elements Selected`}
          </div>

          <button
            type="button"
            onClick={handleCut}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span className="flex items-center gap-2">
              <span>✂️</span>
              <span>Cut</span>
            </span>
            <kbd className="text-[10px] text-ink-500">Ctrl+X</kbd>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span className="flex items-center gap-2">
              <span>📋</span>
              <span>Copy</span>
            </span>
            <kbd className="text-[10px] text-ink-500">Ctrl+C</kbd>
          </button>

          <button
            type="button"
            onClick={handleDuplicate}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span className="flex items-center gap-2">
              <span>📄</span>
              <span>Duplicate</span>
            </span>
            <kbd className="text-[10px] text-ink-500">Ctrl+D</kbd>
          </button>

          <button
            type="button"
            onClick={handleDelete}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-red-400 hover:bg-red-500/20 hover:text-red-300"
          >
            <span className="flex items-center gap-2">
              <span>🗑️</span>
              <span>Delete</span>
            </span>
            <kbd className="text-[10px] text-red-500/70">Del</kbd>
          </button>

          <div className="my-1 border-t border-ink-800" />

          {selectedObjs.length > 1 && (
            <button
              type="button"
              onClick={() => {
                if (isGroup) ungroup(effectiveSelection);
                else group(effectiveSelection);
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
            >
              <span className="flex items-center gap-2">
                {isGroup ? <Ungroup size={14} /> : <Group size={14} />}
                <span>{isGroup ? 'Ungroup' : 'Group'}</span>
              </span>
              <kbd className="text-[10px] text-ink-500">{isGroup ? 'Ctrl+Shift+G' : 'Ctrl+G'}</kbd>
            </button>
          )}
          {selectedObjs.length === 1 && targetElement?.type === 'image' && targetElement.src && !allLocked && (
            <button
              type="button"
              onClick={() => {
                useEditor.getState().setCropping(targetElement.id);
                onClose();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
            >
              <Crop size={14} />
              <span>Crop</span>
            </button>
          )}

          {/* Layer Ordering */}
          <button
            type="button"
            onClick={() => handleArrange('forward')}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span>⬆️</span>
            <span>Bring Forward</span>
          </button>
          <button
            type="button"
            onClick={() => handleArrange('backward')}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span>⬇️</span>
            <span>Send Backward</span>
          </button>
          <button
            type="button"
            onClick={() => handleArrange('front')}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span>🔝</span>
            <span>Bring to Front</span>
          </button>
          <button
            type="button"
            onClick={() => handleArrange('back')}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span>🔻</span>
            <span>Send to Back</span>
          </button>

          <div className="my-1 border-t border-ink-800" />

          {/* Lock & Hide */}
          <button
            type="button"
            onClick={handleToggleLock}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span>{allLocked ? '🔓' : '🔒'}</span>
            <span>{allLocked ? 'Unlock Element' : 'Lock Element'}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleHide}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span>{allHidden ? '👁️' : '🙈'}</span>
            <span>{allHidden ? 'Unhide Element' : 'Hide Element'}</span>
          </button>

          <div className="my-1 border-t border-ink-800" />

          {/* Export Element */}
          <div className="px-2 py-0.5 text-[10px] font-semibold text-ink-500">Export Selected Element:</div>
          <div className="grid grid-cols-2 gap-1 px-1 py-0.5">
            <button
              type="button"
              onClick={() => handleExportElement('png')}
              className="rounded-lg border border-ink-800 bg-ink-950 py-1 text-center font-medium text-ink-300 hover:border-brand-500 hover:bg-ink-800 hover:text-white transition"
            >
              PNG
            </button>
            <button
              type="button"
              onClick={() => handleExportElement('svg')}
              className="rounded-lg border border-ink-800 bg-ink-950 py-1 text-center font-medium text-ink-300 hover:border-brand-500 hover:bg-ink-800 hover:text-white transition"
            >
              SVG
            </button>
          </div>
        </>
      ) : (
        <>
          {/* Canvas Desk & Background Context Actions */}
          <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-500 border-b border-ink-800 mb-1">
            Canvas Workspace
          </div>

          <button
            type="button"
            disabled={clipboard.length === 0}
            onClick={handlePaste}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white disabled:opacity-40"
          >
            <span className="flex items-center gap-2">
              <span>📋</span>
              <span>Paste Here</span>
            </span>
            <kbd className="text-[10px] text-ink-500">Ctrl+V</kbd>
          </button>

          <div className="my-1 border-t border-ink-800" />

          <button
            type="button"
            onClick={handleAddTextAtPosition}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span>➕</span>
            <span>Add Text Here</span>
          </button>
          <button
            type="button"
            onClick={handleAddRectAtPosition}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span>🔲</span>
            <span>Add Rectangle</span>
          </button>
          <button
            type="button"
            onClick={handleAddCircleAtPosition}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span>🟡</span>
            <span>Add Circle</span>
          </button>

          <div className="my-1 border-t border-ink-800" />

          {/* Page Actions */}
          <button
            type="button"
            onClick={() => {
              duplicatePage(page.id);
              onClose();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-ink-800 hover:text-white"
          >
            <span>📑</span>
            <span>Duplicate Page</span>
          </button>
          {doc.pages.length > 1 && (
            <button
              type="button"
              onClick={() => {
                deletePage(page.id);
                onClose();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-red-400 hover:bg-red-500/20 hover:text-red-300"
            >
              <span>🗑️</span>
              <span>Delete Page</span>
            </button>
          )}

          <div className="my-1 border-t border-ink-800" />

          {/* Quick Page Export */}
          <div className="px-2 py-0.5 text-[10px] font-semibold text-ink-500">Export Current Page:</div>
          <div className="grid grid-cols-4 gap-1 px-1 py-0.5">
            <button
              type="button"
              onClick={() => handleExportPageQuick('png')}
              className="rounded-lg border border-ink-800 bg-ink-950 py-1 text-center font-bold text-ink-300 hover:border-brand-500 hover:bg-ink-800 hover:text-white transition"
              title="Export Current Page as PNG"
            >
              PNG
            </button>
            <button
              type="button"
              onClick={() => handleExportPageQuick('jpg')}
              className="rounded-lg border border-ink-800 bg-ink-950 py-1 text-center font-bold text-ink-300 hover:border-brand-500 hover:bg-ink-800 hover:text-white transition"
              title="Export Current Page as JPG"
            >
              JPG
            </button>
            <button
              type="button"
              onClick={() => handleExportPageQuick('svg')}
              className="rounded-lg border border-ink-800 bg-ink-950 py-1 text-center font-bold text-ink-300 hover:border-brand-500 hover:bg-ink-800 hover:text-white transition"
              title="Export Current Page as SVG"
            >
              SVG
            </button>
            <button
              type="button"
              onClick={() => handleExportPageQuick('pdf')}
              className="rounded-lg border border-ink-800 bg-ink-950 py-1 text-center font-bold text-ink-300 hover:border-brand-500 hover:bg-ink-800 hover:text-white transition"
              title="Export Current Page as PDF"
            >
              PDF
            </button>
          </div>
        </>
      )}
    </div>
  );
}
