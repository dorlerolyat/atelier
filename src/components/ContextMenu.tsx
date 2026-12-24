import { useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Check,
  Circle,
  ClipboardCopy,
  ClipboardPaste,
  Copy,
  Crop,
  Eye,
  EyeOff,
  Group,
  Lock,
  LockOpen,
  Scissors,
  Square,
  Trash2,
  Type,
  Ungroup,
} from 'lucide-react';
import { controllerRef } from '@/editor/CanvasController';
import { copySelection } from '@/editor/clipboard';
import { activePage, useEditor, withGroupMembers } from '@/editor/store';
import { createDefaultShape, createDefaultText } from '@/model/factory';
import { exportPage, exportSelectedElement } from '@/platform/export';
import { notifyError } from '@/platform/notify';
import { FormatButtons, MenuDivider, MenuItem, MenuLabel } from './MenuItem';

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

  /** Keep the whole menu inside the window. */
  const place = (menu: HTMLDivElement | null) => {
    menuRef.current = menu;
    if (!menu) return;
    menu.style.left = `${Math.max(8, Math.min(menuData.x, window.innerWidth - menu.offsetWidth - 8))}px`;
    menu.style.top = `${Math.max(8, Math.min(menuData.y, window.innerHeight - menu.offsetHeight - 8))}px`;
  };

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
      void exportSelectedElement(controllerRef.current, targetElement.id, targetElement.name, format).catch(
        notifyError,
      );
    }
    onClose();
  };

  const handleExportPageQuick = (format: 'png' | 'jpg' | 'svg' | 'pdf') => {
    if (controllerRef.current) {
      void exportPage(doc, controllerRef.current, page.id, format).catch(notifyError);
    }
    onClose();
  };

  return (
    <div
      ref={place}
      className="fixed z-50 w-56 select-none rounded-xl border border-ink-700 bg-ink-900 p-1.5 text-xs text-ink-200 shadow-2xl"
    >
      {menuData.overlappingIds && menuData.overlappingIds.length > 1 && (
        <>
          <MenuLabel>Select what&apos;s here</MenuLabel>
          <div className="max-h-28 overflow-y-auto">
            {menuData.overlappingIds.map((id) => {
              const el = page.elements.find((e) => e.id === id);
              if (!el) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    useEditor.getState().setSelection(withGroupMembers(page, [id]));
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-1 text-left transition hover:bg-ink-800 hover:text-white"
                >
                  <span className="truncate">{el.name || el.type}</span>
                  {effectiveSelection.includes(id) && <Check size={13} className="text-brand-300" />}
                </button>
              );
            })}
          </div>
          <MenuDivider />
        </>
      )}

      {hasSelection ? (
        <>
          <MenuItem icon={Scissors} keys="Ctrl+X" onClick={handleCut}>
            Cut
          </MenuItem>
          <MenuItem icon={ClipboardCopy} keys="Ctrl+C" onClick={handleCopy}>
            Copy
          </MenuItem>
          <MenuItem icon={Copy} keys="Ctrl+D" onClick={handleDuplicate}>
            Duplicate
          </MenuItem>
          <MenuItem icon={Trash2} keys="Del" danger onClick={handleDelete}>
            Delete
          </MenuItem>
          <MenuDivider />
          {selectedObjs.length > 1 && (
            <MenuItem
              icon={isGroup ? Ungroup : Group}
              keys={isGroup ? 'Ctrl+Shift+G' : 'Ctrl+G'}
              onClick={() => {
                if (isGroup) ungroup(effectiveSelection);
                else group(effectiveSelection);
                onClose();
              }}
            >
              {isGroup ? 'Ungroup' : 'Group'}
            </MenuItem>
          )}
          {selectedObjs.length === 1 && targetElement?.type === 'image' && targetElement.src && !allLocked && (
            <MenuItem
              icon={Crop}
              onClick={() => {
                useEditor.getState().setCropping(targetElement.id);
                onClose();
              }}
            >
              Crop
            </MenuItem>
          )}
          <MenuItem icon={ArrowUpToLine} onClick={() => handleArrange('front')}>
            Bring to front
          </MenuItem>
          <MenuItem icon={ArrowUp} keys="Ctrl+]" onClick={() => handleArrange('forward')}>
            Bring forward
          </MenuItem>
          <MenuItem icon={ArrowDown} keys="Ctrl+[" onClick={() => handleArrange('backward')}>
            Send backward
          </MenuItem>
          <MenuItem icon={ArrowDownToLine} onClick={() => handleArrange('back')}>
            Send to back
          </MenuItem>
          <MenuDivider />
          <MenuItem icon={allLocked ? LockOpen : Lock} keys="L" onClick={handleToggleLock}>
            {allLocked ? 'Unlock' : 'Lock'}
          </MenuItem>
          <MenuItem icon={allHidden ? Eye : EyeOff} keys="H" onClick={handleToggleHide}>
            {allHidden ? 'Show' : 'Hide'}
          </MenuItem>
          {selectedObjs.length === 1 && (
            <>
              <MenuDivider />
              <MenuLabel>Export only this</MenuLabel>
              <FormatButtons formats={['png', 'svg']} onPick={handleExportElement} />
            </>
          )}
        </>
      ) : (
        <>
          <MenuItem icon={ClipboardPaste} keys="Ctrl+V" disabled={clipboard.length === 0} onClick={handlePaste}>
            Paste
          </MenuItem>
          <MenuDivider />
          <MenuItem icon={Type} onClick={handleAddTextAtPosition}>
            Add text here
          </MenuItem>
          <MenuItem icon={Square} onClick={handleAddRectAtPosition}>
            Add a rectangle here
          </MenuItem>
          <MenuItem icon={Circle} onClick={handleAddCircleAtPosition}>
            Add a circle here
          </MenuItem>
          <MenuDivider />
          <MenuItem
            icon={Copy}
            onClick={() => {
              duplicatePage(page.id);
              onClose();
            }}
          >
            Duplicate page
          </MenuItem>
          {doc.pages.length > 1 && (
            <MenuItem
              icon={Trash2}
              danger
              onClick={() => {
                deletePage(page.id);
                onClose();
              }}
            >
              Delete page
            </MenuItem>
          )}
          <MenuDivider />
          <MenuLabel>Export this page</MenuLabel>
          <FormatButtons formats={['png', 'jpg', 'svg', 'pdf']} onPick={handleExportPageQuick} />
        </>
      )}
    </div>
  );
}
