"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Scale, Check, CalendarDays, MessageSquareText, FolderOpen, Receipt, Milestone, LayoutGrid, MessagesSquare, Lock, Mail,
  FileText, Download, ArrowRight, Upload, CircleAlert, CircleCheck, Gavel, Clock,
} from "lucide-react";
import { stagesFor, money, fmtDate, daysSince } from "@/lib/format";
import { payInvoice } from "@/app/actions/share";
import { clientMessages, clientSend, clientUpload } from "@/app/actions/messages";
import MessageThread from "@/components/MessageThread";
import { Toaster } from "@/components/ui/Toast";
import { Card, Badge, SectionTitle, StatTile, EmptyState, btn } from "@/components/ui";

export type ClientCase = {
  title: string; firm: string; area: string; stage?: string; nextDate?: string; nextEvent?: string; court?: string;
  updates?: { id: string; date: string; text: string }[];
  stats?: { daysOpen: string; hearings: number; documents: number };
  documents?: { id: string; name: string }[];
  invoices?: { id: string; number: string; amount: number; due?: string; status: string; description?: string }[];
  dates?: { id: string; date: string; title: string; kind: string }[];
  requests: { id: string; text: string; date: string }[];
  clientName: string;
  lawyer?: { name: string; email: string; title: string };
  expires: string;
  hasMessages: boolean;
};

type TabKey = "overview" | "updates" | "documents" | "invoices" | "messages";

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const firstName = (n: string) => n.split(/\s+/)[0] ?? n;

/**
 * The client's side of a case: a small portal with an overview and one screen each for updates, documents,
 * invoices and messages. Sections the lawyer switched off never reach the browser (see page.tsx).
 */
