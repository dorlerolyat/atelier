import { useState, useRef, useEffect } from 'react';
import { Ban, Check, Crop, Shapes } from 'lucide-react';
import { CutoutControls } from './CutoutControls';
import { Popover, Slider, toolButton } from '@/components/Popover';
import { ShapeGlyph } from '@/components/ShapeGlyph';
import { controllerRef } from '@/editor/CanvasController';
import { cropZoom, zoomCrop } from '@/model/crop';
import type { ImageElement, ShapeKind } from '@/model/doc';
import { SHAPE_NAMES } from '@/model/shapes';
import { useEditor } from '@/editor/store';
import { STOCK_FILTERS } from '@/model/filterPresets';

const MASKS = (Object.keys(SHAPE_NAMES) as ShapeKind[]).filter((k) => k !== 'rect');
const maskButton =
  'aspect-square rounded-md p-1.5 text-ink-300 transition hover:bg-ink-800 hover:text-white aria-pressed:bg-brand-600 aria-pressed:text-white';

function CropControls({ element }: ImageToolbarProps) {
  const updateSelected = useEditor((s) => s.updateSelected);
  const setCropping = useEditor((s) => s.setCropping);
  const natural = controllerRef.current?.naturalSize(element.id);
  if (!natural) return null;
  const box = { width: element.w, height: element.h };
  const zoom = Math.max(1, cropZoom(element.crop, natural, box));

  return (
    <div className="flex items-center gap-4">
      <span className="text-ink-300">Drag the picture to position it. Drag its edges to crop.</span>
      <label className="flex items-center gap-2 text-ink-300">
        Zoom
        <input
          type="range"
          aria-label="Zoom picture"
          min={1}
          max={Math.max(5, zoom)}
          step={0.05}
          value={zoom}
          onChange={(e) =>
            updateSelected({ crop: zoomCrop(element.crop, natural, box, parseFloat(e.target.value)) }, 'crop-zoom')
          }
          className="w-36 cursor-pointer accent-brand-500"
        />
      </label>
      <button type="button" className={toolButton} aria-pressed onClick={() => setCropping(null)}>
        <Check size={15} /> Done
      </button>
    </div>
  );
}

interface ImageToolbarProps {
  element: ImageElement;
}

export function ImageToolbar({ element }: ImageToolbarProps) {
  const updateSelected = useEditor((s) => s.updateSelected);
  const cropping = useEditor((s) => s.croppingId === element.id);
  const setCropping = useEditor((s) => s.setCropping);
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

  if (cropping) return <CropControls element={element} />;

  const setMask = (mask: ShapeKind | null) => updateSelected({ mask });

  return (
    <div className="flex items-center gap-2 text-xs select-none">
      {element.src && <CutoutControls element={element} />}
      {element.src && !element.locked && (
        <button
          type="button"
          onClick={() => setCropping(element.id)}
          className={toolButton}
          title="Crop (or double-click the picture)"
        >
          <Crop size={15} /> Crop
        </button>
      )}

      <Popover
        title="Shape and corners"
        label={
          <>
            <Shapes size={15} /> Shape
          </>
        }
      >
        <div className="grid grid-cols-6 gap-1.5">
          <button
            type="button"
            aria-label="No shape"
            title="No shape"
            aria-pressed={!element.mask}
            onClick={() => setMask(null)}
            className={maskButton}
          >
            <Ban className="size-full" />
          </button>
          {MASKS.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-label={`${SHAPE_NAMES[kind]} mask`}
              title={SHAPE_NAMES[kind]}
              aria-pressed={element.mask === kind}
              onClick={() => setMask(kind)}
              className={maskButton}
            >
              <ShapeGlyph shape={kind} className="size-full" />
            </button>
          ))}
        </div>
        {(!element.mask || element.mask === 'rect') && (
          <Slider
            label="Rounded corners"
            value={element.cornerRadius}
            min={0}
            max={Math.round(Math.min(element.w, element.h) / 2)}
            format={(v) => `${v} px`}
            onChange={(cornerRadius) => updateSelected({ cornerRadius }, 'corner-radius')}
          />
        )}
      </Popover>

      <div className="h-4 w-px bg-ink-800" />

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
          Filters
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
