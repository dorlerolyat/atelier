import { useState, useRef } from 'react';
import { useEditor } from '@/editor/store';
import { createImage } from '@/model/factory';
import { parseDocxToPages, parseMarkdownToPages, parsePdfToPages } from '@/platform/docImport';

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
  const commit = useEditor((s) => s.commit);
  const [assets, setAssets] = useState<UploadedAsset[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const imageInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  if (!doc) return null;

  const handleImageFiles = (files: FileList | null) => {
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

  const handleDocumentFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file) return;
    const name = file.name.toLowerCase();

    setIsImporting(true);
    setStatusMsg(`Importing ${file.name}...`);

    try {
      if (name.endsWith('.pdf')) {
        const buffer = await file.arrayBuffer();
        const res = await parsePdfToPages(buffer);
        commit((d) => {
          d.pages.push(...res.pages);
        });
        setStatusMsg(`Imported ${res.pages.length} PDF pages!`);
      } else if (name.endsWith('.docx')) {
        const buffer = await file.arrayBuffer();
        const pages = await parseDocxToPages(buffer, doc.width, doc.height);
        commit((d) => {
          d.pages.push(...pages);
        });
        setStatusMsg(`Imported ${pages.length} document pages!`);
      } else if (name.endsWith('.md') || name.endsWith('.txt')) {
        const text = await file.text();
        const pages = parseMarkdownToPages(text, doc.width, doc.height);
        commit((d) => {
          d.pages.push(...pages);
        });
        setStatusMsg(`Imported ${pages.length} markdown pages!`);
      } else {
        alert('Unsupported file format. Please upload PDF, DOCX, Markdown (.md), or TXT files.');
      }
    } catch (err) {
      alert(`Failed to import document: ${(err as Error).message}`);
    } finally {
      setIsImporting(false);
      setTimeout(() => setStatusMsg(''), 4000);
    }
  };

  const handleInsertImage = (asset: UploadedAsset) => {
    const el = createImage(doc, asset.src, asset.width, asset.height, asset.name);
    addElements([el]);
  };

  return (
    <div className="p-4 space-y-4 overflow-y-auto max-h-full text-ink-100 select-none">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-400">Media & Documents</h3>

      {/* Hidden File Inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleImageFiles(e.target.files)}
        className="hidden"
      />
      <input
        ref={docInputRef}
        type="file"
        accept=".pdf,.docx,.md,.txt"
        onChange={(e) => void handleDocumentFiles(e.target.files)}
        className="hidden"
      />

      {/* Document Import Box */}
      <div
        onClick={() => docInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleDocumentFiles(e.dataTransfer.files);
        }}
        className="flex flex-col items-center justify-center rounded-xl border border-brand-500/40 bg-brand-950/30 p-4 text-center transition hover:border-brand-400 hover:bg-brand-900/20 cursor-pointer"
      >
        <span className="text-2xl mb-1">📄</span>
        <span className="text-xs font-bold text-brand-300">Import Document</span>
        <span className="mt-1 text-[10px] text-ink-400">
          Upload PDF, Word (.docx), Markdown (.md), or TXT as project pages
        </span>
      </div>

      {statusMsg && (
        <div className="rounded-lg bg-brand-600/20 border border-brand-500/40 p-2 text-center text-xs font-medium text-brand-300">
          {isImporting ? '⏳ ' : '✓ '}
          {statusMsg}
        </div>
      )}

      {/* Image Upload Box */}
      <div
        onClick={() => imageInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleImageFiles(e.dataTransfer.files);
        }}
        className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-ink-700 bg-ink-950 p-5 text-center transition hover:border-ink-500 hover:bg-ink-900 cursor-pointer"
      >
        <span className="text-xl mb-1">🖼️</span>
        <span className="text-xs font-semibold text-white">Upload Images</span>
        <span className="mt-1 text-[10px] text-ink-500">PNG, JPG, SVG, WebP</span>
      </div>

      {/* Asset Gallery */}
      <div className="space-y-2">
        <h4 className="text-[11px] font-semibold text-ink-400">Your Uploads ({assets.length})</h4>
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
