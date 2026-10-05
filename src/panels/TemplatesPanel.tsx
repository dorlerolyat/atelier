import { useState } from 'react';
import { useEditor } from '@/editor/store';
import type { TextElement } from '@/model/doc';
import { BUNDLED_TEMPLATES } from '@/templates/data';
import type { Template, TemplateCategory } from '@/templates/types';
import { templateToDoc, templateToPage } from '@/templates/utils';

export function TemplatesPanel() {
  const openDoc = useEditor((s) => s.openDoc);
  const doc = useEditor((s) => s.doc);
  const commit = useEditor((s) => s.commit);

  const [activeCategory, setActiveCategory] = useState<TemplateCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories: TemplateCategory[] = ['All', 'Social', 'Video', 'Flyer', 'Business Card', 'Presentation'];

  const filteredTemplates = BUNDLED_TEMPLATES.filter((t) => {
    const matchesCategory = activeCategory === 'All' || t.category === activeCategory;
    const matchesSearch =
      searchQuery.trim() === '' ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleApplyDoc = (t: Template) => {
    if (
      doc &&
      doc.pages.some((p) => p.elements.length > 0) &&
      !confirm('Loading this template will replace your current design canvas. Continue?')
    ) {
      return;
    }
    const newDoc = templateToDoc(t);
    openDoc(newDoc);
  };

  const handleAddPage = (t: Template) => {
    if (!doc) return;
    const page = templateToPage(t);
    commit((d) => {
      d.pages.push(page);
    });
  };

  return (
    <div className="flex h-full flex-col bg-ink-900 text-ink-100">
      {/* Header */}
      <div className="border-b border-ink-800 p-4 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-ink-400">Template Library</h2>

        {/* Search Bar */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search 50+ templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-ink-800 bg-ink-950 px-3 py-1.5 text-xs text-white placeholder-ink-500 focus:border-brand-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1.5 text-xs text-ink-500 hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                activeCategory === cat
                  ? 'bg-brand-600 text-white'
                  : 'bg-ink-950 text-ink-400 hover:bg-ink-800 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Template Grid */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredTemplates.length === 0 ? (
          <div className="py-12 text-center text-xs text-ink-500">No templates found matching your search.</div>
        ) : (
          filteredTemplates.map((t) => {
            const mainText = t.elements.find((el) => el.type === 'text') as TextElement | undefined;

            return (
              <div
                key={t.id}
                className="group relative overflow-hidden rounded-xl border border-ink-800 bg-ink-950 p-3 transition hover:border-brand-500/50 hover:shadow-lg"
              >
                {/* Visual Mini Preview Container */}
                <div
                  className="relative flex h-28 w-full items-center justify-center rounded-lg overflow-hidden border border-ink-800/80 mb-2.5 select-none"
                  style={{ backgroundColor: t.background }}
                >
                  {/* Decorative Elements preview */}
                  <div className="p-3 text-center pointer-events-none max-w-full">
                    {mainText ? (
                      <div
                        className="line-clamp-2 text-sm font-bold truncate max-w-[200px]"
                        style={{ color: mainText.color || '#FFFFFF' }}
                      >
                        {mainText.text.replace('\n', ' ')}
                      </div>
                    ) : (
                      <div className="text-xs font-semibold text-white">{t.name}</div>
                    )}
                  </div>
                  <span className="absolute bottom-1.5 right-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-medium text-ink-300 backdrop-blur-xs">
                    {t.width} × {t.height}
                  </span>
                </div>

                {/* Card Title & Category */}
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white truncate pr-2">{t.name}</h3>
                  <span className="text-[10px] font-semibold text-brand-400 uppercase tracking-wider">
                    {t.category}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyDoc(t)}
                    className="flex-1 rounded-lg bg-brand-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-brand-500"
                  >
                    Use Template
                  </button>
                  {doc && doc.pages.length > 0 && (
                    <button
                      type="button"
                      title="Insert as a new page in current document"
                      onClick={() => handleAddPage(t)}
                      className="rounded-lg border border-ink-700 bg-ink-900 px-2 py-1.5 text-[11px] font-medium text-ink-300 transition hover:border-ink-600 hover:text-white"
                    >
                      + Page
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
