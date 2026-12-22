"use client";
// Front-end only (demo): research saved to a case is kept in this browser.
import { createLocalStore, useLocalStore } from "./client-store";

type Saved = Record<string, string[]>; // caseId -> research case ids
const store = createLocalStore<Saved>("cd_saved_research", {});

export const useSavedResearch = () => useLocalStore(store);

export function toggleSaved(caseId: string, researchId: string) {
  const all = store.get();
  const list = all[caseId] ?? [];
  store.set({ ...all, [caseId]: list.includes(researchId) ? list.filter((x) => x !== researchId) : [...list, researchId] });
}
