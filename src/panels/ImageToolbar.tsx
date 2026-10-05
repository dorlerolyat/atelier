import { useState, useRef, useEffect } from 'react';
import type { ImageElement } from '@/model/doc';
import { useEditor } from '@/editor/store';

interface ImageToolbarProps {
  element: ImageElement;
}

export function ImageToolbar({ element }: ImageToolbarProps) {
  const updateSelected = useEditor((s) => s.updateSelected);
  const [showFilters, setShowFilters] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setShowFilters(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFilterChange = (key: keyof ImageElement['filters'], value: number) => {
    updateSelected(
      {
        filters: {
          ...element.filters,
          [key]: value,
        },
      },
      'image-filter',
    );
  };

  const handleResetFilters = () => {
    updateSelected({
      filters: { brightness: 0, contrast: 0, saturation: 0, blur: 0 },
    });
  };

  return (
    <div className="flex items-center gap-2 text-xs">
      {/* Flip H / Flip V */}
      <div className="flex items-center gap-0.5 rounded border border-ink-700 bg-ink-800 p-0.5">
        <button
          type="button"
          onClick={() => updateSelected({ flipX: !element.flipX })}
          className={`px-2 py-1 rounded transition ${
            element.flipX ? 'bg-brand-600 text-white' : 'text-ink-300 hover:text-white'
          }`}
          title="Flip Horizontally"
        >
          ⇄ Flip H
        </button>
        <button
          type="button"
          onClick={() => updateSelected({ flipY: !element.flipY })}
          className={`px-2 py-1 rounded transition ${
            element.flipY ? 'bg-brand-600 text-white' : 'text-ink-300 hover:text-white'
          }`}
          title="Flip Vertically"
        >
          ⇅ Flip V
        </button>
      </div>

      <div className="h-4 w-px bg-ink-800" />

      {/* Image Filters Popover */}
      <div ref={filterRef} className="relative inline-block">
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className={`rounded border border-ink-700 bg-ink-800 px-2.5 py-1 text-ink-300 hover:text-white transition ${
            showFilters ? 'border-brand-500 text-white' : ''
          }`}
          title="Image Adjustments & Filters"
        >
          🎨 Adjust & Filters
        </button>

        {showFilters && (
          <div className="absolute left-0 top-full z-50 mt-1 w-64 rounded-lg border border-ink-700 bg-ink-900 p-3 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-ink-800 pb-2">
              <span className="text-xs font-semibold text-white">Image Adjustments</span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[10px] text-brand-400 hover:text-brand-300"
              >
                Reset All
              </button>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-ink-400 mb-1">
                <span>Brightness</span>
                <span>{Math.round(element.filters.brightness * 100)}%</span>
              </div>
              <input
                type="range"
                min="-1"
                max="1"
                step="0.05"
                value={element.filters.brightness}
                onChange={(e) => handleFilterChange('brightness', parseFloat(e.target.value))}
                className="w-full accent-brand-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-ink-400 mb-1">
                <span>Contrast</span>
                <span>{Math.round(element.filters.contrast * 100)}%</span>
              </div>
              <input
                type="range"
                min="-1"
                max="1"
                step="0.05"
                value={element.filters.contrast}
                onChange={(e) => handleFilterChange('contrast', parseFloat(e.target.value))}
                className="w-full accent-brand-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-ink-400 mb-1">
                <span>Saturation</span>
                <span>{Math.round(element.filters.saturation * 100)}%</span>
              </div>
              <input
                type="range"
                min="-1"
                max="1"
                step="0.05"
                value={element.filters.saturation}
                onChange={(e) => handleFilterChange('saturation', parseFloat(e.target.value))}
                className="w-full accent-brand-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-ink-400 mb-1">
                <span>Blur</span>
                <span>{Math.round(element.filters.blur * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={element.filters.blur}
                onChange={(e) => handleFilterChange('blur', parseFloat(e.target.value))}
                className="w-full accent-brand-500"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
