"use client";
import { useEffect, useRef, useState } from "react";
import { btn } from "./styles";

/** A pill that turns on/off (filters, scopes, days). `look` keeps each screen's existing shape. */
export function ChipToggle({ on, onToggle, children, className = "rounded-full px-3 py-1 text-xs", variant = "solid", type = "button" }: {
  on: boolean; onToggle: () => void; children: React.ReactNode; className?: string; variant?: "solid" | "outline"; type?: "button" | "submit";
}) {
  const tone = variant === "solid"
    ? (on ? "bg-brand-600 text-white" : "bg-muted text-slate-600 hover:bg-slate-200")
    : (on ? "border border-brand-500 bg-brand-50 text-brand-700" : "border border-line bg-surface text-slate-500 hover:border-slate-300");
  return <button type={type} aria-pressed={on} onClick={onToggle} className={`${className} ${tone}`}>{variant === "outline" && on ? "✓ " : ""}{children}</button>;
}

/** On/off switch with real switch semantics for screen readers. */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition ${checked ? "bg-accent-600" : "bg-slate-300"}`}>
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface shadow transition ${checked ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}

export type Msg = { ok: boolean; text: string };
/** Result of an action, announced to screen readers. */
export function StatusMessage({ msg, className = "text-sm", children }: { msg?: Msg; className?: string; children?: React.ReactNode }) {
  if (!msg) return null;
  return <p className={`${className} ${msg.ok ? "text-emerald-700" : "text-rose-600"}`} role={msg.ok ? "status" : "alert"}>{msg.text}{children}</p>;
}

/**
 * Two-step button for actions that can't be undone (revoke, decline, record payment):
 * the first click asks "Sure?", the second does it. Escape or "Keep" backs out.
 */
export function ConfirmButton({ onConfirm, children, confirmLabel, className = btn.dangerLink, disabled }: {
  onConfirm: () => void; children: React.ReactNode; confirmLabel: string; className?: string; disabled?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const yes = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (asking) yes.current?.focus(); }, [asking]);
  if (!asking) return <button type="button" disabled={disabled} onClick={() => setAsking(true)} className={className}>{children}</button>;
  return (
    <span className="inline-flex items-center gap-2 text-xs" role="group" aria-label="Confirm" onKeyDown={(e) => e.key === "Escape" && setAsking(false)}>
      <button ref={yes} type="button" disabled={disabled} onClick={() => { setAsking(false); onConfirm(); }} className="rounded-md bg-rose-600 px-2 py-1 font-medium text-white hover:bg-rose-700">{confirmLabel}</button>
      <button type="button" onClick={() => setAsking(false)} className="text-slate-500 hover:text-slate-800">Keep</button>
    </span>
  );
}
