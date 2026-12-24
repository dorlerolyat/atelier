import { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { CURATED_FONTS, ensureFontLoaded, type FontCategory, type FontMeta } from '@/model/fonts';
import { useBrand } from '@/platform/brand';

interface FontPickerProps {
  value: string;
  onChange: (fontFamily: string) => void;
  align?: 'left' | 'right';
}

const CATEGORIES: { id: FontCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'sans-serif', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'display', label: 'Display' },
  { id: 'handwriting', label: 'Handwriting' },
  { id: 'monospace', label: 'Mono' },
];

export function FontPicker({ value, onChange, align = 'left' }: FontPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<FontCategory | 'all'>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  const currentFont = CURATED_FONTS.find((f) => f.family === value || f.name === value) ?? CURATED_FONTS[0]!;

  const { headingFont, bodyFont } = useBrand();
  const brandFonts = [headingFont, bodyFont];
  // Brand fonts come first.
  const ordered = [...CURATED_FONTS].sort((a, b) => +brandFonts.includes(b.family) - +brandFonts.includes(a.family));
  const filtered = ordered.filter((f) => {
    const matchesSearch = f.name.toLowerCase().includes(search.toLowerCase());
    const matchesCat = category === 'all' || f.category === category;
    return matchesSearch && matchesCat;
  });

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = async (font: FontMeta) => {
    await ensureFontLoaded(font.family);
    onChange(font.family);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-8 items-center justify-between gap-2 rounded border border-ink-700 bg-ink-800 px-2.5 text-xs text-white transition hover:border-brand-500 focus:outline-none min-w-[130px]"
      >
        <span className="truncate" style={{ fontFamily: currentFont.family }}>
          {currentFont.name}
        </span>
        <ChevronDown size={14} className="text-ink-400" />
      </button>

      {isOpen && (
        <div
          className={`absolute top-full z-50 mt-1 w-64 rounded-lg border border-ink-700 bg-ink-900 p-2 shadow-xl ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          {/* Search bar */}
          <input
            type="text"
            placeholder="Search fonts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded border border-ink-700 bg-ink-950 px-2.5 py-1 text-xs text-white placeholder-ink-500 focus:border-brand-500 focus:outline-none"
            autoFocus
          />

          {/* Category filter tabs */}
          <div className="mt-2 flex flex-wrap gap-1 border-b border-ink-800 pb-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                  category === cat.id ? 'bg-brand-600/30 text-brand-300' : 'text-ink-400 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Font List */}
          <div className="mt-2 max-h-56 overflow-y-auto space-y-0.5">
            {filtered.length === 0 ? (
              <div className="p-3 text-center text-xs text-ink-500">No fonts found</div>
            ) : (
              filtered.map((font) => (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => void handleSelect(font)}
                  className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs transition ${
                    font.family === value
                      ? 'bg-brand-600/20 text-brand-300 font-semibold'
                      : 'text-ink-200 hover:bg-ink-800 hover:text-white'
                  }`}
                >
                  <span style={{ fontFamily: font.family }} className="text-sm">
                    {font.name}
                  </span>
                  <span className="text-[10px] capitalize text-ink-400">
                    {brandFonts.includes(font.family) ? 'Brand' : font.category}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
