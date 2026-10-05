import { useState, useRef } from 'react';
import { useEditor } from '@/editor/store';
import { createImage } from '@/model/factory';

interface UploadedAsset {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
}

export function UploadsPanel() {
  const doc = useEditor((s) => s.doc);
  const addElements = useEditor((s) => s.addElements);
  const [assets, setAssets] = useState<UploadedAsset[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!doc) return null;

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        const src = e.target?.result as string;
        const img = new Image();
        img.onload = () => {
          const newAsset: UploadedAsset = {
            id: Math.random().toString(36).slice(2),
            name: file.name,
            src,
            width: img.naturalWidth || 400,
            height: img.naturalHeight || 400,
          };
          setAssets((prev) => [newAsset, ...prev]);
        };
        img.src = src;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleInsertImage = (asset: UploadedAsset) => {
    const el = createImage(doc, asset.src, asset.width, asset.height, asset.name);
    addElements([el]);
  };

  return (
    <div className="p-4 space-y-4 overflow-y-auto max-h-full">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">Uploads</h3>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />

      {/* Upload Drag & Drop Area */}
      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-ink-700 bg-ink-950 p-6 text-center transition hover:border-brand-500 hover:bg-ink-900 cursor-pointer"
      >
        <span className="text-2xl mb-1">🖼️</span>
        <span className="text-xs font-semibold text-white">Upload files</span>
        <span className="mt-1 text-[11px] text-ink-500">Click or drag images here</span>
      </div>

      {/* Asset Gallery */}
      <div className="space-y-2">
        <h4 className="text-[11px] font-semibold text-ink-400">Your Images ({assets.length})</h4>
        {assets.length === 0 ? (
          <div className="rounded-lg bg-ink-950 p-4 text-center text-xs text-ink-500">No uploaded images yet.</div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {assets.map((asset) => (
              <button
                key={asset.id}
                onClick={() => handleInsertImage(asset)}
                className="group relative flex aspect-square overflow-hidden rounded-lg bg-ink-950 ring-1 ring-ink-800 transition hover:ring-brand-500"
              >
                <img
                  src={asset.src}
                  alt={asset.name}
                  className="size-full object-cover transition group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
