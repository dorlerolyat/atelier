/** Class names shared by buttons and inputs across the app. */
const button =
  'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-40';
export const primaryButton = `${button} bg-brand-600 text-white hover:bg-brand-500`;
export const quietButton = `${button} border border-ink-700 bg-ink-800 text-ink-200 hover:border-ink-600 hover:text-white`;
export const dangerButton = `${button} bg-red-600 text-white hover:bg-red-500`;
export const iconButton =
  'inline-flex size-7 items-center justify-center rounded-md text-ink-300 transition hover:bg-ink-800 hover:text-white disabled:opacity-30 aria-pressed:bg-brand-600 aria-pressed:text-white';
export const textField =
  'w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-1.5 text-xs text-white placeholder-ink-400 focus:border-brand-500 focus:outline-none';
export const panelHeading = 'mb-2 text-xs font-semibold text-ink-300';
/** One of a few big choices in a dialog. Uses aria-pressed for the chosen one. */
export const choiceTile =
  'rounded-lg border border-ink-800 bg-ink-950 p-2 text-ink-300 transition hover:border-ink-600 hover:text-white aria-pressed:border-brand-500 aria-pressed:bg-brand-600/20 aria-pressed:text-white';
