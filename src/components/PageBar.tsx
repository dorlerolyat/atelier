import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  LayoutGrid,
  Plus,
  Trash2,
} from 'lucide-react';
import { controllerRef } from '@/editor/CanvasController';
import { activePage, useEditor } from '@/editor/store';
import { toPx, type Page } from '@/model/doc';
import { SIZE_PRESETS, formatSize } from '@/model/presets';
import { exportPage } from '@/platform/export';
import { notifyError } from '@/platform/notify';
import { FormatButtons, MenuDivider, MenuItem, MenuLabel } from './MenuItem';
import { PaintPicker } from './PaintPicker';
import { Popover, toolButton } from './Popover';
import { iconButton } from './styles';

interface PageBarProps {
  viewMode: 'canvas' | 'grid';
  onViewMode: (mode: 'canvas' | 'grid') => void;
}

const Divider = () => <div className="h-4 w-px shrink-0 bg-ink-800" />;

function PageMenu({ page, onClose }: { page: Page; onClose: () => void }) {
  const doc = useEditor((s) => s.doc)!;
  const { duplicatePage, deletePage, movePage, setActivePage } = useEditor.getState();
  const ref = useRef<HTMLDivElement>(null);
  const index = doc.pages.indexOf(page);

  useEffect(() => {
    const onPress = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && onClose();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', onPress, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPress, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [onClose]);

  const run = (action: () => void) => () => {
    onClose();
    action();
  };
  return (
    <div
      ref={ref}
      className="absolute bottom-9 left-3 z-50 w-52 rounded-xl border border-ink-700 bg-ink-900 p-1.5 shadow-2xl"
    >
      <MenuLabel>Page {index + 1}</MenuLabel>
      <MenuItem icon={Copy} onClick={run(() => duplicatePage(page.id))}>
        Duplicate page
      </MenuItem>
      <MenuItem icon={ArrowLeft} disabled={index === 0} onClick={run(() => movePage(page.id, 'up'))}>
        Move left
      </MenuItem>
      <MenuItem
        icon={ArrowRight}
        disabled={index === doc.pages.length - 1}
        onClick={run(() => movePage(page.id, 'down'))}
      >
        Move right
      </MenuItem>
      <MenuItem icon={Trash2} danger disabled={doc.pages.length === 1} onClick={run(() => deletePage(page.id))}>
        Delete page
      </MenuItem>
      <MenuDivider />
      <MenuLabel>Export this page</MenuLabel>
      <FormatButtons
        formats={['png', 'jpg', 'svg', 'pdf']}
        onPick={(format) => {
          onClose();
          setActivePage(page.id);
          if (controllerRef.current) void exportPage(doc, controllerRef.current, page.id, format).catch(notifyError);
        }}
      />
    </div>
  );
}

export function PageBar({ viewMode, onViewMode }: PageBarProps) {
  const doc = useEditor((s) => s.doc);
  const page = useEditor(activePage);
  const { setActivePage, addPage, duplicatePage, deletePage, setPageBackground } = useEditor.getState();
  const [menuPageId, setMenuPageId] = useState<string | null>(null);

  if (!doc || !page) return null;
  const { pages } = doc;
  const index = pages.indexOf(page);
  const menuPage = pages.find((p) => p.id === menuPageId);

  const go = (target: Page | undefined) => {
    if (!target) return;
    setActivePage(target.id);
    onViewMode('canvas');
  };
  const add = (width = doc.width, height = doc.height) => {
    addPage('#ffffff', width, height);
    onViewMode('canvas');
  };

  return (
    <div className="relative flex h-10 shrink-0 select-none items-center gap-2 border-t border-ink-800 bg-ink-900 px-3 text-xs text-ink-300">
      <button
        type="button"
        disabled={index === 0}
        onClick={() => go(pages[index - 1])}
        className={iconButton}
        title="Previous page"
      >
        <ChevronLeft size={16} />
      </button>
      <span className="whitespace-nowrap tabular-nums text-white">
        Page {index + 1} of {pages.length}
      </span>
      <button
        type="button"
        disabled={index === pages.length - 1}
        onClick={() => go(pages[index + 1])}
        className={iconButton}
        title="Next page"
      >
        <ChevronRight size={16} />
      </button>
      <button
        type="button"
        aria-pressed={viewMode === 'grid'}
        onClick={() => onViewMode(viewMode === 'grid' ? 'canvas' : 'grid')}
        className={toolButton}
        title="See all pages at once"
      >
        <LayoutGrid size={15} /> All pages
      </button>
      <Divider />

      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
        {pages.length > 1 &&
          pages.map((p, i) => (
            <button
              key={p.id}
              type="button"
              aria-current={p === page ? 'page' : undefined}
              aria-label={`Go to page ${i + 1}`}
              title={p.name ?? 'Right-click for more'}
              onClick={() => go(p)}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenuPageId(p.id);
              }}
              className="h-6 min-w-6 shrink-0 rounded-md bg-ink-800 px-1.5 tabular-nums text-ink-300 transition hover:text-white aria-[current]:bg-brand-600 aria-[current]:text-white"
            >
              {i + 1}
            </button>
          ))}
      </div>
      {menuPage && <PageMenu page={menuPage} onClose={() => setMenuPageId(null)} />}

      <PaintPicker
        title="Page Background Color"
        label="Background"
        side="top"
        align="right"
        color={page.background}
        gradient={page.gradient}
        onChange={setPageBackground}
      />
      <button type="button" onClick={() => duplicatePage(page.id)} className={iconButton} title="Duplicate page">
        <Copy size={15} />
      </button>
      <button
        type="button"
        disabled={pages.length === 1}
        onClick={() => deletePage(page.id)}
        className={iconButton}
        title="Delete page"
      >
        <Trash2 size={15} />
      </button>
      <Divider />
      <div className="flex items-stretch">
        <button type="button" onClick={() => add()} className={`${toolButton} rounded-r-none pr-1.5`}>
          <Plus size={15} /> Add page
        </button>
        <Popover
          title="Add a page in another size"
          side="top"
          align="right"
          panelClass="w-64 p-1.5"
          buttonClass={`${toolButton} rounded-l-none px-1`}
          label={<ChevronDown size={14} />}
        >
          {(dismiss) => (
            <>
              <MenuLabel>Add a page in another size</MenuLabel>
              <div className="max-h-72 overflow-y-auto">
                {SIZE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      dismiss();
                      add(Math.round(toPx(preset.width, preset.unit)), Math.round(toPx(preset.height, preset.unit)));
                    }}
                    className="flex w-full justify-between gap-3 rounded-md px-2.5 py-1.5 text-left text-ink-200 transition hover:bg-ink-800 hover:text-white"
                  >
                    {preset.name}
                    <span className="tabular-nums text-ink-400">{formatSize(preset)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </Popover>
      </div>
    </div>
  );
}
