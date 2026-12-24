import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Minus,
  MoveVertical,
  Plus,
  Underline,
  type LucideIcon,
} from 'lucide-react';
import { PaintPicker } from '@/components/PaintPicker';
import { FontPicker } from '@/components/FontPicker';
import { Popover, Slider } from '@/components/Popover';
import { iconButton } from '@/components/styles';
import type { TextElement, TextAlign } from '@/model/doc';
import { useEditor } from '@/editor/store';
import { ensureFontLoaded, findFont } from '@/model/fonts';

const ALIGN: Record<TextAlign, { icon: LucideIcon; next: TextAlign }> = {
  left: { icon: AlignLeft, next: 'center' },
  center: { icon: AlignCenter, next: 'right' },
  right: { icon: AlignRight, next: 'justify' },
  justify: { icon: AlignJustify, next: 'left' },
};

interface TextToolbarProps {
  element: TextElement;
}

export function TextToolbar({ element }: TextToolbarProps) {
  const updateSelected = useEditor((s) => s.updateSelected);
  const font = findFont(element.fontFamily);
  const canBold = !font || font.weights.some((w) => w >= 700);
  const canItalic = !font || font.italics.length > 0;

  const handleFontChange = async (fontFamily: string) => {
    await ensureFontLoaded(fontFamily);
    updateSelected({ fontFamily });
  };

  const handleSizeChange = (newSize: number) => {
    const size = Math.max(6, Math.min(500, newSize));
    updateSelected({ fontSize: size });
  };

  const { icon: AlignIcon, next } = ALIGN[element.align];

  return (
    <div className="flex items-center gap-2">
      <FontPicker value={element.fontFamily} onChange={(font) => void handleFontChange(font)} />

      <div className="flex items-center rounded-md border border-ink-700">
        <button
          type="button"
          onClick={() => handleSizeChange(element.fontSize - 1)}
          className={iconButton}
          title="Decrease font size"
        >
          <Minus size={13} />
        </button>
        <input
          type="number"
          aria-label="Font size"
          value={element.fontSize}
          onChange={(e) => handleSizeChange(parseInt(e.target.value) || element.fontSize)}
          className="w-9 bg-transparent text-center tabular-nums text-white [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <button
          type="button"
          onClick={() => handleSizeChange(element.fontSize + 1)}
          className={iconButton}
          title="Increase font size"
        >
          <Plus size={13} />
        </button>
      </div>

      <PaintPicker
        title="Text Color"
        color={element.color}
        gradient={element.gradient}
        onChange={(color, gradient) => updateSelected({ color, gradient }, 'color')}
      />

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          disabled={!canBold}
          aria-pressed={element.fontWeight >= 700}
          onClick={() => updateSelected({ fontWeight: element.fontWeight >= 700 ? 400 : 700 })}
          className={iconButton}
          title={canBold ? 'Bold' : 'This font has no bold'}
        >
          <Bold size={15} />
        </button>
        <button
          type="button"
          disabled={!canItalic}
          aria-pressed={element.fontStyle === 'italic'}
          onClick={() => updateSelected({ fontStyle: element.fontStyle === 'italic' ? 'normal' : 'italic' })}
          className={iconButton}
          title={canItalic ? 'Italic' : 'This font has no italic'}
        >
          <Italic size={15} />
        </button>
        <button
          type="button"
          aria-pressed={element.underline}
          onClick={() => updateSelected({ underline: !element.underline })}
          className={iconButton}
          title="Underline"
        >
          <Underline size={15} />
        </button>
        <button
          type="button"
          onClick={() => updateSelected({ align: next })}
          className={iconButton}
          title={`Alignment: ${element.align}`}
        >
          <AlignIcon size={15} />
        </button>
        <Popover title="Text Spacing" buttonClass={iconButton} label={<MoveVertical size={15} />}>
          <Slider
            label="Line height"
            value={element.lineHeight}
            min={0.8}
            max={3}
            step={0.05}
            format={(v) => v.toFixed(2)}
            onChange={(lineHeight) => updateSelected({ lineHeight }, 'line-height')}
          />
          <Slider
            label="Letter spacing"
            value={element.letterSpacing}
            min={-50}
            max={500}
            step={10}
            onChange={(letterSpacing) => updateSelected({ letterSpacing }, 'letter-spacing')}
          />
        </Popover>
      </div>
    </div>
  );
}
