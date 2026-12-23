"use client";
import { FileText, Scale, Check, CalendarDays, MessageSquareText, FolderOpen, Receipt, HelpCircle, Milestone } from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { stagesFor, money, fmtDate, daysSince } from "@/lib/format";
import { payInvoice } from "@/app/actions/share";
import { clientMessages, clientSend, clientUpload } from "@/app/actions/messages";
import MessageThread from "@/components/MessageThread";
import { Toaster } from "@/components/ui/Toast";
import { MessagesSquare } from "lucide-react";
import { Card, Badge, SectionTitle, StatTile, EmptyState } from "@/components/ui";

export type ClientCase = {
  title: string; firm: string; area: string; stage?: string; nextDate?: string; nextEvent?: string; court?: string;
  updates?: { id: string; date: string; text: string }[];
  stats?: { daysOpen: string; hearings: number; documents: number };
  documents?: { id: string; name: string }[];
  invoices?: { id: string; number: string; amount: number; due?: string; status: string }[];
};

export default function ClientView({ token, c, paid, demoPayments }: { token: string; c: ClientCase; paid: boolean; demoPayments: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const stages = stagesFor(c.area);
  const idx = c.stage ? stages.indexOf(c.stage as (typeof stages)[number]) : -1;

  return (
    <div className="min-h-screen bg-canvas">
    <Toaster />
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4">
        <span className="flex items-center gap-2.5"><Scale size={26} strokeWidth={2} aria-hidden className="shrink-0 text-[#40ce82]" /><span className="font-semibold">{c.firm}</span></span>
        <Badge tone="blue">Secure client view</Badge>
      </div>
    </header>
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <p className="text-sm text-slate-500">Your case</p>
        <h1 className="text-[1.6rem] font-semibold tracking-tight">{c.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{c.area}</p>
      </div>
      {paid && <p className="mb-5 rounded-xl bg-surface px-4 py-2.5 text-sm text-slate-700">Thank you, your payment was received. It can take a moment to show as paid.</p>}
      <div className="space-y-5">
        {c.stage && (
          <Card>
            <SectionTitle icon={Milestone} title="Where your case is" subtitle={idx >= 0 ? `Step ${idx + 1} of ${stages.length}: ${c.stage}` : undefined} />
            <ol className="grid gap-2 sm:flex sm:gap-0">
              {stages.map((st, i) => (
                <li key={st} aria-current={i === idx ? "step" : undefined} className="flex flex-1 items-center gap-2 sm:flex-col sm:items-start">
                  <div className="flex w-full items-center">
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${i < idx ? "bg-brand-600 text-white" : i === idx ? "bg-brand-600 text-white ring-4 ring-brand-100" : "bg-muted text-slate-500 ring-1 ring-line"}`}>{i < idx ? <Check size={13} aria-hidden /> : i + 1}</span>
                    {i < stages.length - 1 && <span aria-hidden className={`mx-2 hidden h-0.5 flex-1 rounded-full sm:block ${i < idx ? "bg-brand-600" : "bg-line"}`} />}
                  </div>
                  <span className={`text-xs ${i === idx ? "font-semibold text-ink" : "text-slate-500"}`}>{st}</span>
                </li>
              ))}
            </ol>
          </Card>
        )}
        {c.nextDate && (
          <Card className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"><CalendarDays size={22} aria-hidden /></span>
            <div><p className="text-sm text-slate-500">Next court date</p><p className="text-xl font-semibold">{fmtDate(c.nextDate)}</p><p className="text-sm text-slate-600">{[c.nextEvent, c.court].filter(Boolean).join(" · ")}</p></div>
          </Card>
        )}
        <Card>
          <SectionTitle icon={MessagesSquare} title={`Messages with ${c.firm}`} subtitle="Ask a question or send a document. Your lawyer is notified." />
          <MessageThread me="client" otherName={c.firm} load={() => clientMessages(token)} send={(t) => clientSend(token, t)} upload={(fd) => clientUpload(token, fd)} docHref={(id) => `/api/share/${token}/documents/${id}`} />
        </Card>
        {c.updates && (
          <Card>
            <SectionTitle icon={MessageSquareText} title="Updates from your lawyer" />
            {c.updates.length === 0 && <EmptyState compact icon={MessageSquareText} title="No updates yet" />}
            <ol className="relative space-y-5 border-l border-line pl-5">{c.updates.map((u) => (
              <li key={u.id} className="relative text-sm">
                <span aria-hidden className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-brand-500 ring-4 ring-surface" />
                <span className="text-xs font-medium text-slate-500">{fmtDate(u.date)}</span><p className="mt-0.5 text-slate-700">{u.text}</p>
              </li>
            ))}</ol>
          </Card>
        )}
        {c.stats && (
          <Card className="grid grid-cols-3 gap-2 p-3">
            <StatTile label="Days since opening" value={daysSince(c.stats.daysOpen)} />
            <StatTile label="Hearings held" value={c.stats.hearings} />
            <StatTile label="Documents shared" value={c.stats.documents} />
          </Card>
        )}
        {c.documents && (
          <Card>
            <SectionTitle icon={FolderOpen} title="Documents" subtitle={`${c.documents.length} shared with you`} />
            {c.documents.length === 0 && <EmptyState compact icon={FolderOpen} title="No documents shared yet" />}
            <ul className="divide-y divide-line text-sm">{c.documents.map((d) => <li key={d.id} className="py-2.5"><a href={`/api/share/${token}/documents/${d.id}`} className="inline-flex items-center gap-2 hover:text-brand-600"><FileText size={15} aria-hidden className="text-slate-400" />{d.name}</a></li>)}</ul>
          </Card>
        )}
        {c.invoices && c.invoices.length > 0 && (
          <Card>
            <SectionTitle icon={Receipt} title="Invoices" />
            <ul className="divide-y divide-line">
              {c.invoices.map((i) => (
                <li key={i.id} className="flex items-center justify-between py-3 text-sm">
                  <span>{i.number} · due {fmtDate(i.due)}</span>
                  <span className="flex items-center gap-3 font-semibold tabular-nums">{money(i.amount)}
                    {i.status === "Paid" ? <Badge tone="green" dot>Paid</Badge> : (
                      <button disabled={pending} onClick={() => start(async () => {
                        const r = await payInvoice(token, i.id);
                        if (!r.ok) return setError(r.error);
                        if (r.url) window.location.assign(r.url); else router.refresh();
                      })} className="rounded-full bg-primary px-4 py-1.5 font-medium text-primary-ink hover:bg-primary-hover disabled:opacity-50">Pay now</button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {error && <p className="mt-2 text-sm text-rose-600" role="alert">{error}</p>}
            <p className="mt-2 text-xs text-slate-500">{demoPayments ? "Demo mode: no real payment is taken." : "Secure card payment by Stripe."}</p>
          </Card>
        )}
        <Card><SectionTitle className="mb-2" icon={HelpCircle} title="Questions?" /><p className="text-sm text-slate-600">Contact {c.firm || "your lawyer"} directly. Secure messaging is coming soon.</p></Card>
      </div>
    </div>
    </div>
  );
}
