"use client";
import { useState, useTransition } from "react";
import type { CaseView, ShareLinkView } from "@/lib/types";
import { fmtDate, money } from "@/lib/format";
import { Share2, Eye, Link2, Milestone, CalendarDays, MessageSquareText, BarChart3, FolderOpen, Receipt, Copy, Check, ExternalLink, Lock, type LucideIcon } from "lucide-react";
import { SHARE_SECTIONS, DEFAULT_SECTIONS } from "@/lib/share";
import { createShareLink, revokeShareLink } from "@/app/actions/share";
import { firmMessages, firmSend, firmCancelRequest } from "@/app/actions/messages";
import MessageThread from "@/components/MessageThread";
import { MessagesSquare } from "lucide-react";
import { Card, ConfirmButton, Switch, SectionTitle, EmptyState, Badge, btn, fieldBlock } from "@/components/ui";

const SECTION_ICON: Record<string, LucideIcon> = { status: Milestone, nextDate: CalendarDays, updates: MessageSquareText, stats: BarChart3, documents: FolderOpen, invoices: Receipt };

const EXPIRY_DAYS = [7, 30, 90, 365] as const;
const sectionLabel = (key: string) => SHARE_SECTIONS.find((x) => x.key === key)?.label ?? key;

/** "Client view": choose what the client sees, create a link (+ optional PIN), and revoke links. */
export default function ShareBuilder({ c, links }: { c: CaseView; links: ShareLinkView[] }) {
  const [sections, setSections] = useState<string[]>(DEFAULT_SECTIONS);
  const [expiresDays, setExpiresDays] = useState<number>(30);
  const [pin, setPin] = useState(true);
  const [created, setCreated] = useState<{ url: string; pin?: string }>();
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const toggle = (k: string, on: boolean) => setSections((s) => (on ? [...s, k] : s.filter((x) => x !== k)));
  const live = links.filter((l) => !l.revoked && !l.expired);
  const create = () => start(async () => {
    const r = await createShareLink(c.id, { sections, expiresDays, pin });
    if (!r.ok) return setError(r.error);
    setError(undefined); setCopied(false);
    setCreated({ url: `${window.location.origin}/share/${r.token}`, pin: r.pin });
  });
  const copy = async () => {
    try { await navigator.clipboard.writeText(created!.url); setCopied(true); } catch { setError("Couldn't copy. Select the link and copy it manually."); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-3">
      <Card>
        <SectionTitle icon={MessagesSquare} title={`Messages with ${c.client}`} subtitle="Shown on every active client link. Request documents and the client can upload them there." />
        <MessageThread me="firm" otherName={c.client.split(" ")[0]} load={() => firmMessages(c.id)} send={(t) => firmSend(c.id, t)} request={(t) => firmSend(c.id, t, "request")} cancelRequest={firmCancelRequest} docHref={(id) => `/api/documents/${id}`} />
      </Card>
      <Card>
        <SectionTitle icon={Share2} title="What the client sees" subtitle={`Strategy notes, recordings and internal tasks are never shared with ${c.client}.`} action={<span className="text-xs text-slate-500">{sections.length} of {SHARE_SECTIONS.length} on</span>} />
        <ul className="grid gap-2 sm:grid-cols-2">
          {SHARE_SECTIONS.map((sec) => {
            const on = sections.includes(sec.key);
            const Icon = SECTION_ICON[sec.key] ?? Eye;
            return (
              <li key={sec.key} className={`flex items-center gap-3 rounded-xl border p-3 text-sm transition ${on ? "border-brand-500 bg-brand-50/50 ring-2 ring-brand-100" : "border-line bg-muted"}`}>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${on ? "bg-brand-600 text-white" : "bg-surface text-slate-500 ring-1 ring-line"}`}><Icon size={16} aria-hidden /></span>
                <span className="flex-1 font-medium">{sec.label}</span>
                <Switch checked={on} onChange={(v) => toggle(sec.key, v)} label={sec.label} />
              </li>
            );
          })}
        </ul>
        <div className="mt-5 grid gap-3 border-t border-line pt-5 text-sm sm:grid-cols-2">
          <label className="font-medium text-slate-700">Link expires after
            <select value={expiresDays} onChange={(e) => setExpiresDays(Number(e.target.value))} className={`${fieldBlock} font-normal`}>
              {EXPIRY_DAYS.map((d) => <option key={d} value={d}>{d} days</option>)}
            </select>
          </label>
          <div className="flex items-end">
            <div className="flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-muted px-3.5 py-2">
              <span className="flex items-center gap-2"><Lock size={15} aria-hidden className="text-slate-500" />Require a 6-digit PIN</span>
              <Switch checked={pin} onChange={setPin} label="Require a 6-digit PIN" />
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-end"><button disabled={pending || !sections.length} className={btn.primary} onClick={create}><Link2 size={15} aria-hidden />Create share link</button></div>
        {!sections.length && <p className="mt-2 text-xs text-slate-500">Turn on at least one section to create a link.</p>}
        {error && <p className="mt-2 text-sm text-rose-600" role="alert">{error}</p>}
      </Card>
        {created && (
          <Card>
            <SectionTitle className="mb-3" icon={Check} title="New link ready" subtitle="Send the link and the PIN separately." />
            <div className="mt-3 flex gap-2">
              <input readOnly value={created.url} aria-label="Share link" onFocus={(e) => e.target.select()} className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-2 text-sm" />
              <button onClick={copy} className={btn.primary} aria-live="polite">{copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}{copied ? "Copied" : "Copy link"}</button>
            </div>
            {created.pin && <p className="mt-3 text-sm">PIN for {c.client}: <b className="font-mono text-lg tracking-widest">{created.pin}</b><br /><span className="text-xs text-slate-500">Shown only now. Give it to the client separately from the link (e.g. by phone or text).</span></p>}
            <a href={created.url} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">Open as client<ExternalLink size={13} aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
          </Card>
        )}
        <Card>
          <SectionTitle icon={Link2} title="Active links" subtitle={`${live.length} active`} />
          {live.length === 0 && <EmptyState compact icon={Link2} title="No active links" hint="Create one above to share progress with your client." />}
          <ul className="divide-y divide-line text-sm">
            {live.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2 py-2">
                <span>Created {fmtDate(l.createdAt)} · expires {fmtDate(l.expiresAt)}{l.hasPin ? " · PIN" : ""}<br /><span className="text-xs text-slate-500">{l.sections.map(sectionLabel).join(", ")}</span></span>
                <ConfirmButton disabled={pending} className={btn.danger} confirmLabel="Revoke now" onConfirm={() => start(async () => { await revokeShareLink(l.id); })}>Revoke</ConfirmButton>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-slate-500">Every view of a link is recorded in the case audit log. Revoking takes effect immediately and can&apos;t be undone.</p>
        </Card>
      </div>
      <Card className="h-fit lg:sticky lg:top-32 lg:col-span-2">
        <SectionTitle icon={Eye} title="Live preview" subtitle={`What ${c.client} will see`} />
        <div className="rounded-xl bg-muted p-3">
          <div className="rounded-lg bg-surface p-4">
            <p className="text-[11px] text-slate-500">Your case</p>
            <p className="font-semibold leading-tight">{c.title}</p>
            {sections.length === 0 && <p className="mt-4 text-xs text-slate-500">Nothing selected yet.</p>}
            <div className="mt-3 space-y-2 text-xs">
              {sections.includes("status") && <div className="flex items-center justify-between rounded-md bg-muted px-2.5 py-2"><span className="text-slate-500">Stage</span><Badge tone="blue">{c.stage}</Badge></div>}
              {sections.includes("nextDate") && <div className="flex items-center justify-between rounded-md bg-muted px-2.5 py-2"><span className="text-slate-500">Next court date</span><span className="font-medium">{c.nextDate ? fmtDate(c.nextDate) : "—"}</span></div>}
              {sections.includes("updates") && <div className="rounded-md bg-muted px-2.5 py-2"><span className="text-slate-500">Latest update</span><p className="mt-0.5 line-clamp-2 text-ink">{c.updates.find((u) => u.approved && u.shared)?.text ?? "No shared updates yet."}</p></div>}
              {sections.includes("stats") && <div className="flex items-center justify-between rounded-md bg-muted px-2.5 py-2"><span className="text-slate-500">Hearings held</span><span className="font-medium">{c.hearings.length}</span></div>}
              {sections.includes("documents") && <div className="flex items-center justify-between rounded-md bg-muted px-2.5 py-2"><span className="text-slate-500">Shared documents</span><span className="font-medium">{c.docs.filter((d) => d.sharedWithClient).length}</span></div>}
              {sections.includes("invoices") && <div className="flex items-center justify-between rounded-md bg-muted px-2.5 py-2"><span className="text-slate-500">Invoices</span><span className="font-medium">{money(c.invoices.filter((i) => i.status === "Due" || i.status === "Overdue").reduce((s, i) => s + i.amount, 0))} due</span></div>}
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">{pin ? "Protected by a PIN" : "No PIN"} · expires after {expiresDays} days</p>
      </Card>
    </div>
  );
}
