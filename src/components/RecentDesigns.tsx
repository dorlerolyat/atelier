import { useEffect, useState, useRef } from 'react';
import type { Doc } from '@/model/doc';
import { useEditor } from '@/editor/store';
import { externalizeImages } from '@/platform/assets';
import { deleteDocFromDB, duplicateDocInDB, listDocsFromDB, saveDocToDB, withFreeId } from '@/platform/db';
import { downloadAtelierFile, parseAtelierFile } from '@/platform/fileIO';

function formatRelativeTime(timestamp: number, now: number): string {
  const diffMs = now - timestamp;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}

export function RecentDesigns() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const openDoc = useEditor((s) => s.openDoc);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    void listDocsFromDB().then((list) => {
      if (active) {
        setDocs(list);
        setLoading(false);
        setNow(Date.now());
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const refreshList = async () => {
    setLoading(true);
    const list = await listDocsFromDB();
    setDocs(list);
    setLoading(false);
    setNow(Date.now());
  };

  const handleOpen = async (doc: Doc) => {
    openDoc(await externalizeImages(doc));
  };

  const handleDuplicate = async (doc: Doc) => {
    await duplicateDocInDB(doc.id);
    await refreshList();
  };

  const handleDelete = async (doc: Doc) => {
    if (confirm(`Are you sure you want to delete "${doc.title}"?`)) {
      await deleteDocFromDB(doc.id);
      await refreshList();
    }
  };

  const handleExport = (doc: Doc) => {
    void downloadAtelierFile(doc);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const importedDoc = await withFreeId(await parseAtelierFile(file));
      await saveDocToDB(importedDoc);
      openDoc(importedDoc);
    } catch (err) {
      alert(`Failed to import file: ${(err as Error).message}`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Hidden File Input for Import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".atelier,.json,application/x-atelier"
        onChange={handleImportFile}
        className="hidden"
      />

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide text-ink-500 uppercase">Recent designs ({docs.length})</h2>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded border border-ink-700 bg-ink-900 px-3 py-1 text-xs font-medium text-ink-300 hover:border-brand-500 hover:text-white transition"
        >
          📂 Import .atelier file
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-dashed border-ink-800 p-8 text-center text-xs text-ink-500">
          Loading saved designs…
        </div>
      ) : docs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ink-700 p-10 text-center text-ink-500">
          No saved designs yet. Pick a preset above to create your first design!
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {docs.map((d) => (
            <div
              key={d.id}
              className="group flex flex-col justify-between rounded-xl bg-ink-900 p-4 text-left ring-1 ring-ink-800 transition hover:ring-brand-500/60"
            >
              <div className="cursor-pointer" onClick={() => void handleOpen(d)}>
                <div className="mb-3 flex aspect-video items-center justify-center rounded-lg bg-ink-950 p-2 ring-1 ring-ink-800 transition group-hover:scale-[1.02]">
                  <div
                    className="size-full rounded-sm shadow-inner flex items-center justify-center text-[10px] text-ink-500"
                    style={{ backgroundColor: d.pages[0]?.background || '#ffffff' }}
                  >
                    {d.pages[0]?.elements.length || 0} elements
                  </div>
                </div>
                <h3 className="truncate font-semibold text-white text-sm group-hover:text-brand-300">{d.title}</h3>
                <div className="mt-1 flex items-center justify-between text-xs text-ink-500">
                  <span>
                    {d.width} × {d.height} {d.unit}
                  </span>
                  <span>{formatRelativeTime(d.updatedAt, now)}</span>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="mt-4 flex items-center justify-between border-t border-ink-800 pt-3 text-xs">
                <button
                  type="button"
                  onClick={() => void handleOpen(d)}
                  className="font-medium text-brand-400 hover:text-brand-300"
                >
                  Edit
                </button>
                <div className="flex items-center gap-2 text-ink-400">
                  <button
                    type="button"
                    onClick={() => void handleDuplicate(d)}
                    className="hover:text-white"
                    title="Duplicate"
                  >
                    📋
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport(d)}
                    className="hover:text-white"
                    title="Export .atelier file"
                  >
                    💾
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(d)}
                    className="hover:text-red-400"
                    title="Delete design"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
