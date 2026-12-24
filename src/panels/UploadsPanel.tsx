import { useEffect, useRef, useState } from 'react';
import { FileText, ImagePlus, X } from 'lucide-react';
import { ImportDocModal } from '@/components/ImportDocModal';
import { ASSET_DRAG_TYPE, insertAsset, notifyLibraryChanged, onLibraryChanged } from '@/editor/insert';
import { addAsset, assetRef, listLibrary, removeFromLibrary, resolveSrc, type Asset } from '@/platform/assets';
import { notifyError } from '@/platform/notify';

function Thumbnail({ asset }: { asset: Asset }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let live = true;
    resolveSrc(assetRef(asset.id)).then((u) => live && setUrl(u), console.warn);
    return () => void (live = false);
  }, [asset.id]);
  return url ? <img src={url} alt="" draggable={false} className="size-full object-cover" /> : null;
}

const dropBox =
  'flex w-full flex-col items-center gap-1 rounded-xl border border-dashed border-ink-700 bg-ink-950 p-4 text-center transition hover:border-brand-500 hover:bg-ink-900';

export function UploadsPanel() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [docFile, setDocFile] = useState<File | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const docInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    const refresh = () => void listLibrary().then((list) => live && setAssets(list), notifyError);
    refresh();
    const stop = onLibraryChanged(refresh);
    return () => {
      live = false;
      stop();
    };
  }, []);

  const upload = async (files: File[]) => {
    for (const file of files) {
      try {
        await addAsset(file, file.name, true);
      } catch (err) {
        notifyError(err);
      }
    }
    notifyLibraryChanged();
  };

  const remove = async (asset: Asset) => {
    await removeFromLibrary(asset.id);
    notifyLibraryChanged();
  };

  return (
    <div className="h-full space-y-4 overflow-y-auto p-4">
      <input
        ref={imageInput}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          void upload(Array.from(e.target.files ?? []));
          e.target.value = ''; // Lets the same file be picked again.
        }}
      />
      <input
        ref={docInput}
        type="file"
        accept=".pdf,.docx,.md,.txt"
        className="hidden"
        onChange={(e) => {
          setDocFile(e.target.files?.[0] ?? null);
          e.target.value = '';
        }}
      />

      <button
        type="button"
        onClick={() => imageInput.current?.click()}
        onDrop={(e) => {
          e.preventDefault();
          void upload(Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/')));
        }}
        className={dropBox}
      >
        <ImagePlus size={20} className="text-brand-300" />
        <span className="text-xs font-semibold text-white">Upload images</span>
        <span className="text-[11px] text-ink-400">Or drop and paste them right onto the page</span>
      </button>

      <button
        type="button"
        onClick={() => docInput.current?.click()}
        onDrop={(e) => {
          e.preventDefault();
          setDocFile(e.dataTransfer.files[0] ?? null);
        }}
        className={dropBox}
      >
        <FileText size={20} className="text-brand-300" />
        <span className="text-xs font-semibold text-white">Import a document</span>
        <span className="text-[11px] text-ink-400">PDF, Word, Markdown or text</span>
      </button>

      <section>
        <h3 className="mb-2 text-xs font-semibold text-ink-300">Your images</h3>
        {assets.length === 0 ? (
          <p className="text-xs text-ink-400">Images you add are kept here, on this device, for all your designs.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {assets.map((asset) => (
              <div key={asset.id} className="group relative">
                <button
                  type="button"
                  draggable
                  title={asset.name}
                  aria-label={`Add ${asset.name}`}
                  onClick={() => insertAsset(asset)}
                  onDragStart={(e) => e.dataTransfer.setData(ASSET_DRAG_TYPE, asset.id)}
                  className="block aspect-square w-full overflow-hidden rounded-lg bg-ink-950 ring-1 ring-ink-800 transition hover:ring-brand-500"
                >
                  <Thumbnail asset={asset} />
                </button>
                <button
                  type="button"
                  title="Remove from uploads (designs keep it)"
                  aria-label={`Remove ${asset.name} from uploads`}
                  onClick={() => void remove(asset)}
                  className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white opacity-0 transition hover:bg-red-600 focus:opacity-100 group-hover:opacity-100"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <ImportDocModal file={docFile} onClose={() => setDocFile(null)} />
    </div>
  );
}
