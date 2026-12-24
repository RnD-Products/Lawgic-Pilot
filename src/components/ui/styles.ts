// Shared class names, so every form control and button looks and behaves the same.
// Use these instead of re-typing Tailwind strings; extend with a className where a screen needs spacing.
// Colors and radii come from the tokens in src/app/globals.css.

/** Inline control (selects and inputs that sit in a row): soft grey fill, white on focus. */
export const field =
  "h-10 rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface";
/** Control under its <label> text, full width (44px tall). */
export const fieldBlock = `mt-1.5 w-full ${field} h-11`;
/** Label above a control. */
export const labelText = "text-[13px] font-medium text-slate-700";

const base = "inline-flex items-center justify-center gap-2 rounded-full font-medium transition disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none";
export const btn = {
  /** Forest-green pill, off-white text, thin darker outline and a soft top highlight. */
  primary: `${base} h-11 bg-primary px-6 text-sm text-primary-ink hover:bg-primary-hover`,
  secondary: `${base} h-11 border border-[#0c2426]/20 bg-white px-6 text-sm text-primary-ink hover:border-[#0c2426]/40 hover:bg-[#f3f5f5]`,
  smallSecondary: `${base} h-8 border border-[#0c2426]/20 bg-white px-3.5 text-xs text-primary-ink hover:border-[#0c2426]/40 hover:bg-[#f3f5f5]`,
  smallPrimary: `${base} h-8 bg-primary px-3.5 text-xs text-primary-ink hover:bg-primary-hover`,
  small: `${base} h-8 border border-line bg-surface px-3 text-xs text-ink hover:bg-slate-50`,
  danger: `${base} h-8 border border-rose-200 px-3 text-xs text-rose-700 hover:bg-rose-50`,
  ghost: `${base} h-9 px-3 text-sm text-slate-600 hover:bg-muted hover:text-ink`,
  icon: "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-slate-700 transition hover:bg-slate-50 hover:text-ink disabled:opacity-40",
  link: "text-xs font-medium text-accent-600 hover:underline disabled:opacity-50",
  dangerLink: "text-xs text-rose-600 hover:underline",
} as const;

/** Table building blocks: quiet header, roomy 56px rows, hairline dividers, no zebra. */
export const table = {
  wrap: "relative overflow-x-auto",
  table: "table-stack w-full text-[13px]",
  head: "border-y border-line text-left text-xs text-slate-500",
  // 24px at the card edges (lines up with the card title), 16px between columns.
  th: "px-4 py-3 font-medium first:pl-6 last:pr-6",
  body: "divide-y divide-line",
  row: "relative transition hover:bg-slate-50",
  td: "whitespace-nowrap px-4 py-3.5 align-middle first:pl-6 last:pr-6",
} as const;

/** Selectable rows in a side list (intake, judges, templates). Rounded, padded rows inside the card;
 *  hover is a faint grey, selected is white with a thin border and a dark left marker. */
export const listRow = (selected: boolean) =>
  `relative flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3.5 text-left text-sm transition ${
    selected
      ? "bg-canvas ring-1 ring-inset ring-line before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-full before:bg-accent-500"
      : "hover:bg-canvas"
  }`;
export const listWrap = "space-y-1 p-3"; // 12px + the row's 12px puts text on the same 24px line as the card title

/** Sign-in, sign-up, reset and invite forms all use this one field and button.
 *  The autofill part covers the blue background browsers put on saved logins. */
export const authField = "h-11 w-full rounded-full border border-[#d5d9d9] bg-white px-4 text-sm text-[#111214] placeholder:text-[#7a7d83] transition-colors hover:border-[#b9c0c0] focus:border-[#0c2426] read-only:bg-[#f3f4f5] read-only:text-[#5f6268] autofill:shadow-[inset_0_0_0_60px_#fff] autofill:[-webkit-text-fill-color:#111214]";
export const authButton = "mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary font-medium text-primary-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition hover:bg-primary-hover disabled:opacity-50";
