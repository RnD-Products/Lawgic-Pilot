"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { SAMPLE_JUDGES, OPPOSING_COUNSEL, judgeProfile, courtProfile } from "@/lib/demo/analytics";
import { Card, PageHeader, Badge, StatTile, DemoBadge, Tabs, listRow, listWrap } from "@/components/ui";
import { MotionBars } from "@/components/analytics/MotionBars";

type FirmCase = { id: string; title: string; judge: string; court: string; area: string; outcome: string };
const TABS = ["Judges", "Courts", "Opposing counsel"] as const;


export default function AnalyticsClient({ firmCases }: { firmCases: FirmCase[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Judges");
  const [q, setQ] = useState("");
  const judges = useMemo(() => {
    const all = new Map(SAMPLE_JUDGES.map((j) => [j.name, j]));
    for (const c of firmCases) if (c.judge && !all.has(c.judge)) all.set(c.judge, { name: c.judge, court: c.court });
    return [...all.values()];
  }, [firmCases]);
  const courts = useMemo(() => [...new Set([...judges.map((j) => j.court), ...firmCases.map((c) => c.court)].filter(Boolean))], [judges, firmCases]);
  const match = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase());
  const [judge, setJudge] = useState(judges.find((j) => firmCases.some((c) => c.judge === j.name))?.name ?? judges[0].name);
  const [court, setCourt] = useState(courts[0] ?? "");
  const [counsel, setCounsel] = useState(OPPOSING_COUNSEL[0].id);

  const jMeta = judges.find((j) => j.name === judge)!;
  const jFirm = firmCases.filter((c) => c.judge === judge);
  const jp = judgeProfile(jMeta.name, jMeta.court, jFirm.length);
  const cp = courtProfile(court);
  const oc = OPPOSING_COUNSEL.find((o) => o.id === counsel)!;
  const list = tab === "Judges" ? judges.filter((j) => match(j.name) || match(j.court)).map((j) => ({ key: j.name, title: j.name, sub: j.court }))
    : tab === "Courts" ? courts.filter(match).map((c) => ({ key: c, title: c, sub: `${firmCases.filter((x) => x.court === c).length} of your cases` }))
    : OPPOSING_COUNSEL.filter((o) => match(o.name) || match(o.firm)).map((o) => ({ key: o.id, title: o.name, sub: o.firm }));
  const selected = tab === "Judges" ? judge : tab === "Courts" ? court : counsel;
  const select = (k: string) => (tab === "Judges" ? setJudge(k) : tab === "Courts" ? setCourt(k) : setCounsel(k));

  return (
    <>
      <PageHeader title="Judge & court analytics" subtitle="How judges rule, how fast courts move, and how opposing counsel behaves." action={<DemoBadge label="Demo: sample statistics" />} />
      <div role="note" className="mb-4 rounded-lg bg-muted px-3 py-2 text-sm text-slate-700"><b>Analytics, not a guarantee.</b> These are past patterns from sample data, shown to inform strategy. Every judge and case is different.</div>
      <Tabs tabs={TABS} value={tab} onChange={(t) => { setTab(t); setQ(""); }} label="Analytics views" className="mb-4">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit p-0">
          <div className="p-4"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${tab.toLowerCase()}…`} aria-label={`Search ${tab}`} className="h-10 w-full rounded-full border border-transparent bg-muted px-4 text-sm hover:border-line focus:border-accent-500 focus:bg-surface" /></div>
          <ul className={`max-h-[28rem] overflow-y-auto pt-0 ${listWrap}`}>
            {list.length === 0 && <li className="p-4 text-sm text-slate-500">No matches.</li>}
            {list.map((l) => (
              <li key={l.key}><button onClick={() => select(l.key)} aria-current={selected === l.key} className={listRow(selected === l.key)}>
                <span className="min-w-0"><span className={selected === l.key ? "font-semibold" : "font-medium"}>{l.title}</span><span className="mt-0.5 block text-xs text-slate-500">{l.sub}</span></span></button></li>
            ))}
          </ul>
        </Card>

        <div className="min-w-0 space-y-6 lg:col-span-2">
          {tab === "Judges" && (
            <>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><h2 className="text-lg font-semibold">{jp.name}</h2><p className="text-sm text-slate-500">{jp.court} · on the bench since {jp.since}</p></div>
                  {jFirm.length > 0 && <Badge tone="violet">{jFirm.length} of your cases</Badge>}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                  <StatTile label="Median days to ruling" value={String(jp.medianDaysToRuling)} />
                  <StatTile label="Reversal rate on appeal" value={`${jp.reversalRate}%`} />
                  <StatTile label="Active caseload" value={String(jp.caseload)} />
                  <StatTile label="MTD grant rate" value={`${jp.motions[0].grant}%`} />
                </div>
              </Card>
              <Card><h3 className="font-semibold">Ruling tendencies by motion type</h3><div className="mt-4"><MotionBars motions={jp.motions} /></div></Card>
              <Card>
                <h3 className="font-semibold">What we&apos;ve noticed</h3>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">{jp.notes.map((n) => <li key={n}>{n}</li>)}</ul>
                {jFirm.length > 0 && <>
                  <h4 className="mt-4 text-sm font-medium text-slate-500">Your cases before this judge</h4>
                  <ul className="mt-1 text-sm">{jFirm.map((c) => <li key={c.id}><Link href={`/cases/${c.id}`} className="text-brand-600 hover:underline">{c.title}</Link> <span className="text-slate-500">· {c.outcome}</span></li>)}</ul>
                </>}
                <p className="mt-3 text-xs text-slate-500">Source: sample docket data (demo). Live numbers come from connected court records.</p>
              </Card>
            </>
          )}
          {tab === "Courts" && court && (
            <Card>
              <h2 className="text-lg font-semibold">{cp.name}</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
                <StatTile label="New filings per year" value={cp.filingsPerYear.toLocaleString()} />
                <StatTile label="Median months to trial" value={String(cp.medianMonthsToTrial)} />
                <StatTile label="Settle before trial" value={`${cp.settlementRate}%`} />
                <StatTile label="Motions to dismiss granted" value={`${cp.mtdGrantRate}%`} />
                <StatTile label="Active judges" value={String(cp.avgJudgesActive)} />
                <StatTile label="E-filing" value={cp.eFiling ? "Required" : "Optional"} />
              </div>
              <h3 className="mt-6 font-semibold">Judges in this court</h3>
              <ul className="mt-2 flex flex-wrap gap-2">{judges.filter((j) => j.court === court).map((j) => <li key={j.name}><button onClick={() => { setTab("Judges"); setJudge(j.name); }} className="rounded-full border border-line px-3 py-1 text-sm hover:bg-muted">{j.name}</button></li>)}</ul>
            </Card>
          )}
          {tab === "Opposing counsel" && (
            <Card>
              <h2 className="text-lg font-semibold">{oc.name}</h2><p className="text-sm text-slate-500">{oc.firm}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                <StatTile label="Cases against you" value={String(oc.againstYou)} />
                <StatTile label="Settlement rate" value={`${oc.settleRate}%`} />
                <StatTile label="Median months to settle" value={String(oc.medianMonthsToSettle)} />
                <StatTile label="Goes to trial" value={`${oc.trialRate}%`} />
              </div>
              <h3 className="mt-6 font-semibold">Patterns</h3>
              <div className="mt-2 flex flex-wrap gap-2">{oc.style.map((s) => <Badge key={s}>{s}</Badge>)}</div>
            </Card>
          )}
        </div>
      </div>
      </Tabs>
    </>
  );
}
