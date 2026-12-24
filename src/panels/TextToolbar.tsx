import { useState, useRef, useEffect } from 'react';
import { FontPicker } from '@/components/FontPicker';
import type { TextElement, TextAlign } from '@/model/doc';
import { useEditor } from '@/editor/store';
import { ensureFontLoaded, findFont } from '@/model/fonts';

interface TextToolbarProps {
  element: TextElement;
}

export function TextToolbar({ element }: TextToolbarProps) {
  const updateSelected = useEditor((s) => s.updateSelected);
  const [showSpacing, setShowSpacing] = useState(false);
  const spacingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (spacingRef.current && !spacingRef.current.contains(e.target as Node)) {
        setShowSpacing(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const alignIcons: Record<TextAlign, string> = {
    left: '⯇',
    center: '≡',
    right: '⯈',
    justify: '⩵',
  };

  const nextAlign: Record<TextAlign, TextAlign> = {
    left: 'center',
    center: 'right',
    right: 'justify',
    justify: 'left',
  };

  return (
    <div className="flex items-center gap-2 text-xs">
      {/* Font Family Picker */}
      <FontPicker value={element.fontFamily} onChange={(font) => void handleFontChange(font)} />

      <div className="h-4 w-px bg-ink-800" />

      {/* Font Size Stepper */}
      <div className="flex items-center rounded border border-ink-700 bg-ink-800">
        <button
          type="button"
          onClick={() => handleSizeChange(element.fontSize - 1)}
          className="px-1.5 py-0.5 text-ink-300 hover:text-white"
          title="Decrease font size"
        >
          -
        </button>
        <input
          type="number"
          value={element.fontSize}
          onChange={(e) => handleSizeChange(parseInt(e.target.value) || element.fontSize)}
          className="w-10 text-center bg-transparent text-xs text-white focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          onClick={() => handleSizeChange(element.fontSize + 1)}
          className="px-1.5 py-0.5 text-ink-300 hover:text-white"
          title="Increase font size"
        >
          +
        </button>
      </div>

      <div className="h-4 w-px bg-ink-800" />

      {/* Text Color */}
      <label className="flex items-center gap-1 cursor-pointer text-ink-400" title="Text Color">
        <input
          type="color"
          value={element.color}
          onChange={(e) => updateSelected({ color: e.target.value }, 'color')}
          className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
        />
      </label>

      <div className="h-4 w-px bg-ink-800" />

      {/* Bold, Italic, Underline */}
      <div className="flex items-center gap-0.5 rounded border border-ink-700 bg-ink-800 p-0.5">
        <button
          type="button"
          disabled={!canBold}
          onClick={() => updateSelected({ fontWeight: element.fontWeight >= 700 ? 400 : 700 })}
          className={`px-2 py-0.5 rounded font-bold transition disabled:opacity-30 ${
            element.fontWeight >= 700 ? 'bg-brand-600 text-white' : 'text-ink-400 hover:text-white'
          }`}
          title={canBold ? 'Bold' : 'This font has no bold'}
        >
          B
        </button>
        <button
          type="button"
          disabled={!canItalic}
          onClick={() => updateSelected({ fontStyle: element.fontStyle === 'italic' ? 'normal' : 'italic' })}
          className={`px-2 py-0.5 rounded italic transition disabled:opacity-30 ${
            element.fontStyle === 'italic' ? 'bg-brand-600 text-white' : 'text-ink-400 hover:text-white'
          }`}
          title={canItalic ? 'Italic' : 'This font has no italic'}
        >
          I
        </button>
        <button
          type="button"
          onClick={() => updateSelected({ underline: !element.underline })}
          className={`px-2 py-0.5 rounded underline transition ${
            element.underline ? 'bg-brand-600 text-white' : 'text-ink-400 hover:text-white'
          }`}
          title="Underline"
        >
          U
        </button>
      </div>

      <div className="h-4 w-px bg-ink-800" />

      {/* Alignment Toggle */}
      <button
        type="button"
        onClick={() => updateSelected({ align: nextAlign[element.align] })}
        className="rounded border border-ink-700 bg-ink-800 px-2 py-1 text-ink-300 hover:text-white transition uppercase font-mono text-[11px]"
        title={`Alignment: ${element.align}`}
      >
        {alignIcons[element.align]} {element.align}
      </button>

      {/* Spacing Popover (Line Height & Letter Spacing) */}
      <div ref={spacingRef} className="relative inline-block">
        <button
          type="button"
          onClick={() => setShowSpacing(!showSpacing)}
          className={`rounded border border-ink-700 bg-ink-800 px-2 py-1 text-ink-300 hover:text-white transition ${
            showSpacing ? 'border-brand-500 text-white' : ''
          }`}
          title="Text Spacing"
        >
          ↕ Spacing
        </button>

        {showSpacing && (
          <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-lg border border-ink-700 bg-ink-900 p-3 shadow-xl space-y-3">
            <div>
              <div className="flex justify-between text-[11px] text-ink-400 mb-1">
                <span>Line Height</span>
                <span>{element.lineHeight.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="0.8"
                max="3.0"
                step="0.1"
                value={element.lineHeight}
                onChange={(e) => updateSelected({ lineHeight: parseFloat(e.target.value) })}
                className="w-full accent-brand-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-ink-400 mb-1">
                <span>Letter Spacing</span>
                <span>{element.letterSpacing}</span>
              </div>
              <input
                type="range"
                min="-50"
                max="300"
                step="10"
                value={element.letterSpacing}
                onChange={(e) => updateSelected({ letterSpacing: parseInt(e.target.value) })}
                className="w-full accent-brand-500"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
