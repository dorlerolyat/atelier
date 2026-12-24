import { useMemo } from 'react';
import { Group, Ungroup } from 'lucide-react';
import { toolButton } from '@/components/Popover';
import { activePage, useEditor } from '@/editor/store';
import { DocumentToolbar } from './DocumentToolbar';
import { EffectsMenu } from './EffectsMenu';
import { ImageToolbar } from './ImageToolbar';
import { LineToolbar } from './LineToolbar';
import { PositionToolbar } from './PositionToolbar';
import { ShapeToolbar } from './ShapeToolbar';
import { TextToolbar } from './TextToolbar';

/** Controls for whatever is selected. Always takes up its row, so selecting never shifts the canvas. */
export function PropertyBar() {
  const page = useEditor(activePage);
  const selection = useEditor((s) => s.selection);
  const cropping = useEditor((s) => s.croppingId !== null);
  const group = useEditor((s) => s.group);
  const ungroup = useEditor((s) => s.ungroup);

  const selected = useMemo(() => {
    const ids = new Set(selection);
    return page?.elements.filter((e) => ids.has(e.id)) ?? [];
  }, [page, selection]);

  const only = selected.length === 1 ? selected[0]! : null;
  const groupId = selected[0]?.groupId;
  const oneGroup = selected.length > 1 && !!groupId && selected.every((e) => e.groupId === groupId);

  return (
    <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 border-b border-ink-800 bg-ink-900 px-4 py-1.5 text-xs">
      {selected.length === 0 && <span className="text-ink-400">Select something on the page to edit it.</span>}
      {(only?.type === 'shape' || only?.type === 'svg') && <ShapeToolbar element={only} />}
      {only?.type === 'image' && <ImageToolbar key={only.id} element={only} />}
      {only?.type === 'document' && <DocumentToolbar element={only} />}
      {only?.type === 'text' && <TextToolbar element={only} />}
      {only?.type === 'line' && <LineToolbar element={only} />}
      {selected.length > 1 &&
        (oneGroup ? (
          <button
            type="button"
            className={toolButton}
            title="Ungroup (Ctrl+Shift+G)"
            onClick={() => ungroup(selection)}
          >
            <Ungroup size={15} /> Ungroup
          </button>
        ) : (
          <button type="button" className={toolButton} title="Group (Ctrl+G)" onClick={() => group(selection)}>
            <Group size={15} /> Group
          </button>
        ))}
      {!cropping && only && <EffectsMenu key={`fx-${only.id}`} element={only} />}
      {!cropping && selected.length > 0 && <PositionToolbar />}
    </div>
  );
}
