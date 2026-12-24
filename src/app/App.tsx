import { useEffect } from 'react';
import { Badge } from '@/components/Badge';
import { PhotoCutoutCard } from '@/components/PhotoCutoutCard';
import { PresetCard } from '@/components/PresetCard';
import { useEditor } from '@/editor/store';
import { createDoc } from '@/model/factory';
import { SIZE_PRESETS, type SizePreset } from '@/model/presets';
import { useOnline, useServiceWorker, useStorageStatus } from '@/platform/hooks';
import { formatBytes } from '@/platform/storage';
import { RecentDesigns } from '@/components/RecentDesigns';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Notices } from '@/components/Notices';
import { TemplateGallery } from '@/components/TemplateGallery';
import { openTemplate } from '@/editor/templates';
import { loadBrand } from '@/platform/brand';
import { notifyError } from '@/platform/notify';
import { Editor } from './Editor';

export function App() {
  // Lives here so coming back from the editor doesn't start over.
  const sw = useServiceWorker();
  const doc = useEditor((s) => s.doc);
  const openDoc = useEditor((s) => s.openDoc);

  useEffect(() => void loadBrand().catch((err) => console.warn('Brand kit skipped:', err)), []);

  return (
    <>
      {doc ? <Editor /> : <Home sw={sw} onSelectPreset={(preset) => openDoc(createDoc(preset))} />}
      <Notices />
      <ConfirmDialog />
    </>
  );
}

interface HomeProps {
  sw: ReturnType<typeof useServiceWorker>;
  onSelectPreset: (preset: SizePreset) => void;
}

function Home({ sw, onSelectPreset }: HomeProps) {
  const online = useOnline();
  const { persist, usage } = useStorageStatus();

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between border-b border-ink-800 px-6 py-3">
        <div className="flex items-center gap-2.5">
          <img src="favicon.svg" alt="" className="size-7" />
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
          {!online && <Badge tone="muted">No internet, no problem</Badge>}
          {persist === 'best-effort' && (
            <Badge
              tone="warn"
              title="If this device runs very low on space, the browser may delete designs. Save copies of the important ones."
            >
              Save copies of important designs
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

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-12 px-6 py-10">
        <section>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">What will you design today?</h1>
          <p className="mb-6 mt-2 text-ink-300">Pick a size to start. Everything stays on this device.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {SIZE_PRESETS.map((p) => (
              <PresetCard key={p.id} preset={p} onSelect={onSelectPreset} />
            ))}
          </div>
        </section>

        <PhotoCutoutCard />

        <RecentDesigns />

        <section>
          <h2 className="mb-4 text-lg font-semibold">Start from a template</h2>
          <TemplateGallery
            className="columns-2 gap-4 sm:columns-3 lg:columns-5"
            onPick={(t) => void openTemplate(t).catch(notifyError)}
          />
        </section>
      </main>

      <footer className="flex justify-between border-t border-ink-800 px-6 py-3 text-xs text-ink-400">
        <span>
          Free and open source (AGPL-3.0). No accounts, no cloud, no tracking.{' '}
          <a href="licenses.txt" className="underline hover:text-white">
            Licenses
          </a>
        </span>
        {usage && (
          <span>
            {formatBytes(usage.usedBytes)} used of {formatBytes(usage.quotaBytes)}
          </span>
        )}
      </footer>
    </div>
  );
}
