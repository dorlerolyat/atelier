import { create } from 'zustand';

interface Notice {
  id: number;
  message: string;
}

export const useNotices = create<{ notices: Notice[] }>()(() => ({ notices: [] }));

let nextId = 1;

export function dismissNotice(id: number): void {
  useNotices.setState((s) => ({ notices: s.notices.filter((n) => n.id !== id) }));
}

/** Show a short message that goes away by itself. */
export function notify(message: string): void {
  const id = nextId++;
  useNotices.setState((s) => ({ notices: [...s.notices.slice(-2), { id, message }] }));
  setTimeout(() => dismissNotice(id), 7000);
}

/** Report a failed action in the words of the error. */
export function notifyError(err: unknown): void {
  console.error(err);
  notify(err instanceof Error ? err.message : 'Something went wrong.');
}