export default function ClientView({ token, c, tab, paid, demoPayments, payNote }: { token: string; c: ClientCase; tab: string; paid: boolean; demoPayments: boolean; payNote?: string }) {
  const tabs = ([
    { key: "overview", label: "Overview", icon: LayoutGrid, on: true },
    { key: "updates", label: "Updates", icon: MessageSquareText, on: !!c.updates },
    { key: "documents", label: "Documents", icon: FolderOpen, on: !!c.documents || c.requests.length > 0 },
    { key: "invoices", label: "Invoices", icon: Receipt, on: !!c.invoices },
    { key: "messages", label: "Messages", icon: MessagesSquare, on: true },
  ] as const).filter((t) => t.on);
  const active: TabKey = (tabs.find((t) => t.key === tab)?.key ?? "overview") as TabKey;
  const href = (k: TabKey) => (k === "overview" ? `/share/${token}` : `/share/${token}?tab=${k}`);
  const due = (c.invoices ?? []).filter((i) => i.status !== "Paid");
  const dueTotal = due.reduce((s, i) => s + i.amount, 0);

  return (
    <div className="min-h-screen bg-canvas pb-24 md:pb-0">
      <Toaster />
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 md:px-6">
          <span className="flex min-w-0 items-center gap-2.5"><Scale size={24} strokeWidth={2} aria-hidden className="shrink-0 text-[#40ce82]" /><span className="truncate font-semibold">{c.firm}</span></span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 text-xs text-slate-600"><Lock size={12} aria-hidden />Private to you</span>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-1 pt-4 md:px-6">
          <p className="text-sm text-slate-500">{c.clientName ? `Hi ${firstName(c.clientName)}, here's your case` : "Your case"}</p>
          <h1 className="mt-1 font-title text-[28px] leading-tight md:text-[34px]">{c.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span>{c.area}</span>{c.stage && <Badge tone="green" dot>{c.stage}</Badge>}
          </div>
          <nav aria-label="Your case" className="no-scrollbar mt-5 hidden gap-1 overflow-x-auto md:flex">
            {tabs.map((t) => (
              <Link key={t.key} href={href(t.key)} aria-current={active === t.key ? "page" : undefined} scroll={false}
                className={`relative inline-flex h-11 shrink-0 items-center gap-2 px-3 text-sm transition ${active === t.key ? "font-medium text-ink after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-[#0c2426]" : "text-slate-500 hover:text-ink"}`}>
                <t.icon size={16} aria-hidden />{t.label}
                {t.key === "documents" && c.requests.length > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 font-sans text-[11px] leading-none tabular-nums font-semibold text-slate-700">{c.requests.length}</span>}
                {t.key === "invoices" && due.length > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 font-sans text-[11px] leading-none tabular-nums font-semibold text-slate-700">{due.length}</span>}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-8">
        {paid && <p role="status" className="mb-5 flex items-center gap-2 rounded-2xl bg-[#40ce82]/15 px-4 py-3 text-sm text-[#0c2426]"><CircleCheck size={16} aria-hidden />Thank you, your payment was received. It can take a moment to show as paid.</p>}
        {active === "overview" && <Overview c={c} href={href} dueTotal={dueTotal} dueCount={due.length} demoPayments={demoPayments} />}
        {active === "updates" && c.updates && <Updates updates={c.updates} />}
        {active === "documents" && <Documents token={token} c={c} />}
        {active === "invoices" && c.invoices && <Invoices token={token} invoices={c.invoices} demoPayments={demoPayments} payNote={payNote} />}
        {active === "messages" && (
          <Card>
            <SectionTitle icon={MessagesSquare} title={`Messages with ${c.firm}`} subtitle={c.lawyer ? `${c.lawyer.name} gets a notification when you write.` : "Your lawyer gets a notification when you write."} />
            <MessageThread me="client" otherName={c.lawyer?.name ?? c.firm} load={() => clientMessages(token)} send={(t) => clientSend(token, t)} upload={(fd) => clientUpload(token, fd)} docHref={(id) => `/api/share/${token}/documents/${id}`} />
          </Card>
        )}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-5 text-xs text-slate-500">
          <span>Shared securely by {c.firm}{c.expires ? ` · this link works until ${fmtDate(c.expires.slice(0, 10))}` : ""}</span>
          <span>Powered by Lawgic Pilot</span>
        </footer>
      </main>

      <nav aria-label="Your case" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
          {tabs.map((t) => (
            <li key={t.key}>
              <Link href={href(t.key)} aria-current={active === t.key ? "page" : undefined} scroll={false} className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] ${active === t.key ? "font-semibold text-[#0c2426]" : "text-slate-500"}`}>
                <span className={`grid h-7 w-12 place-items-center rounded-full ${active === t.key ? "bg-[#40ce82]/25" : ""}`}><t.icon size={19} aria-hidden /></span>{t.label}
                {t.key === "documents" && c.requests.length > 0 && <span aria-hidden className="absolute right-[22%] top-2 h-2 w-2 rounded-full bg-[#40ce82]" />}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function StageTracker({ area, stage }: { area: string; stage: string }) {
  const stages = stagesFor(area);
  const idx = stages.indexOf(stage as (typeof stages)[number]);
  return (
    <Card>
      <SectionTitle icon={Milestone} title="Where your case is" subtitle={idx >= 0 ? `Step ${idx + 1} of ${stages.length}: ${stage}${stages[idx + 1] ? ` · Next: ${stages[idx + 1]}` : ""}` : stage} />
      <ol className="grid gap-2 sm:flex sm:gap-0">
        {stages.map((st, i) => (
          <li key={st} aria-current={i === idx ? "step" : undefined} className="flex min-w-0 flex-1 items-center gap-2 sm:flex-col sm:items-start">
            <div className="flex items-center sm:w-full">
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${i < idx ? "bg-[#0c2426] text-white" : i === idx ? "bg-[#40ce82] text-[#0c2426] ring-4 ring-[#40ce82]/25" : "bg-muted text-slate-500"}`}>{i < idx ? <Check size={13} aria-hidden /> : i + 1}</span>
              {i < stages.length - 1 && <span aria-hidden className={`mx-2 hidden h-0.5 flex-1 rounded-full sm:block ${i < idx ? "bg-[#0c2426]" : "bg-line"}`} />}
            </div>
            <span className={`text-xs leading-tight sm:pt-1.5 sm:whitespace-nowrap ${i === idx ? "font-semibold text-ink" : "text-slate-500 sm:sr-only"}`}>{st}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Overview({ c, href, dueTotal, dueCount, demoPayments }: { c: ClientCase; href: (k: TabKey) => string; dueTotal: number; dueCount: number; demoPayments: boolean }) {
  const latest = c.updates?.[0];
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] [&>*]:min-w-0">
      <div className="grid min-w-0 content-start gap-5 [&>*]:min-w-0">
        {c.requests.length > 0 && (
          <Card className="ring-1 ring-[#40ce82]/60">
            <SectionTitle icon={Upload} title={c.requests.length === 1 ? "Your lawyer needs one document" : `Your lawyer needs ${c.requests.length} documents`} subtitle="Upload them from the Documents screen" />
            <ul className="divide-y divide-line border-y border-line">{c.requests.map((r) => <li key={r.id} className="flex items-center gap-2 py-3 text-sm"><FileText size={15} aria-hidden className="text-slate-500" />{r.text}</li>)}</ul>
            <Link href={href("documents")} className={`${btn.primary} mt-4`}>Upload documents<ArrowRight size={16} aria-hidden /></Link>
          </Card>
        )}
        {c.stage && <StageTracker area={c.area} stage={c.stage} />}
        {c.updates && (
          <Card>
            <SectionTitle icon={MessageSquareText} title="Latest update" action={c.updates.length > 1 ? <Link href={href("updates")} className={btn.smallSecondary}>All updates</Link> : undefined} />
            {latest ? <><p className="text-xs font-medium text-slate-500">{fmtDate(latest.date)}</p><p className="mt-1 text-[15px] leading-relaxed text-slate-700">{latest.text}</p></>
              : <EmptyState compact icon={MessageSquareText} title="No updates yet" hint="Your lawyer will post plain-English updates here as your case moves." />}
          </Card>
        )}
        {c.stats && (
          <div className="grid grid-cols-3 gap-3 [&>*]:min-w-0">
            <StatTile onCanvas label="Days since opening" value={daysSince(c.stats.daysOpen)} />
            <StatTile onCanvas label="Hearings held" value={c.stats.hearings} />
            <StatTile onCanvas label="Documents shared" value={c.stats.documents} />
          </div>
        )}
      </div>
      <div className="grid min-w-0 content-start gap-5 [&>*]:min-w-0">
        {c.nextDate && (
          <Card>
            <SectionTitle icon={CalendarDays} title="Coming up" />
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#40ce82]/15 text-center leading-tight text-[#0c2426]"><span><span className="block text-[11px] uppercase text-slate-600">{new Date(c.nextDate + "T12:00:00").toLocaleString("en-US", { month: "short" })}</span><span className="block text-xl font-semibold">{new Date(c.nextDate + "T12:00:00").getDate()}</span></span></span>
              <span className="min-w-0"><span className="block font-medium">{c.nextEvent ?? "Court date"}</span><span className="block truncate text-sm text-slate-500">{c.court || fmtDate(c.nextDate)}</span></span>
            </div>
            {c.dates && c.dates.length > 1 && (
              <ul className="mt-3 divide-y divide-line text-sm">
                {c.dates.slice(1).map((d) => (
                  <li key={d.id} className="flex items-center gap-3 py-2.5">{d.kind === "hearing" ? <Gavel size={15} aria-hidden className="text-slate-500" /> : <Clock size={15} aria-hidden className="text-slate-500" />}<span className="min-w-0 flex-1">{d.title}</span><span className="shrink-0 text-xs text-slate-500">{when(d.date)}</span></li>
                ))}
              </ul>
            )}
          </Card>
        )}
        {c.invoices && (
          <Card>
            <SectionTitle icon={Receipt} title="Billing" />
            {dueCount > 0 ? (
              <><p className="text-sm text-slate-500">{dueCount === 1 ? "1 invoice to pay" : `${dueCount} invoices to pay`}</p><p className="mt-1 font-title text-3xl">{money(dueTotal)}</p>
                <Link href={href("invoices")} className={`${btn.primary} mt-4 w-full`}>{demoPayments ? "See invoices" : "Review and pay"}</Link></>
            ) : <p className="flex items-center gap-2 text-sm text-slate-600"><CircleCheck size={16} aria-hidden className="text-[#2f9e63]" />You&apos;re all paid up. Thank you.</p>}
          </Card>
        )}
        {c.lawyer && (
          <Card>
            <SectionTitle className="mb-4" icon={Mail} title="Your lawyer" />
            <p className="font-medium">{c.lawyer.name}</p><p className="text-sm text-slate-500">{c.lawyer.title} · {c.firm}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={href("messages")} className={btn.smallPrimary}><MessagesSquare size={14} aria-hidden />Send a message</Link>
              <a href={`mailto:${c.lawyer.email}`} className={btn.smallSecondary}><Mail size={14} aria-hidden />Email</a>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

function Updates({ updates }: { updates: { id: string; date: string; text: string }[] }) {
  return (
    <Card>
      <SectionTitle icon={MessageSquareText} title="Updates from your lawyer" subtitle={`${updates.length} ${updates.length === 1 ? "update" : "updates"}, newest first`} />
      {updates.length === 0 ? <EmptyState icon={MessageSquareText} title="No updates yet" hint="Your lawyer will post plain-English updates here as your case moves." /> : (
        <ol className="relative ml-1 space-y-6 border-l border-line pl-6">{updates.map((u, i) => (
          <li key={u.id} className="relative">
            <span aria-hidden className={`absolute -left-[31px] top-1 h-3 w-3 rounded-full ring-4 ring-surface ${i === 0 ? "bg-[#40ce82]" : "bg-slate-300"}`} />
            <p className="text-xs font-medium text-slate-500">{fmtDate(u.date)}{i === 0 && <span className="ml-2 text-[#0c2426]">Latest</span>}</p>
            <p className="mt-1 text-[15px] leading-relaxed text-slate-700">{u.text}</p>
          </li>
        ))}</ol>
      )}
    </Card>
  );
}

function Documents({ token, c }: { token: string; c: ClientCase }) {
  return (
    <div className="grid gap-5 [&>*]:min-w-0">
      {c.requests.length > 0 && (
        <Card>
          <SectionTitle icon={Upload} title="Requested by your lawyer" subtitle="Upload each one here, or from Messages" />
          <MessageThread me="client" otherName={c.lawyer?.name ?? c.firm} requestsOnly load={() => clientMessages(token).then((m) => m.filter((x) => x.kind === "request" && !x.done))} send={(t) => clientSend(token, t)} upload={(fd) => clientUpload(token, fd)} docHref={(id) => `/api/share/${token}/documents/${id}`} />
        </Card>
      )}
      {c.documents && (
        <Card className="px-0">
          <div className="px-6"><SectionTitle icon={FolderOpen} title="Shared with you" subtitle={`${c.documents.length} ${c.documents.length === 1 ? "document" : "documents"}`} /></div>
          {c.documents.length === 0 ? <div className="px-6"><EmptyState icon={FolderOpen} title="Nothing shared yet" hint="When your lawyer shares a document, it shows up here." /></div> : (
            <ul className="divide-y divide-line border-t border-line">
              {c.documents.map((d) => (
                <li key={d.id}>
                  <a href={`/api/share/${token}/documents/${d.id}`} className="group flex items-center gap-3 px-6 py-3.5 text-sm transition hover:bg-slate-50">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-slate-500"><FileText size={16} aria-hidden /></span>
                    <span className="min-w-0 flex-1 truncate font-medium">{d.name}</span>
                    <Download size={16} aria-hidden className="text-slate-400 transition group-hover:text-ink" /><span className="sr-only">Download</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}

function Invoices({ token, invoices, demoPayments, payNote }: { token: string; invoices: NonNullable<ClientCase["invoices"]>; demoPayments: boolean; payNote?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [paying, setPaying] = useState<string>();
  const [error, setError] = useState<string>();
  const open = invoices.filter((i) => i.status !== "Paid"), paid = invoices.filter((i) => i.status === "Paid");
  const row = (i: (typeof invoices)[number]) => (
    <li key={i.id} className="flex flex-wrap items-center gap-3 px-6 py-4 text-sm">
      <span className="min-w-0 flex-1"><span className="font-medium">{i.number}</span><span className="block truncate text-xs text-slate-500">{i.description ?? "Legal services"}{i.due ? ` · due ${fmtDate(i.due)}` : ""}</span></span>
      <span className="font-semibold tabular-nums">{money(i.amount)}</span>
      {i.status === "Paid" ? <Badge tone="green" dot>Paid</Badge> : (
        <>
          {i.status === "Overdue" && <Badge tone="amber" dot>Overdue</Badge>}
          {demoPayments ? null : <button disabled={pending} onClick={() => { setPaying(i.id); setError(undefined); start(async () => {
            const r = await payInvoice(token, i.id);
            if (!r.ok) { setError(r.error); setPaying(undefined); return; }
            if (r.url) window.location.assign(r.url); else { router.refresh(); setPaying(undefined); }
          }); }} className={btn.smallPrimary}>{paying === i.id ? "Opening…" : "Pay now"}</button>}
        </>
      )}
    </li>
  );
  return (
    <div className="grid gap-5 [&>*]:min-w-0">
      <Card className="px-0">
        <div className="px-6"><SectionTitle icon={Receipt} title="To pay" subtitle={open.length ? `${money(open.reduce((s, i) => s + i.amount, 0))} across ${open.length} ${open.length === 1 ? "invoice" : "invoices"}` : "Nothing due"} /></div>
        {open.length === 0 ? <div className="px-6"><p className="flex items-center gap-2 pb-2 text-sm text-slate-600"><CircleCheck size={16} aria-hidden className="text-[#2f9e63]" />You&apos;re all paid up. Thank you.</p></div>
          : <ul className="divide-y divide-line border-t border-line">{open.map(row)}</ul>}
        {error && <p role="alert" className="mx-6 mt-3 flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700"><CircleAlert size={15} aria-hidden />{error}</p>}
        <p className="whitespace-pre-line px-6 pt-3 text-xs text-slate-500">{demoPayments ? (payNote ? `How to pay: ${payNote}` : "Online payment isn't set up yet. Please pay by bank transfer or cheque, or message your lawyer to ask how to pay.") : "Card and bank payments are handled securely by Stripe. Your lawyer never sees your card details."}</p>
      </Card>
      {paid.length > 0 && (
        <Card className="px-0">
          <div className="px-6"><SectionTitle icon={CircleCheck} title="Paid" subtitle={`${money(paid.reduce((s, i) => s + i.amount, 0))} paid so far`} /></div>
          <ul className="divide-y divide-line border-t border-line">{paid.map(row)}</ul>
        </Card>
      )}
    </div>
  );
}
