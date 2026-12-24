"use client";
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

// Lets a detail page (case, client, recording) put its real name in the top bar title.
let current: { path: string; name: string } | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

export function usePageName(path: string) {
  const v = useSyncExternalStore(subscribe, () => current, () => null);
  return v && v.path === path ? v.name : null;
}

export default function PageName({ name }: { name: string }) {
  const path = usePathname();
  useEffect(() => {
    current = { path, name }; emit();
    return () => { if (current?.path === path) { current = null; emit(); } };
  }, [path, name]);
  return null;
}
