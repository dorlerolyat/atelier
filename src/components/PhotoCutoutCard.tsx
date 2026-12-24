import { useRef, useState } from 'react';
import { WandSparkles } from 'lucide-react';
import { imageFiles } from '@/editor/insert';
import { cutOutPhoto } from '@/editor/photo';
import { notifyError } from '@/platform/notify';
import { primaryButton } from './styles';

/** Home screen shortcut: pick or drop a photo and get it back without its background. */
export function PhotoCutoutCard() {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const start = (file: File | undefined) => file && void cutOutPhoto(file).catch(notifyError);

  return (
    <section
      aria-label="Remove a photo's background"
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        start(imageFiles(e.dataTransfer)[0]);
      }}
      className={`flex flex-wrap items-center gap-x-6 gap-y-4 rounded-2xl p-6 ring-1 transition ${
        over ? 'bg-brand-600/30 ring-brand-500' : 'bg-brand-600/15 ring-brand-500/40'
      }`}
    >
      <div className="min-w-64 flex-1">
        <h2 className="text-lg font-semibold">Remove a photo&apos;s background</h2>
        <p className="mt-1 text-sm text-ink-200">
          It happens on this device, so your photo is never uploaded. The first time downloads the remover (about 68
          MB); after that it works without internet.
        </p>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label="Photo to cut out"
        className="hidden"
        onChange={(e) => {
          start(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <button type="button" onClick={() => input.current?.click()} className={primaryButton}>
        <WandSparkles size={15} /> Choose a photo
      </button>
    </section>
  );
}
