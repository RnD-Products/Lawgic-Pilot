"use client";
// A tiny localStorage-backed store for front-end-only state (demo preferences and saved items).
// Every component using it re-renders on change, in this tab (custom event) and in other tabs ("storage" event).
import { useSyncExternalStore } from "react";

export type LocalStore<T> = { key: string; fallback: T; get: () => T; set: (value: T) => void; subscribe: (cb: () => void) => () => void; raw: () => string };

export function createLocalStore<T>(key: string, fallback: T, parse: (raw: unknown) => T = (v) => v as T): LocalStore<T> {
  const event = `cd-store:${key}`;
  const raw = () => (typeof window === "undefined" ? "" : localStorage.getItem(key) ?? "");
  const decode = (s: string): T => { if (!s) return fallback; try { return parse(JSON.parse(s)); } catch { return fallback; } };
  return {
    key, fallback, raw,
    get: () => decode(raw()),
    set: (value) => { localStorage.setItem(key, JSON.stringify(value)); window.dispatchEvent(new Event(event)); },
    subscribe: (cb) => {
      window.addEventListener("storage", cb); window.addEventListener(event, cb);
      return () => { window.removeEventListener("storage", cb); window.removeEventListener(event, cb); };
    },
  };
}

/** Read a store and re-render when it changes. The server render (and first paint) uses the fallback. */
export function useLocalStore<T>(store: LocalStore<T>): T {
  const s = useSyncExternalStore(store.subscribe, store.raw, () => "");
  if (!s) return store.fallback;
  try { return JSON.parse(s) as T; } catch { return store.fallback; }
}
