import { useState } from 'react';
import { FileImage, PencilLine } from 'lucide-react';
import { useEditor } from '@/editor/store';
import {
  parseDocxToDocumentPage,
  parseDocumentToContainer,
  parseMarkdownToDocumentPage,
  parsePdfToDocumentPage,
} from '@/platform/docImport';
import { notifyError } from '@/platform/notify';
import { Dialog } from './Dialog';
import { choiceTile, primaryButton, quietButton } from './styles';

interface ImportDocModalProps {
  file: File | null;
  onClose: () => void;
}

export function ImportDocModal({ file, onClose }: ImportDocModalProps) {
  const doc = useEditor((s) => s.doc);
  const addElements = useEditor((s) => s.addElements);
  const commit = useEditor((s) => s.commit);

  const [mode, setMode] = useState<'container' | 'pages'>('pages');
  const [importing, setImporting] = useState<boolean>(false);

  const setActivePage = useEditor((s) => s.setActivePage);

  if (!file || !doc) return null;

  const fileName = file.name;
  const isPdf = fileName.toLowerCase().endsWith('.pdf');

  const handleImport = async () => {
    setImporting(true);
    try {
      if (mode === 'container') {
        // Embed document preview as container
        const docEl = await parseDocumentToContainer(file, doc.width, doc.height);
        addElements([docEl]);
      } else {
        // Extract document as continuous vertical document workspace page
        let docWorkspacePage;
        if (isPdf) {
          const buffer = await file.arrayBuffer();
          docWorkspacePage = await parsePdfToDocumentPage(buffer, 1, 10000);
        } else if (fileName.toLowerCase().endsWith('.docx')) {
          const buffer = await file.arrayBuffer();
          docWorkspacePage = await parseDocxToDocumentPage(buffer, doc.width, doc.height, 40, 1, 10000);
        } else {
          const text = await file.text();
          docWorkspacePage = parseMarkdownToDocumentPage(text, doc.width, doc.height, 40, 1, 10000);
        }

        if (docWorkspacePage) {
          const newPageId = docWorkspacePage.id;
          commit((d) => {
            if (d.pages.length === 1 && d.pages[0]?.elements.length === 0) {
              d.pages = [docWorkspacePage];
            } else {
              d.pages.push(docWorkspacePage);
            }
          });
          setActivePage(newPageId);
        }
      }
      onClose();
    } catch (err) {
      notifyError(err);
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog title="Import a document" onClose={onClose}>
      <div className="space-y-4 text-xs">
        <p className="truncate text-ink-300">{fileName}</p>
        <button
          type="button"
          aria-pressed={mode === 'pages'}
          onClick={() => setMode('pages')}
          className={`${choiceTile} flex w-full items-start gap-3 p-3.5 text-left`}
        >
          <PencilLine size={18} className="mt-0.5 shrink-0 text-brand-300" />
          <span>
            <span className="block font-semibold text-white">Text I can edit</span>
            <span className="text-ink-300">Headings and paragraphs become text boxes on a new page.</span>
          </span>
        </button>
        <button
          type="button"
          aria-pressed={mode === 'container'}
          onClick={() => setMode('container')}
          className={`${choiceTile} flex w-full items-start gap-3 p-3.5 text-left`}
        >
          <FileImage size={18} className="mt-0.5 shrink-0 text-brand-300" />
          <span>
            <span className="block font-semibold text-white">A picture of the document</span>
            <span className="text-ink-300">Goes on this page as one item. You can flip through its pages.</span>
          </span>
        </button>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={quietButton}>
            Cancel
          </button>
          <button
            type="button"
            data-testid="submit-import-doc"
            disabled={importing}
            onClick={() => void handleImport()}
            className={primaryButton}
          >
            {importing ? 'Importing…' : 'Import'}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
