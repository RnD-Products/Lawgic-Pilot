"use client";
import { useEffect } from "react";

/** ⌘K / Ctrl+K (or "/") jumps to the workspace search box from anywhere in the app. */
export default function SearchShortcut() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        const box = document.getElementById("global-search") as HTMLInputElement | null;
        if (!box) return;
        e.preventDefault(); box.focus(); box.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
