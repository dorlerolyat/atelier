import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Plus, X } from 'lucide-react';
import { FontPicker } from '@/components/FontPicker';
import { panelHeading, quietButton } from '@/components/styles';
import { insertAsset } from '@/editor/insert';
import { activePage, useEditor } from '@/editor/store';
import { DEFAULT_FONT, loadFont } from '@/model/fonts';
import { addAsset, assetRef, getAsset, resolveSrc } from '@/platform/assets';
import { updateBrand, useBrand } from '@/platform/brand';
import { notify, notifyError } from '@/platform/notify';

const save = (patch: Parameters<typeof updateBrand>[0]) => void updateBrand(patch).catch(notifyError);
const removeBadge =
  'absolute -right-1 -top-1 rounded-full bg-ink-700 p-0.5 text-white opacity-0 transition hover:bg-red-600 focus-visible:opacity-100 group-hover:opacity-100';

function Logo({ src }: { src: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let live = true;
    resolveSrc(src).then((u) => live && setUrl(u), console.warn);
    return () => void (live = false);
  }, [src]);
  return url ? <img src={url} alt="" className="max-h-full max-w-full object-contain" /> : null;
}

/** Use the brand fonts on the open page: the heading font for its largest text, the body font for the rest. */
function applyFonts(headingFont: string | null, bodyFont: string | null) {
  const state = useEditor.getState();
  const texts = activePage(state)?.elements.filter((e) => e.type === 'text') ?? [];
  if (!texts.length) {
    notify('There is no text on this page yet.');
    return;
  }
  const largest = Math.max(...texts.map((t) => t.fontSize));
  state.updateElements(
    Object.fromEntries(
      texts.flatMap((t) => {
        const fontFamily = t.fontSize >= largest * 0.6 ? headingFont : bodyFont;
        return fontFamily ? [[t.id, { fontFamily }]] : [];
      }),
    ),
  );
}

export function BrandPanel() {
  const { colors, headingFont, bodyFont, logos } = useBrand();
  const [draft, setDraft] = useState('#7c3aed');
  const logoInput = useRef<HTMLInputElement>(null);

  const addLogos = async (files: File[]) => {
    try {
      const added = [];
      for (const file of files) added.push(assetRef((await addAsset(file, file.name, false)).id));
      await updateBrand({ logos: [...new Set([...logos, ...added])] });
    } catch (err) {
      notifyError(err);
    }
  };
  const placeLogo = async (ref: string) => {
    const asset = await getAsset(ref);
    if (asset) insertAsset(asset);
  };
  const pickFont = (key: 'headingFont' | 'bodyFont') => (family: string) => {
    void loadFont({ fontFamily: family, fontWeight: 400, fontStyle: 'normal' });
    save({ [key]: family });
  };

  return (
    <div className="h-full space-y-6 overflow-y-auto p-4 text-xs">
      <p className="text-ink-300">Your colors, fonts and logos, ready in every design on this device.</p>

      <section>
        <h3 className={panelHeading}>Colors</h3>
        <div className="grid grid-cols-6 gap-2">
          {colors.map((c) => (
            <div key={c} className="group relative">
              <div title={c} className="aspect-square rounded-lg ring-1 ring-white/20" style={{ background: c }} />
              <button
                type="button"
                aria-label={`Remove ${c}`}
                onClick={() => save({ colors: colors.filter((x) => x !== c) })}
                className={removeBadge}
              >
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input
            type="color"
            aria-label="New brand color"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="h-8 w-12 cursor-pointer rounded-md border-0 bg-transparent p-0"
          />
          <button
            type="button"
            disabled={colors.includes(draft)}
            onClick={() => save({ colors: [...colors, draft] })}
            className={quietButton}
          >
            <Plus size={14} /> Add color
          </button>
        </div>
      </section>

      <section>
        <h3 className={panelHeading}>Fonts</h3>
        <div className="space-y-2">
          {(
            [
              ['headingFont', 'Headings', headingFont],
              ['bodyFont', 'Body text', bodyFont],
            ] as const
          ).map(([key, label, value]) => (
            <div key={key} className="flex items-center justify-between text-ink-200">
              {label}
              <FontPicker value={value ?? DEFAULT_FONT} onChange={pickFont(key)} align="right" />
            </div>
          ))}
        </div>
        <button
          type="button"
          disabled={!headingFont && !bodyFont}
          onClick={() => applyFonts(headingFont, bodyFont)}
          className={`${quietButton} mt-3 w-full`}
        >
          Use these fonts on this page
        </button>
      </section>

      <section>
        <h3 className={panelHeading}>Logos</h3>
        <input
          ref={logoInput}
          type="file"
          accept="image/*"
          multiple
          aria-label="Choose logos"
          className="hidden"
          onChange={(e) => {
            void addLogos(Array.from(e.target.files ?? []));
            e.target.value = '';
          }}
        />
        <div className="grid grid-cols-2 gap-2">
          {logos.map((ref, i) => (
            <div key={ref} className="group relative">
              <button
                type="button"
                aria-label={`Add logo ${i + 1} to the page`}
                onClick={() => void placeLogo(ref).catch(notifyError)}
                className="flex aspect-square w-full items-center justify-center rounded-lg bg-[repeating-conic-gradient(#fff_0_25%,#e5e7eb_0_50%)] bg-[length:16px_16px] p-3 ring-1 ring-ink-800 transition hover:ring-2 hover:ring-brand-500"
              >
                <Logo src={ref} />
              </button>
              <button
                type="button"
                aria-label={`Remove logo ${i + 1}`}
                onClick={() => save({ logos: logos.filter((x) => x !== ref) })}
                className={removeBadge}
              >
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => logoInput.current?.click()} className={`${quietButton} mt-2 w-full`}>
          <ImagePlus size={14} /> Add a logo
        </button>
      </section>
    </div>
  );
}
