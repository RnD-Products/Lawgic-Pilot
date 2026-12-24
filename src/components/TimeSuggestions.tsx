"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { createInvoice } from "@/app/actions/cases";
import { handledTimeEntries, markTimeEntries } from "@/app/actions/time";
import { DEFAULT_RATE, type TimeSuggestion } from "@/lib/demo/time";
import { fmtDate, money } from "@/lib/format";
import { Timer } from "lucide-react";
import { Badge, DemoBadge, SourceChips, StatusMessage, SectionTitle, EmptyState, btn, field, toast, type Msg } from "@/components/ui";

type Row = TimeSuggestion & { state: "suggested" | "accepted" | "dismissed" | "invoiced" };

/** Suggested time entries: accept, edit or dismiss each one, then bill the accepted ones (one invoice per case). */
export default function TimeSuggestions({ suggestions, showCase = false, defaultRate = DEFAULT_RATE }: { suggestions: TimeSuggestion[]; showCase?: boolean; defaultRate?: number }) {
  const [rows, setRows] = useState<Row[]>(suggestions.map((s) => ({ ...s, state: "suggested" })));
  const [rate, setRate] = useState(defaultRate);
  const [editing, setEditing] = useState<string>();
  const [msg, setMsg] = useState<Msg>();
  const [pending, start] = useTransition();
  const [showAll, setShowAll] = useState(false);
  const [view, setView] = useState<"open" | "billed" | "dismissed">("open");
  const [loaded, setLoaded] = useState(false);
  // Entries billed or dismissed earlier (saved on the server) never come back as suggestions.
  useEffect(() => {
    let live = true;
    handledTimeEntries().then((h) => {
      if (!live) return;
      setRows((r) => r.map((x) => (h[x.id] === "billed" ? { ...x, state: "invoiced" } : h[x.id] === "dismissed" ? { ...x, state: "dismissed" } : x)));
      setLoaded(true);
    }).catch(() => setLoaded(true));
    return () => { live = false; };
  }, []);
  const dismiss = (id: string) => {
    set(id, { state: "dismissed" });
    void markTimeEntries([id], "dismiss");
    toast("Entry dismissed", { action: { label: "Undo", run: () => { set(id, { state: "suggested" }); void markTimeEntries([id], "restore"); } } });
  };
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
      try { await markTimeEntries(items.map((i) => i.id), "bill"); }
      catch (e) { return setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not bill these entries" }); }
      const r = await createInvoice(caseId, fd);
      if (!r.ok) { await markTimeEntries(items.map((i) => i.id), "restore"); return setMsg({ ok: false, text: r.error }); }
      done.push(r.message ?? "Invoice created");
      setRows((all) => all.map((x) => (items.some((i) => i.id === x.id) ? { ...x, state: "invoiced" } : x)));
    }
    setMsg({ ok: true, text: `${done.join(" · ")}. Saved as a draft: review and send it from Billing.` });
    toast(done.length === 1 ? "Draft invoice created" : `${done.length} draft invoices created`);
  });

  const open = rows.filter((r) => r.state !== "dismissed" && r.state !== "invoiced");
  const billedRows = rows.filter((r) => r.state === "invoiced"), dismissedRows = rows.filter((r) => r.state === "dismissed");
  const billedCount = billedRows.length;
  const visible = view === "billed" ? billedRows : view === "dismissed" ? dismissedRows : open;
  const restore = (id: string) => { set(id, { state: "suggested" }); void markTimeEntries([id], "restore"); toast("Entry moved back to review"); };
  if (!loaded) return <div aria-busy="true" className="space-y-3"><div className="h-6 w-56 animate-pulse rounded bg-muted" />{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />)}</div>;
  return (
    <div>
      <SectionTitle icon={Timer} title={<span className="flex items-center gap-2">Suggested time entries <DemoBadge label="Demo estimates" /></span>}
        subtitle="From recorded meetings, hearings and documents. Nothing is billed until you accept it."
        action={<label className="flex items-center gap-2 text-[13px] text-slate-600">Rate $/h
          <input type="number" min={1} value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className={`${field} w-24`} />
        </label>} />
      <div role="tablist" aria-label="Time entries" className="mb-3 flex flex-wrap gap-1">
        {([["open", "To review", open.length], ["billed", "Billed", billedRows.length], ["dismissed", "Dismissed", dismissedRows.length]] as const).map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={view === k} onClick={() => { setView(k); setShowAll(false); }}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs transition ${view === k ? "bg-[#0c2426] font-medium text-white" : "bg-muted text-slate-600 hover:bg-slate-200"}`}>
            {label}<span className={`tabular-nums ${view === k ? "text-white/70" : "text-slate-400"}`}>{n}</span>
          </button>
        ))}
      </div>
      {view !== "open" && visible.length === 0 && <EmptyState compact icon={Timer} title={view === "billed" ? "Nothing billed yet" : "Nothing dismissed"} hint={view === "billed" ? "Entries you add to an invoice show here, so you can always see what was billed." : "Entries you dismiss show here. You can move them back to review."} />}
      {view === "open" && visible.length === 0 && <EmptyState compact icon={Timer} title={billedCount ? "All caught up" : "No suggestions yet"} hint={billedCount ? `${billedCount} entr${billedCount === 1 ? "y has" : "ies have"} been billed. New suggestions appear after meetings, hearings and uploads.` : "Record a meeting, log a hearing or upload documents."} />}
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
              {r.state === "invoiced" ? <Badge tone="green" dot>Billed</Badge> : r.state === "dismissed" ? (
                <><Badge tone="slate">Dismissed</Badge><button onClick={() => restore(r.id)} className={btn.small}>Move back to review</button></>
              ) : r.state === "accepted" ? (
                <><Badge tone="blue">Accepted</Badge><button onClick={() => set(r.id, { state: "suggested" })} className="text-xs text-slate-500 hover:underline">Undo</button></>
              ) : (
                <>
                  <button onClick={() => { set(r.id, { state: "accepted" }); setEditing(undefined); }} className={btn.smallPrimary}>Accept</button>
                  <button onClick={() => setEditing(editing === r.id ? undefined : r.id)} className={btn.small}>{editing === r.id ? "Done" : "Edit"}</button>
                  <button onClick={() => dismiss(r.id)} className="h-8 rounded-full px-2 text-xs text-slate-500 hover:text-rose-600">Dismiss</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      {visible.length > PAGE && (
        <button onClick={() => setShowAll(!showAll)} className={`mt-2 ${btn.ghost}`}>{showAll ? "Show fewer" : `Show all ${visible.length}`}</button>
      )}
      {view === "open" && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <span className="text-sm">{accepted.length} accepted · {hours.toFixed(1)} h · <b>{money(hours * rate)}</b></span>
        {accepted.length > 0 && <button disabled={pending} onClick={bill} className={btn.primary}>{pending ? "Creating draft invoice…" : `Add ${accepted.length} accepted to draft invoice`}</button>}
      </div>}
      <StatusMessage msg={msg} className="mt-2 text-sm" />
    </div>
  );
}
