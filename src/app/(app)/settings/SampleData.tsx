"use client";
import { useState, useTransition } from "react";
import { Database } from "lucide-react";
import { loadSampleData, clearSampleData } from "@/app/actions/sample";
import { Card, SectionTitle, Badge, StatusMessage, btn, type Msg } from "@/components/ui";

/** Add or remove the sample practice (17 cases with clients, documents, meetings, hearings, invoices…). */
export default function SampleData({ loaded, isOwner }: { loaded: boolean; isOwner: boolean }) {
  const [msg, setMsg] = useState<Msg>();
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message: string }>) => start(async () => { const r = await fn(); setMsg({ ok: r.ok, text: r.message }); setConfirm(false); });
  return (
    <Card>
      <SectionTitle icon={Database} title={<span className="flex items-center gap-2">Sample data <span className="font-sans">{loaded ? <Badge tone="blue">Loaded</Badge> : <Badge>Not loaded</Badge>}</span></span>}
        subtitle="17 sample cases with clients, team, documents, meetings, hearings, tasks, invoices and client links, so every page shows a working practice." />
      {!isOwner ? <p className="text-sm text-slate-500">Only the firm owner can change this.</p>
        : loaded ? (
          confirm
            ? <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-slate-600">Remove all sample cases? Your own cases stay.</span>
                <button disabled={pending} onClick={() => run(clearSampleData)} className={btn.primary}>{pending ? "Removing…" : "Yes, clear sample data"}</button>
                <button onClick={() => setConfirm(false)} className={btn.secondary}>Cancel</button></div>
            : <button onClick={() => setConfirm(true)} className={btn.secondary}>Clear sample data</button>
        ) : <button disabled={pending} onClick={() => run(loadSampleData)} className={btn.primary}>{pending ? "Adding…" : "Load sample data"}</button>}
      <StatusMessage msg={msg} className="mt-3 text-sm" />
    </Card>
  );
}
