import { X } from 'lucide-react';
import { dismissNotice, useNotices } from '@/platform/notify';

export function Notices() {
  const notices = useNotices((s) => s.notices);
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-16 z-[60] flex flex-col items-center gap-2"
    >
      {notices.map((n) => (
        <div
          key={n.id}
          className="pointer-events-auto flex max-w-md items-center gap-3 rounded-lg border border-ink-700 bg-ink-800 px-4 py-2.5 text-sm text-white shadow-2xl"
        >
          {n.message}
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => dismissNotice(n.id)}
            className="text-ink-400 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
