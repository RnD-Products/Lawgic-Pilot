"use client";
import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Briefcase, LayoutGrid, Sparkles, Target, TrendingUp, FileText, Mic, Gavel, ListChecks, Receipt, Share2 } from "lucide-react";
import type { CaseView, ShareLinkView, TeamMember } from "@/lib/types";
import { fmtDate, money, daysSince } from "@/lib/format";
import { Badge, Tabs, SummaryHeader, StatTile, stageTone, btn } from "@/components/ui";
import Overview from "./tabs/Overview";
import Documents from "./tabs/Documents";
import { Meetings, Hearings } from "./tabs/Records";
import Tasks from "./tabs/Tasks";
import Billing from "./tabs/Billing";
import ShareBuilder from "./tabs/ShareBuilder";
import AiPrep from "./AiPrep";
import Strategy from "./Strategy";
import Outlook from "./Outlook";

const TABS = ["Overview", "AI Prep", "Strategy", "Outlook", "Documents", "Meetings", "Hearings", "Tasks", "Billing", "Client view"] as const;
type Tab = (typeof TABS)[number];
const ICONS = { Overview: LayoutGrid, "AI Prep": Sparkles, Strategy: Target, Outlook: TrendingUp, Documents: FileText, Meetings: Mic, Hearings: Gavel, Tasks: ListChecks, Billing: Receipt, "Client view": Share2 } as const;
const Count = ({ n }: { n: number }) => n > 0 ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-muted px-1.5 text-[11px] font-semibold text-slate-600 group-data-[active]/tab:bg-brand-600 group-data-[active]/tab:text-white">{n}</span> : null;

type Props = { c: CaseView; links: ShareLinkView[]; team: TeamMember[]; currentUserId: string };

/** Case workspace: header plus one tab per area of the case. Each tab lives in ./tabs or its own file. */
export default function CaseTabs({ c, links, team, currentUserId }: Props) {
  const [tab, setTab] = useState<Tab>("Overview");
  const drafts = c.updates.filter((u) => !u.approved).length;

  return (
    <>
      <h1 className="sr-only">{c.title}</h1>
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Case sections" icons={ICONS}
        extra={(t) => t === "Overview" ? (drafts > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-muted px-1.5 text-[11px] font-semibold text-slate-700">{drafts}<span className="sr-only"> client updates to approve</span></span>)
          : t === "Documents" ? <Count n={c.docs.length} /> : t === "Meetings" ? <Count n={c.meetings.length} /> : t === "Hearings" ? <Count n={c.hearings.length} />
          : t === "Tasks" ? <Count n={c.tasks.filter((x) => !x.done).length} /> : t === "Billing" ? <Count n={c.invoices.length} /> : null}>
      <SummaryHeader icon={Briefcase} title={c.title}
        action={<>
          <button type="button" onClick={() => setTab("Client view")} className={btn.secondary}><Share2 size={16} aria-hidden />Share with client</button>
          <Link href={`/recorder?case=${c.id}`} className={btn.primary}><Plus size={16} aria-hidden />Record meeting</Link>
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

        {tab === "Overview" && <Overview c={c} />}
        {tab === "AI Prep" && <AiPrep c={c} />}
        {tab === "Strategy" && <Strategy c={c} />}
        {tab === "Outlook" && <Outlook c={c} />}
        {tab === "Documents" && <Documents c={c} />}
        {tab === "Meetings" && <Meetings c={c} />}
        {tab === "Hearings" && <Hearings c={c} />}
        {tab === "Tasks" && <Tasks c={c} team={team} currentUserId={currentUserId} />}
        {tab === "Billing" && <Billing c={c} />}
        {tab === "Client view" && <ShareBuilder c={c} links={links} />}
      </Tabs>
    </>
  );
}
