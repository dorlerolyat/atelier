import { Ban, Check, Crop, FlipHorizontal2, FlipVertical2, Shapes, SlidersHorizontal } from 'lucide-react';
import { CutoutControls } from './CutoutControls';
import { Popover, Slider, toolButton } from '@/components/Popover';
import { ShapeGlyph } from '@/components/ShapeGlyph';
import { choiceTile, iconButton } from '@/components/styles';
import { controllerRef } from '@/editor/CanvasController';
import { cropZoom, zoomCrop } from '@/model/crop';
import type { ImageElement, ImageFilters, ShapeKind } from '@/model/doc';
import { SHAPE_NAMES } from '@/model/shapes';
import { useEditor } from '@/editor/store';
import { STOCK_FILTERS } from '@/model/filterPresets';

const MASKS = (Object.keys(SHAPE_NAMES) as ShapeKind[]).filter((k) => k !== 'rect');
const ADJUSTMENTS: [keyof ImageFilters, string, number][] = [
  ['brightness', 'Brightness', -1],
  ['contrast', 'Contrast', -1],
  ['saturation', 'Color', -1],
  ['blur', 'Blur', 0],
];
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

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          aria-pressed={element.flipX}
          onClick={() => updateSelected({ flipX: !element.flipX })}
          className={iconButton}
          title="Flip left to right"
        >
          <FlipHorizontal2 size={15} />
        </button>
        <button
          type="button"
          aria-pressed={element.flipY}
          onClick={() => updateSelected({ flipY: !element.flipY })}
          className={iconButton}
          title="Flip upside down"
        >
          <FlipVertical2 size={15} />
        </button>
      </div>

      <Popover
        title="Filters and adjustments"
        label={
          <>
            <SlidersHorizontal size={15} /> Adjust
          </>
        }
      >
        <div className="grid grid-cols-3 gap-1.5">
          {STOCK_FILTERS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={ADJUSTMENTS.every(([key]) => element.filters[key] === preset.filters[key])}
              onClick={() => updateSelected({ filters: { ...preset.filters } })}
              className={choiceTile}
            >
              {preset.name}
            </button>
          ))}
        </div>
        {ADJUSTMENTS.map(([key, label, min]) => (
          <Slider
            key={key}
            label={label}
            value={element.filters[key]}
            min={min}
            max={1}
            step={0.05}
            format={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => updateSelected({ filters: { ...element.filters, [key]: v } }, 'image-filter')}
          />
        ))}
      </Popover>
    </div>
  );
}
