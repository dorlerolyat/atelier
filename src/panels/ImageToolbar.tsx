import { useState, useRef, useEffect } from 'react';
import type { ImageElement } from '@/model/doc';
import { useEditor } from '@/editor/store';

interface ImageToolbarProps {
  element: ImageElement;
}

export interface FilterPreset {
  id: string;
  name: string;
  icon: string;
  filters: {
    brightness: number;
    contrast: number;
    saturation: number;
    blur: number;
  };
}

export const STOCK_FILTERS: FilterPreset[] = [
  { id: 'normal', name: 'Normal', icon: '✨', filters: { brightness: 0, contrast: 0, saturation: 0, blur: 0 } },
  { id: 'grayscale', name: 'B & W', icon: '🖤', filters: { brightness: 0, contrast: 0.1, saturation: -1, blur: 0 } },
  { id: 'sepia', name: 'Sepia', icon: '📜', filters: { brightness: 0.1, contrast: 0.2, saturation: -0.4, blur: 0 } },
  { id: 'vivid', name: 'Vivid', icon: '⚡', filters: { brightness: 0.05, contrast: 0.25, saturation: 0.5, blur: 0 } },
  { id: 'warm', name: 'Warm', icon: '🌅', filters: { brightness: 0.1, contrast: 0.05, saturation: 0.3, blur: 0 } },
  { id: 'cool', name: 'Cool', icon: '❄️', filters: { brightness: -0.05, contrast: 0.15, saturation: -0.25, blur: 0 } },
  { id: 'noir', name: 'Noir', icon: '📽️', filters: { brightness: -0.1, contrast: 0.4, saturation: -1, blur: 0 } },
  { id: 'soft', name: 'Soft Focus', icon: '🌫️', filters: { brightness: 0.05, contrast: -0.1, saturation: 0.1, blur: 0.25 } },
  { id: 'dramatic', name: 'Dramatic', icon: '🌗', filters: { brightness: -0.05, contrast: 0.45, saturation: 0.2, blur: 0 } },
];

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

  const handleApplyPreset = (presetFilters: ImageElement['filters']) => {
    updateSelected({
      filters: { ...presetFilters },
    });
  };

  const handleResetFilters = () => {
    updateSelected({
      filters: { brightness: 0, contrast: 0, saturation: 0, blur: 0 },
    });
  };

  return (
    <div className="flex items-center gap-2 text-xs select-none">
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

      {/* Image Filters & Presets Popover */}
      <div ref={filterRef} className="relative inline-block">
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className={`rounded border border-ink-700 bg-ink-800 px-2.5 py-1 text-ink-300 hover:text-white transition ${
            showFilters ? 'border-brand-500 text-white' : ''
          }`}
          title="Image Adjustments & Stock Filters"
        >
          🎨 Stock Filters & Adjust
        </button>

        {showFilters && (
          <div className="absolute left-0 top-full z-50 mt-1 w-72 rounded-xl border border-ink-700 bg-ink-900 p-3 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-ink-800 pb-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider">Stock Filters</span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[10px] text-brand-400 hover:text-brand-300 font-semibold"
              >
                Reset All
              </button>
            </div>

            {/* Stock Preset Gallery */}
            <div>
              <div className="grid grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                {STOCK_FILTERS.map((p) => {
                  const isActive =
                    element.filters.brightness === p.filters.brightness &&
                    element.filters.contrast === p.filters.contrast &&
                    element.filters.saturation === p.filters.saturation &&
                    element.filters.blur === p.filters.blur;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleApplyPreset(p.filters)}
                      className={`flex items-center gap-1.5 rounded-lg border p-1.5 text-left transition ${
                        isActive
                          ? 'border-brand-500 bg-brand-600/20 text-white'
                          : 'border-ink-800 bg-ink-950 text-ink-300 hover:border-ink-700 hover:text-white'
                      }`}
                    >
                      <span className="text-sm">{p.icon}</span>
                      <span className="text-[11px] font-medium truncate">{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-ink-800 pt-2 space-y-2">
              <span className="text-[11px] font-bold text-ink-400 uppercase tracking-wider block">Manual Sliders</span>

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
                  className="w-full accent-brand-500 cursor-pointer"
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
                  className="w-full accent-brand-500 cursor-pointer"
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
                  className="w-full accent-brand-500 cursor-pointer"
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
                  className="w-full accent-brand-500 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
