import { Badge } from '@/components/Badge';
import { PresetCard } from '@/components/PresetCard';
import { useEditor } from '@/editor/store';
import { createDoc } from '@/model/factory';
import { SIZE_PRESETS, type SizePreset } from '@/model/presets';
import { useOnline, useServiceWorker, useStorageStatus } from '@/platform/hooks';
import { formatBytes } from '@/platform/storage';
import { Editor } from './Editor';

export function App() {
  const online = useOnline();
  const sw = useServiceWorker();
  const { persist, usage } = useStorageStatus();
  const doc = useEditor((s) => s.doc);
  const openDoc = useEditor((s) => s.openDoc);

  const handleSelectPreset = (preset: SizePreset) => {
    const newDocument = createDoc(preset);
    openDoc(newDocument);
  };

  if (doc) {
    return <Editor />;
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between border-b border-ink-800 px-6 py-3">
        <div className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="size-7" />
          <span className="text-lg font-semibold tracking-tight">Atelier</span>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2" data-testid="status">
          {sw.offlineReady ? (
            <Badge tone="ok" title="Everything Atelier needs is cached on this device.">
              Ready offline
            </Badge>
          ) : (
            <Badge tone="muted">Preparing offline…</Badge>
          )}
          <Badge tone={online ? 'muted' : 'ok'}>{online ? 'Online' : 'Offline'}</Badge>
          {persist === 'persisted' && (
            <Badge tone="ok" title="The browser won't evict your designs.">
              Storage persisted
            </Badge>
          )}
          {persist === 'best-effort' && (
            <Badge tone="warn" title="The browser may clear designs under storage pressure. Export backups.">
              Storage not persisted
            </Badge>
          )}
        </div>
      </header>

      {sw.needRefresh && (
        <div className="flex items-center justify-center gap-3 bg-brand-600/20 px-4 py-2 text-sm">
          A new version of Atelier is available.
          <button className="rounded-md bg-brand-600 px-3 py-1 font-medium hover:bg-brand-500" onClick={sw.applyUpdate}>
            Update
          </button>
          <button className="text-ink-300 hover:text-white" onClick={sw.dismissUpdate}>
            Later
          </button>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">What will you design today?</h1>
        <p className="mt-2 text-ink-300">Pick a size to start. Everything stays on this device.</p>

        <section className="mt-8">
          <h2 className="mb-4 text-sm font-semibold tracking-wide text-ink-500 uppercase">Create a design</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {SIZE_PRESETS.map((p) => (
              <PresetCard key={p.id} preset={p} onSelect={handleSelectPreset} />
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="mb-4 text-sm font-semibold tracking-wide text-ink-500 uppercase">Recent designs</h2>
          <div className="rounded-xl border border-dashed border-ink-700 p-10 text-center text-ink-500">
            No designs yet.
          </div>
        </section>
      </main>

      <footer className="flex justify-between border-t border-ink-800 px-6 py-3 text-xs text-ink-500">
        <span>Atelier · AGPL-3.0 · No accounts, no cloud, no telemetry.</span>
        {usage && (
          <span>
            {formatBytes(usage.usedBytes)} used of {formatBytes(usage.quotaBytes)}
          </span>
        )}
      </footer>
    </div>
  );
}
