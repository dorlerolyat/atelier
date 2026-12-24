import { useEffect, useState, useRef } from 'react';
import { Copy, Download, FolderOpen, Trash2 } from 'lucide-react';
import type { Doc } from '@/model/doc';
import { useEditor } from '@/editor/store';
import { externalizeImages } from '@/platform/assets';
import { deleteDocFromDB, duplicateDocInDB, listDocsFromDB, saveDocToDB, withFreeId } from '@/platform/db';
import { downloadAtelierFile, parseAtelierFile } from '@/platform/fileIO';
import { notifyError } from '@/platform/notify';
import { askConfirm } from './confirm';
import { PageThumb } from './PageThumb';
import { iconButton, quietButton } from './styles';

function formatRelativeTime(timestamp: number, now: number): string {
  const diffMs = now - timestamp;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays} days ago`;
}

/** How many designs are listed before asking for the rest. */
const SHOWN = 10;

export function RecentDesigns() {
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const openDoc = useEditor((s) => s.openDoc);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    setDocs(await listDocsFromDB());
    setNow(Date.now());
  };

  useEffect(() => {
    let live = true;
    void listDocsFromDB().then((list) => live && setDocs(list));
    return () => void (live = false);
  }, []);

  const open = (doc: Doc) => void externalizeImages(doc).then(openDoc, notifyError);

  const remove = async (doc: Doc) => {
    const yes = await askConfirm({
      title: 'Delete this design?',
      body: `“${doc.title}” will be deleted from this device. This can't be undone.`,
      action: 'Delete',
    });
    if (!yes) return;
    await deleteDocFromDB(doc.id);
    await refresh();
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const doc = await withFreeId(await parseAtelierFile(file));
      await saveDocToDB(doc);
      openDoc(doc);
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <section>
      <input
        ref={fileInputRef}
        type="file"
        accept=".atelier,.json,application/x-atelier"
        onChange={(e) => {
          void importFile(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="hidden"
      />
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Your designs</h2>
        <button type="button" onClick={() => fileInputRef.current?.click()} className={quietButton}>
          <FolderOpen size={14} /> Open an .atelier file
        </button>
      </div>

      {docs?.length === 0 && (
        <p className="rounded-xl border border-dashed border-ink-700 p-8 text-center text-sm text-ink-300">
          Designs you make are saved here, on this device.
        </p>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-5">
        {docs?.slice(0, showAll ? undefined : SHOWN).map((d) => (
          <article key={d.id} className="group relative">
            <button
              type="button"
              aria-label={`Open ${d.title}`}
              onClick={() => open(d)}
              className="flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-ink-900 p-3 ring-1 ring-ink-800 transition hover:ring-brand-500"
            >
              {d.pages[0] && (
                <PageThumb doc={d} page={d.pages[0]} className="max-h-full min-h-0 max-w-full shadow-lg" />
              )}
            </button>
            <div className="mt-2 flex items-start gap-1">
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-medium">{d.title}</h3>
                <p className="truncate text-xs text-ink-400">
                  {formatRelativeTime(d.updatedAt, now)}
                  {d.pages.length > 1 && ` · ${d.pages.length} pages`}
                </p>
              </div>
              <div className="flex opacity-0 transition focus-within:opacity-100 group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => void duplicateDocInDB(d.id).then(refresh)}
                  className={iconButton}
                  title="Duplicate"
                >
                  <Copy size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => void downloadAtelierFile(d).catch(notifyError)}
                  className={iconButton}
                  title="Save a copy to a file"
                >
                  <Download size={14} />
                </button>
                <button type="button" onClick={() => void remove(d)} className={iconButton} title="Delete">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {docs && docs.length > SHOWN && !showAll && (
        <button type="button" onClick={() => setShowAll(true)} className={`${quietButton} mt-5`}>
          Show all {docs.length} designs
        </button>
      )}
    </section>
  );
}
