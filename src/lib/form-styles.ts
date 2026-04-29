export const inputClass =
  "mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-violet-500/70 focus:ring-2 focus:ring-violet-500/20 dark:border-slate-600 dark:bg-slate-950/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-violet-400/60 dark:focus:ring-violet-400/18";

export const labelClass = "block text-sm font-medium text-slate-700 dark:text-slate-300";

const buttonPrimaryBase =
  "inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-violet-600 to-indigo-700 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-900/25 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:opacity-50 dark:shadow-violet-950/50 dark:focus-visible:ring-offset-slate-950";

/** Full-width primary (forms). */
export const buttonPrimaryClass = `${buttonPrimaryBase} w-full`;

/** Inline-width primary (cards, toolbars). */
export const buttonPrimaryNarrowClass = buttonPrimaryBase;

export const buttonSecondaryClass =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800";
