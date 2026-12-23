"use client";
import { useRef, useState } from "react";
import { Sparkles, ChevronRight, ArrowUp, MessageSquareText } from "lucide-react";

export type AiMessage = { role: "user" | "assistant"; content: React.ReactNode };

/**
 * Assistant panel: a soft header, suggested questions as rows, the conversation, and a rounded composer.
 * It only renders; the caller decides what an answer is (demo logic or a real model).
 */
export function AiPanel({ title, subtitle, badge, suggestions, messages, thinking, onAsk, placeholder = "Ask a question…", className = "" }: {
  title: string; subtitle?: string; badge?: React.ReactNode; suggestions: string[]; messages: AiMessage[];
  thinking?: boolean; onAsk: (q: string) => void; placeholder?: string; className?: string;
}) {
  const [q, setQ] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const send = (text: string) => {
    if (!text.trim() || thinking) return;
    onAsk(text); setQ("");
    setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 750);
  };
  return (
    <section aria-label={title} className={`flex flex-col overflow-hidden rounded-2xl bg-surface ${className}`}>
      <div className="relative bg-gradient-to-b from-brand-50 via-brand-50/40 to-surface px-5 pb-4 pt-6 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-surface text-brand-600"><Sparkles size={22} aria-hidden /></span>
        <h2 className="mt-3 text-lg font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">{subtitle}</p>}
        {badge && <div className="absolute right-4 top-4">{badge}</div>}
      </div>
      <div className="max-h-[26rem] min-h-24 space-y-3 overflow-y-auto px-4 pb-2" aria-live="polite">
        {messages.length === 0 && (
          <ul className="space-y-2">
            {suggestions.map((s) => (
              <li key={s}>
                <button type="button" onClick={() => send(s)} className="flex w-full items-center gap-3 rounded-lg bg-muted px-3 py-2.5 text-left text-sm text-slate-700 transition hover:bg-brand-50 hover:text-brand-700">
                  <MessageSquareText size={16} aria-hidden className="shrink-0 text-slate-400" /><span className="flex-1">{s}</span><ChevronRight size={16} aria-hidden className="text-slate-400" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-10 rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2 text-sm text-white" : "mr-6 rounded-2xl rounded-bl-md bg-muted px-3.5 py-2.5 text-sm"}>{m.content}</div>
        ))}
        {thinking && <p className="flex items-center gap-2 text-xs text-slate-500"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />Reading the case file…</p>}
        <div ref={end} />
      </div>
      <form className="m-3 flex items-center gap-2 rounded-full border border-line bg-muted p-1.5 pl-4 focus-within:border-brand-500 focus-within:bg-surface" onSubmit={(e) => { e.preventDefault(); send(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label="Question" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
        <button disabled={!q.trim() || thinking} aria-label="Ask" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-primary-ink transition hover:bg-primary-hover disabled:bg-slate-300"><ArrowUp size={16} aria-hidden /></button>
      </form>
    </section>
  );
}
