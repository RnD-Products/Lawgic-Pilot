import type { CaseView } from "@/lib/types";
import { fmtDate } from "@/lib/format";
import { Mic, Clock } from "lucide-react";
import Link from "next/link";
import { Card, Badge, SourceBadge, EmptyState, ButtonLink, btn, SectionTitle } from "@/components/ui";

function Bullets({ title, items }: { title?: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <>
      {title && <h4 className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">{title}</h4>}
      <ul className={`${title ? "mt-2" : "mt-3"} space-y-1.5 text-sm text-slate-700`}>{items.map((a) => <li key={a} className="flex gap-2"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />{a}</li>)}</ul>
    </>
  );
}

export function Meetings({ c }: { c: CaseView }) {
  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle icon={Mic} title="Meetings" subtitle={`${c.meetings.length} meeting${c.meetings.length === 1 ? "" : "s"} recorded`} className={c.meetings.length ? "" : "mb-5"}
          action={<ButtonLink href={`/recorder?case=${c.id}`}><Mic size={15} aria-hidden />Record a meeting</ButtonLink>} />
        {c.meetings.length === 0 && <EmptyState icon={Mic} title="No meetings recorded yet" hint="Record or upload one and its summary appears here for you to approve." />}
      </Card>
      {c.meetings.map((m) => (
        <Card key={m.id}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"><Mic size={17} aria-hidden /></span>
              <div><h3 className="font-semibold leading-tight">{m.title}</h3><p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500"><Clock size={12} aria-hidden />{fmtDate(m.date)} · {m.duration}</p></div>
            </div>
            <Link href={`/recordings/${m.id}`} className={btn.smallSecondary}>Open recording</Link>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {m.consent && <Badge tone="green">Recording consent logged{m.consentNames.length ? `: ${m.consentNames.join(", ")}` : ""}</Badge>}
            <Badge tone={m.state === "APPROVED" ? "blue" : "amber"}>{m.state === "APPROVED" ? "Approved" : "Draft – not approved"}</Badge>
            <SourceBadge source={m.summarySource} label="Summary" /><SourceBadge source={m.transcriptSource} label="Transcript" />
          </div>
          {m.hasAudio && <audio controls preload="none" src={`/api/meetings/${m.id}/audio`} aria-label={`Recording: ${m.title}`} className="mt-3 w-full" />}
          <p className="mt-3 text-sm text-slate-600">{m.summary}</p>
          <Bullets title="Key facts" items={m.keyFacts} />
          <Bullets title="Action items" items={m.actionItems} />
        </Card>
      ))}
    </div>
  );
}
