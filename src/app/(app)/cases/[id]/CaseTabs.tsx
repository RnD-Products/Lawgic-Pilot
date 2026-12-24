"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import CaseActions from "./CaseActions";
import { can, type Permission } from "@/lib/permissions";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Briefcase, LayoutGrid, Sparkles, FileText, Mic, Gavel, ListChecks, Receipt, Share2 } from "lucide-react";
import type { CaseView, ShareLinkView, TeamMember } from "@/lib/types";
import { fmtDate, money, daysSince } from "@/lib/format";
import { Badge, Tabs, SummaryHeader, StatTile, stageTone, btn } from "@/components/ui";
import Overview from "./tabs/Overview";
import Documents from "./tabs/Documents";
import { Meetings } from "./tabs/Records";
import { Hearings } from "./tabs/Hearings";
import Tasks from "./tabs/Tasks";
import Billing from "./tabs/Billing";
import ShareBuilder from "./tabs/ShareBuilder";
import AiPrep from "./AiPrep";
import Strategy from "./Strategy";
import Outlook from "./Outlook";

const TABS = ["Overview", "Documents", "Meetings", "Hearings", "Tasks", "Billing", "AI insights", "Client portal"] as const;
const AI_VIEWS = ["Case prep", "Strategy", "Outlook"] as const;
const slug = (t: string) => t.toLowerCase().replace(/\s+/g, "-");
type Tab = (typeof TABS)[number];
const ICONS = { Overview: LayoutGrid, "AI insights": Sparkles, Documents: FileText, Meetings: Mic, Hearings: Gavel, Tasks: ListChecks, Billing: Receipt, "Client portal": Share2 } as const;
const Count = ({ n }: { n: number }) => n > 0 ? <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 font-sans text-[11px] leading-none tabular-nums font-semibold text-slate-600 group-data-[active]/tab:bg-brand-600 group-data-[active]/tab:text-white">{n}</span> : null;

type Props = { c: CaseView; links: ShareLinkView[]; team: TeamMember[]; currentUserId: string; role: string; preview?: boolean };
const TAB_PERM: Partial<Record<Tab, Permission>> = { Meetings: "recordings.view", Billing: "billing.view", "AI insights": "ai.use", "Client portal": "share.manage" };

/** Case workspace: header plus one tab per area of the case. Each tab lives in ./tabs or its own file. */
export default function CaseTabs({ c, links, team, currentUserId, role, preview = false }: Props) {
  const params = useSearchParams();
  // AI insights runs on sample data, so it only shows for firms that turned on Preview features.
  const tabs = TABS.filter((t) => (t !== "AI insights" || preview) && (!TAB_PERM[t] || can(role, TAB_PERM[t]!)));
  // The open tab lives in the address (?tab=billing), so refresh, Back and shared links land on the same tab.
  const fromUrl = (v: string | null): Tab => tabs.find((t) => slug(t) === v) ?? "Overview";
  const [tab, setTabState] = useState<Tab>(() => fromUrl(params.get("tab")));
  const [aiView, setAiView] = useState<(typeof AI_VIEWS)[number]>("Case prep");
  const setTab = (t: Tab) => {
    setTabState(t);
    const q = new URLSearchParams(window.location.search);
    if (t === "Overview") q.delete("tab"); else q.set("tab", slug(t));
    window.history.replaceState(null, "", `${window.location.pathname}${q.size ? `?${q}` : ""}`);
  };
  const drafts = c.updates.filter((u) => !u.approved).length;

  return (
    <>
      <SummaryHeader icon={Briefcase} title={c.title}
      action={<>
        {can(role, "share.manage") && <button type="button" onClick={() => setTab("Client portal")} className={`${btn.secondary} max-sm:w-full`}><Share2 size={16} aria-hidden />Share with client</button>}
        {can(role, "recordings.manage") && <Link href={`/recorder?case=${c.id}`} className={`${btn.primary} max-sm:flex-1`}><Plus size={16} aria-hidden />Record meeting</Link>}
        <CaseActions c={c} team={team} role={role} />
      </>}
      status={<><Badge tone={c.status === "Active" ? "green" : c.status === "On hold" ? "amber" : "slate"} dot>{c.status}</Badge><Badge tone={stageTone(c.stage)} dot>{c.stage}</Badge>{c.outcome && <Badge tone="green">{c.outcome}</Badge>}</>}
      description={<>{c.area} · Client: <span className="font-medium text-ink">{c.client}</span></>}
      meta={[c.number && c.number !== "—" ? `No. ${c.number}` : "", c.court, c.judge && `Judge ${c.judge}`, `Lead: ${c.lead}`, `Opened ${fmtDate(c.opened)}`].filter(Boolean) as string[]}
      tiles={<>
        <StatTile label="Next date" value={c.nextDate ? fmtDate(c.nextDate).replace(/, \d{4}$/, "") : "—"} hint={c.nextEvent ?? "Nothing scheduled"} />
        <StatTile label="Open tasks" value={c.tasks.filter((t) => !t.done).length} hint={`${c.tasks.filter((t) => t.done).length} done`} />
        <StatTile label="Hours" value={c.hours} hint={`${daysSince(c.opened)} days open`} />
        <StatTile label="Billed" value={money(c.billed)} hint={`${money(c.paid)} paid`} hintTone={c.paid >= c.billed && c.billed > 0 ? "up" : undefined} />
      </>} />
      <h1 className="sr-only">{c.title}</h1>
      <Tabs tabs={tabs} value={tab} onChange={setTab} label="Case sections" icons={ICONS}
        extra={(t) => t === "Overview" ? (drafts > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 font-sans text-[11px] leading-none tabular-nums font-semibold text-slate-700">{drafts}<span className="sr-only"> client updates to approve</span></span>)
          : t === "Documents" ? <Count n={c.docs.length} /> : t === "Meetings" ? <Count n={c.meetings.length} /> : t === "Hearings" ? <Count n={c.hearings.length} />
          : t === "Tasks" ? <Count n={c.tasks.filter((x) => !x.done).length} /> : t === "Billing" ? <Count n={c.invoices.length} /> : null}>

        {tab === "Overview" && <Overview c={c} />}
        {tab === "AI insights" && (
          <>
            <div role="radiogroup" aria-label="AI insight" className="mb-5 inline-flex h-10 items-center rounded-full bg-surface p-1 text-[13px]">
              {AI_VIEWS.map((v) => (
                <button key={v} type="button" role="radio" aria-checked={aiView === v} onClick={() => setAiView(v)}
                  className={`h-8 rounded-full px-4 transition ${aiView === v ? "bg-brand-600 font-medium text-white" : "text-slate-600 hover:text-ink"}`}>{v}</button>
              ))}
            </div>
            {aiView === "Case prep" && <AiPrep c={c} />}
            {aiView === "Strategy" && <Strategy c={c} />}
            {aiView === "Outlook" && <Outlook c={c} />}
          </>
        )}
        {tab === "Documents" && <Documents c={c} />}
        {tab === "Meetings" && <Meetings c={c} />}
        {tab === "Hearings" && <Hearings c={c} canEdit={can(role, "cases.edit")} />}
        {tab === "Tasks" && <Tasks c={c} team={team} currentUserId={currentUserId} />}
        {tab === "Billing" && <Billing c={c} />}
        {tab === "Client portal" && <ShareBuilder c={c} links={links} />}
      </Tabs>
    </>
  );
}
