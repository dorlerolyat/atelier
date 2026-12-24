import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

/** Modal built on the browser's own <dialog>, which keeps focus inside and the page behind inert. */
export function Dialog({ title, onClose, children, className = 'w-full max-w-md' }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // Editor shortcuts must not act on the design behind the dialog.
      onKeyDown={(e) => e.stopPropagation()}
      className={`m-auto max-h-[92vh] rounded-2xl border border-ink-700 bg-ink-900 p-5 text-ink-100 shadow-2xl select-none backdrop:bg-black/70 ${className}`}
    >
      <header className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-base font-semibold text-white">{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="text-ink-400 hover:text-white">
          <X size={18} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
