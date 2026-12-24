import { useState } from 'react';
import { Ban, QrCode, Squircle } from 'lucide-react';
import { PaintPicker } from '@/components/PaintPicker';
import { Popover, Slider, toolButton } from '@/components/Popover';
import { iconButton, primaryButton, textField } from '@/components/styles';
import { useEditor } from '@/editor/store';
import type { ShapeElement, SvgElement } from '@/model/doc';
import { qrScansReliably, qrSvg } from '@/model/qr';
import { notifyError } from '@/platform/notify';

function QrControls({ element }: { element: SvgElement }) {
  const updateSelected = useEditor((s) => s.updateSelected);
  const [text, setText] = useState(element.qr ?? '');
  return (
    <>
      <Popover
        title="What the QR code opens"
        label={
          <>
            <QrCode size={15} /> Edit link
          </>
        }
      >
        {(close) => (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                updateSelected({ qr: text.trim(), svgString: qrSvg(text.trim()) });
                close();
              } catch (err) {
                notifyError(err);
              }
            }}
          >
            <input
              autoFocus
              aria-label="Link or text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className={textField}
            />
            <button type="submit" className={`${primaryButton} w-full`}>
              Update QR code
            </button>
          </form>
        )}
      </Popover>
      {!qrScansReliably(element.fill, element.background) && (
        <span className="text-amber-300">Phones may not scan these colors. Use a dark code on a light background.</span>
      )}
    </>
  );
}

export function ShapeToolbar({ element }: { element: ShapeElement | SvgElement }) {
  const updateSelected = useEditor((s) => s.updateSelected);

  return (
    <div className="flex items-center gap-2">
      {element.type === 'shape' ? (
        <PaintPicker
          title="Fill Color"
          label="Fill"
          color={element.fill}
          gradient={element.gradient}
          onChange={(fill, gradient) => updateSelected({ fill, gradient }, 'fill-color')}
        />
      ) : (
        <>
          <PaintPicker
            title="Fill Color"
            label="Color"
            solidOnly
            color={element.fill}
            onChange={(fill) => updateSelected({ fill }, 'fill-color')}
          />
          <PaintPicker
            title="Color behind it"
            label="Background"
            solidOnly
            color={element.background ?? 'transparent'}
            onChange={(background) => updateSelected({ background }, 'svg-background')}
          />
          {element.background && (
            <button
              type="button"
              className={iconButton}
              title="Remove the background"
              onClick={() => updateSelected({ background: null })}
            >
              <Ban size={15} />
            </button>
          )}
          {element.qr !== undefined && <QrControls element={element} />}
        </>
      )}

      {element.type === 'shape' && (
        <>
          <PaintPicker
            title="Border Color"
            label="Border"
            solidOnly
            color={element.stroke ?? 'transparent'}
            // A border with no width would look like nothing happened.
            onChange={(stroke) => updateSelected({ stroke, strokeWidth: element.strokeWidth || 4 }, 'stroke-color')}
          />
          {element.stroke && (
            <input
              type="number"
              aria-label="Border width"
              title="Border width"
              min={0}
              max={200}
              value={element.strokeWidth}
              onChange={(e) =>
                updateSelected({ strokeWidth: Math.max(0, parseInt(e.target.value) || 0) }, 'stroke-width')
              }
              className="h-7 w-14 rounded-md border border-ink-700 bg-ink-950 text-center text-white"
            />
          )}
        </>
      )}

      {element.type === 'shape' && element.shape === 'rect' && (
        <Popover title="Rounded corners" buttonClass={toolButton} label={<Squircle size={15} />}>
          <Slider
            label="Rounded corners"
            value={element.cornerRadius}
            min={0}
            max={Math.round(Math.min(element.w, element.h) / 2)}
            format={(v) => `${v} px`}
            onChange={(cornerRadius) => updateSelected({ cornerRadius }, 'corner-radius')}
          />
        </Popover>
      )}
    </div>
  );
}
