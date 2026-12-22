"use client";
// Front-end only: the firm's jurisdiction & language choice is kept in this browser.
// Dockets & e-filing and the settings preview format dates and money with it; other screens keep US formatting for now.
import { createLocalStore, useLocalStore } from "./client-store";
import { COUNTRIES, type CountryCode } from "./demo/settings";

export type LocalePrefs = { country: CountryCode; region: string; dateStyle: "medium" | "numeric"; language: string };
export const DEFAULT_PREFS: LocalePrefs = { country: "US", region: "California", dateStyle: "medium", language: "en" };
const store = createLocalStore<LocalePrefs>("cd_locale", DEFAULT_PREFS, (v) => ({ ...DEFAULT_PREFS, ...(v as Partial<LocalePrefs>) }));

export function useLocalePrefs(): LocalePrefs {
  return { ...DEFAULT_PREFS, ...useLocalStore(store) };
}
export const saveLocalePrefs = (p: LocalePrefs) => store.set(p);

export function formatters(p: LocalePrefs) {
  const c = COUNTRIES[p.country] ?? COUNTRIES.US;
  return {
    date: (d?: string | null) => d ? new Date(d.length === 10 ? d + "T00:00:00" : d).toLocaleDateString(c.locale, p.dateStyle === "numeric" ? { day: "2-digit", month: "2-digit", year: "numeric" } : { day: "numeric", month: "short", year: "numeric" }) : "—",
    money: (n: number) => n.toLocaleString(c.locale, { style: "currency", currency: c.currency, maximumFractionDigits: 0 }),
    terms: c.terms,
  };
}
export function useFmt() { return formatters(useLocalePrefs()); }
