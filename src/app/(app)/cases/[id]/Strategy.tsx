"use client";
import { useMemo, useState } from "react";
import type { CaseView } from "@/lib/types";
import { buildPrep, buildStrategy, strategyAnswer } from "@/lib/demo/case-prep";
import type { Sourced } from "@/lib/demo/sources";
import { Lightbulb } from "lucide-react";
import { Card, DemoBadge, SourceChips, SectionTitle, AiPanel } from "@/components/ui";

type Msg = { role: "user" | "assistant"; text: string; sources?: Sourced["sources"]; followups?: string[] };
const STARTERS = ["What are our strongest arguments?", "What will the other side argue?", "What evidence is missing?"];

export default function Strategy({ c }: { c: CaseView }) {
  const sections = useMemo(() => buildStrategy(c, buildPrep(c)), [c]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [thinking, setThinking] = useState(false);

  const ask = (question: string) => {
    if (!question.trim() || thinking) return;
    setMsgs((m) => [...m, { role: "user", text: question }]);
    setThinking(true);
    setTimeout(() => {
      const a = strategyAnswer(question, sections);
      setMsgs((m) => [...m, { role: "assistant", text: a.text, sources: a.sources, followups: a.followups }]);
      setThinking(false);
    }, 700);
  };

  return (
    <div className="space-y-6">
      <div role="note" className="rounded-xl bg-surface px-4 py-3 text-sm text-slate-700">
        <b>Research aid, not a prediction.</b> This assistant organizes what is in the case file and the research you saved. It does not predict outcomes or
        replace your judgment. Every point shows its source; points without a source are not shown.
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          {sections.map((s) => (
            <Card key={s.key}>
              <SectionTitle className="mb-3" icon={Lightbulb} title={s.title} subtitle={`${s.items.length} sourced point${s.items.length === 1 ? "" : "s"}`} action={<DemoBadge />} />
              <ul className="space-y-3">
                {s.items.length === 0 && <p className="text-sm text-slate-500">Nothing sourced yet for this section.</p>}
                {s.items.map((i) => <li key={i.id} className="text-sm">{i.text}<SourceChips sources={i.sources} /></li>)}
              </ul>
            </Card>
          ))}
        </div>
        <AiPanel className="h-fit lg:sticky lg:top-32 lg:col-span-2" title="Ask about this case" subtitle="Answers come only from this case file and your saved research, with sources."
          badge={<DemoBadge />} suggestions={STARTERS} thinking={thinking} onAsk={ask}
          messages={msgs.map((m) => ({ role: m.role, content: (
            <>
              <p className="whitespace-pre-line">{m.text}</p>
              {m.sources && m.sources.length > 0 && <SourceChips sources={m.sources} />}
              {m.followups && m.followups.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">{m.followups.map((f) => <button key={f} type="button" onClick={() => ask(f)} className="rounded-full border border-line bg-surface px-2 py-0.5 text-xs hover:border-brand-500">{f}</button>)}</div>
              )}
            </>
          ) }))} />
      </div>
    </div>
  );
}
