import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Download,
  FileArchive,
  FileText,
  Keyboard,
  Redo2,
  Save,
  Scaling,
  SlidersHorizontal,
  Undo2,
} from 'lucide-react';
import { ExportModal } from '@/components/ExportModal';
import { KeyboardShortcutsModal } from '@/components/KeyboardShortcutsModal';
import { FormatButtons, MenuDivider, MenuItem, MenuLabel } from '@/components/MenuItem';
import { Popover, toolButton } from '@/components/Popover';
import { ResizeModal } from '@/components/ResizeModal';
import { iconButton } from '@/components/styles';
import { controllerRef } from '@/editor/CanvasController';
import { activePage, useEditor } from '@/editor/store';
import { pageSize } from '@/model/doc';
import { exportPage, runExport, type ExportFormat } from '@/platform/export';
import { downloadAtelierFile } from '@/platform/fileIO';
import { notifyError } from '@/platform/notify';

const Divider = () => <div className="h-5 w-px shrink-0 bg-ink-800" />;

export function TopBar() {
  const doc = useEditor((s) => s.doc);
  const page = useEditor(activePage);
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const undo = useEditor((s) => s.undo);
  const redo = useEditor((s) => s.redo);
  const closeDoc = useEditor((s) => s.closeDoc);
  const setTitle = useEditor((s) => s.setTitle);
  const [dialog, setDialog] = useState<'export' | 'resize' | 'shortcuts' | null>(null);

  useEffect(() => {
    const toggleShortcuts = () => setDialog((d) => (d === 'shortcuts' ? null : 'shortcuts'));
    window.addEventListener('toggle-shortcuts-modal', toggleShortcuts);
    return () => window.removeEventListener('toggle-shortcuts-modal', toggleShortcuts);
  }, []);

  if (!doc || !page) return null;
  const { width, height } = pageSize(doc, page);
  const close = () => setDialog(null);

  const saveFile = () => void downloadAtelierFile(doc).catch(notifyError);
  const exportOne = (format: ExportFormat) => {
    if (controllerRef.current) void exportPage(doc, controllerRef.current, page.id, format).catch(notifyError);
  };
  const exportAll = (format: ExportFormat) => {
    if (!controllerRef.current) return;
    void runExport(doc, controllerRef.current, {
      format,
      scale: 2,
      transparent: false,
      jpgQuality: 0.92,
      includeBleed: false,
      pageScope: 'all',
      currentPageId: page.id,
    }).catch(notifyError);
  };

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-ink-800 bg-ink-900 px-3 text-xs">
      <button type="button" onClick={closeDoc} className={toolButton}>
        <ArrowLeft size={15} /> Home
      </button>
      <Divider />
      <input
        type="text"
        aria-label="Design name"
        value={doc.title}
        onChange={(e) => setTitle(e.target.value)}
        className="min-w-24 max-w-72 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-white transition [field-sizing:content] hover:border-ink-700 focus:border-brand-500 focus:outline-none"
      />
      <Divider />
      <div className="flex items-center">
        <button type="button" onClick={undo} disabled={!canUndo} className={iconButton} title="Undo (Ctrl+Z)">
          <Undo2 size={16} />
        </button>
        <button type="button" onClick={redo} disabled={!canRedo} className={iconButton} title="Redo (Ctrl+Y)">
          <Redo2 size={16} />
        </button>
      </div>

      <div className="flex-1" />

      <button type="button" onClick={() => setDialog('resize')} className={toolButton} title="Resize the page">
        <Scaling size={15} /> Resize
        <span className="tabular-nums text-ink-400">
          {width} × {height}
        </span>
      </button>
      <button
        type="button"
        onClick={() => setDialog('shortcuts')}
        className={iconButton}
        title="Keyboard shortcuts (Shift + ?)"
      >
        <Keyboard size={16} />
      </button>
      <button type="button" onClick={saveFile} className={toolButton} title="Download .atelier project file">
        <Save size={15} /> Save a copy
      </button>

      <div className="flex items-stretch text-white">
        <button
          type="button"
          onClick={() => setDialog('export')}
          className="flex h-8 items-center gap-1.5 rounded-l-lg bg-brand-600 pl-3 pr-2.5 font-semibold transition hover:bg-brand-500"
        >
          <Download size={15} /> Export
        </button>
        <Popover
          title="Quick Export Options"
          align="right"
          panelClass="w-60 p-1.5"
          buttonClass="flex h-8 items-center rounded-r-lg border-l border-white/25 bg-brand-600 px-1.5 transition hover:bg-brand-500"
          label={<ChevronDown size={14} />}
        >
          {(dismiss) => {
            const run = (action: () => void) => () => {
              dismiss();
              action();
            };
            return (
              <>
                <MenuLabel>This page</MenuLabel>
                <FormatButtons formats={['png', 'jpg', 'svg', 'pdf']} onPick={(f) => run(() => exportOne(f))()} />
                <MenuDivider />
                <MenuLabel>Whole design</MenuLabel>
                <MenuItem icon={FileText} onClick={run(() => exportAll('pdf'))}>
                  {doc.pages.length > 1 ? `PDF with ${doc.pages.length} pages` : 'PDF document'}
                </MenuItem>
                <MenuItem icon={FileArchive} onClick={run(() => exportAll('png'))}>
                  {doc.pages.length > 1 ? 'PNG pictures (.zip)' : 'PNG picture'}
                </MenuItem>
                <MenuItem icon={Save} onClick={run(saveFile)}>
                  Editable copy (.atelier)
                </MenuItem>
                <MenuDivider />
                <MenuItem icon={SlidersHorizontal} onClick={run(() => setDialog('export'))}>
                  More export options
                </MenuItem>
              </>
            );
          }}
        </Popover>
      </div>

      {dialog === 'export' && <ExportModal onClose={close} />}
      {dialog === 'resize' && <ResizeModal onClose={close} />}
      {dialog === 'shortcuts' && <KeyboardShortcutsModal onClose={close} />}
    </header>
  );
}
