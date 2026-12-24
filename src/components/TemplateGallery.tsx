import { useMemo, useState } from 'react';
import { FilePlus2 } from 'lucide-react';
import { templatePreview } from '@/editor/templates';
import { TEMPLATES } from '@/templates';
import { TEMPLATE_CATEGORIES, type Template, type TemplateCategory } from '@/templates/types';
import { searchTemplates } from '@/templates/utils';
import { PageThumb } from './PageThumb';
import { textField } from './styles';

interface TemplateGalleryProps {
  onPick: (template: Template) => void;
  /** Adds a second button to each template, for placing it on a new page. */
  onAddPage?: (template: Template) => void;
  /** Column layout of the pictures. */
  className: string;
}

const chip =
  'rounded-full border border-ink-700 px-2.5 py-1 text-xs text-ink-300 transition hover:text-white aria-pressed:border-brand-500 aria-pressed:bg-brand-600/25 aria-pressed:text-white';

export function TemplateGallery({ onPick, onAddPage, className }: TemplateGalleryProps) {
  const [category, setCategory] = useState<TemplateCategory>();
  const [query, setQuery] = useState('');
  const found = useMemo(() => searchTemplates(TEMPLATES, query, category), [query, category]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <input
          type="search"
          placeholder="Search templates"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={`${textField} mr-2 max-w-72`}
        />
        <button type="button" aria-pressed={!category} onClick={() => setCategory(undefined)} className={chip}>
          All
        </button>
        {TEMPLATE_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => setCategory(category === c ? undefined : c)}
            className={chip}
          >
            {c}
          </button>
        ))}
      </div>

      {!found.length && <p className="text-xs text-ink-300">No template matches that. Try another word.</p>}
      <div className={className}>
        {found.map((t) => {
          const preview = templatePreview(t);
          return (
            <div key={t.id} className="group relative mb-4 break-inside-avoid">
              <button
                type="button"
                aria-label={`Use template ${t.name}`}
                onClick={() => onPick(t)}
                className="block w-full overflow-hidden rounded-lg ring-1 ring-ink-800 transition hover:ring-2 hover:ring-brand-500"
              >
                <PageThumb doc={preview} page={preview.pages[0]!} className="block w-full" />
              </button>
              {onAddPage && (
                <button
                  type="button"
                  title="Add as a new page"
                  aria-label={`Add ${t.name} as a new page`}
                  onClick={() => onAddPage(t)}
                  className="absolute right-1.5 top-1.5 rounded-md bg-ink-950/85 p-1.5 text-white opacity-0 transition hover:bg-brand-600 focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <FilePlus2 size={14} />
                </button>
              )}
              <p className="mt-1 truncate text-xs text-ink-300">
                {t.name}
                {t.pages.length > 1 && ` · ${t.pages.length} pages`}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
