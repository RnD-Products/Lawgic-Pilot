"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { createInvoice } from "@/app/actions/cases";
import { DEFAULT_RATE, type TimeSuggestion } from "@/lib/demo/time";
import { fmtDate, money } from "@/lib/format";
import { Timer } from "lucide-react";
import { Badge, DemoBadge, SourceChips, StatusMessage, SectionTitle, EmptyState, btn, field, type Msg } from "@/components/ui";

type Row = TimeSuggestion & { state: "suggested" | "accepted" | "dismissed" | "invoiced" };

/** Suggested time entries: accept, edit or dismiss each one, then bill the accepted ones (one invoice per case). */
export default function TimeSuggestions({ suggestions, showCase = false }: { suggestions: TimeSuggestion[]; showCase?: boolean }) {
  const [rows, setRows] = useState<Row[]>(suggestions.map((s) => ({ ...s, state: "suggested" })));
  const [rate, setRate] = useState(DEFAULT_RATE);
  const [editing, setEditing] = useState<string>();
  const [msg, setMsg] = useState<Msg>();
  const [pending, start] = useTransition();
  const [showAll, setShowAll] = useState(false);
  const PAGE = 10;
  const set = (id: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const accepted = rows.filter((r) => r.state === "accepted");
  const hours = accepted.reduce((s, r) => s + r.hours, 0);

  const bill = () => start(async () => {
    const byCase = new Map<string, Row[]>();
    for (const r of accepted) byCase.set(r.caseId, [...(byCase.get(r.caseId) ?? []), r]);
    const done: string[] = [];
    for (const [caseId, items] of byCase) {
      const fd = new FormData();
      fd.set("amount", String(Math.round(items.reduce((s, r) => s + r.hours, 0) * rate * 100) / 100));
      fd.set("description", `Legal services: ${items.length} time entr${items.length === 1 ? "y" : "ies"} (${items.map((i) => i.activity).join("; ").slice(0, 160)})`);
      fd.set("account", "OPERATING");
      const r = await createInvoice(caseId, fd);
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      done.push(r.message ?? "Invoice created");
      setRows((all) => all.map((x) => (items.some((i) => i.id === x.id) ? { ...x, state: "invoiced" } : x)));
    }
    setMsg({ ok: true, text: done.join(" · ") });
  });

  const visible = rows.filter((r) => r.state !== "dismissed");
  return (
    <div>
      <SectionTitle icon={Timer} title={<span className="flex items-center gap-2">Suggested time entries <DemoBadge label="Demo estimates" /></span>}
        subtitle="From recorded meetings, hearings and documents. Nothing is billed until you accept it."
        action={<label className="flex items-center gap-2 text-[13px] text-slate-600">Rate $/h
          <input type="number" min={1} value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className={`${field} w-24`} />
        </label>} />
      {visible.length === 0 && <EmptyState compact icon={Timer} title="No suggestions yet" hint="Record a meeting, log a hearing or upload documents." />}
      <ul className="divide-y divide-line">
        {(showAll ? visible : visible.slice(0, PAGE)).map((r) => (
          <li key={r.id} className="flex flex-col gap-2 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              {editing === r.id
                ? <input aria-label="Activity" value={r.activity} onChange={(e) => set(r.id, { activity: e.target.value })} className={`${field} w-full`} />
                : <p className="font-medium">{r.activity}</p>}
              <p className="text-xs text-slate-500">{fmtDate(r.date)}{showCase && <> · <Link href={`/cases/${r.caseId}`} className="hover:underline">{r.caseTitle}</Link></>}</p>
              <SourceChips sources={[r.source]} />
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {editing === r.id
                ? <input aria-label="Hours" type="number" step={0.1} min={0.1} value={r.hours} onChange={(e) => set(r.id, { hours: Number(e.target.value) || 0 })} className={`${field} w-20`} />
                : <span className="mr-1 tabular-nums text-slate-600">{r.hours.toFixed(1)} h · <span className="font-semibold text-ink">{money(r.hours * rate)}</span></span>}
              {r.state === "invoiced" ? <Badge tone="green">Invoiced</Badge> : r.state === "accepted" ? (
                <><Badge tone="blue">Accepted</Badge><button onClick={() => set(r.id, { state: "suggested" })} className="text-xs text-slate-500 hover:underline">Undo</button></>
              ) : (
                <>
                  <button onClick={() => { set(r.id, { state: "accepted" }); setEditing(undefined); }} className={btn.smallPrimary}>Accept</button>
                  <button onClick={() => setEditing(editing === r.id ? undefined : r.id)} className={btn.small}>{editing === r.id ? "Done" : "Edit"}</button>
                  <button onClick={() => set(r.id, { state: "dismissed" })} className="h-8 rounded-full px-2 text-xs text-slate-500 hover:text-rose-600">Dismiss</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      {visible.length > PAGE && (
        <button onClick={() => setShowAll(!showAll)} className={`mt-2 ${btn.ghost}`}>{showAll ? "Show fewer" : `Show all ${visible.length}`}</button>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <span className="text-sm">{accepted.length} accepted · {hours.toFixed(1)} h · <b>{money(hours * rate)}</b></span>
        <button disabled={!accepted.length || pending} onClick={bill} className={btn.primary}>{pending ? "Creating invoice…" : "Add accepted to invoice"}</button>
      </div>
      <StatusMessage msg={msg} className="mt-2 text-sm" />
    </div>
  );
}
