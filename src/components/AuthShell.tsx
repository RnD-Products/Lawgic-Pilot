import { Scale, Mic, Gavel, ShieldCheck, CalendarDays } from "lucide-react";

const POINTS = [
  { icon: Mic, title: "Meetings become summaries", text: "Record a client meeting; approve the summary and tasks in one step." },
  { icon: Gavel, title: "Hearings update the case", text: "Paste an order and the next date, asks and client update are drafted." },
  { icon: ShieldCheck, title: "Private by default", text: "Firm-only data, audit log on every download, trust-safe billing." },
];

/** Sign-in, sign-up and onboarding: the form on the left, a calm brand panel on the right (desktop only). */
export default function AuthShell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-screen bg-canvas">
      <main className="flex flex-1 flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><Scale size={18} aria-hidden /></span>
          <span className="text-[15px] font-semibold tracking-tight">Lawgic Pilot</span>
        </div>
        <div className={`mx-auto my-auto w-full py-10 ${wide ? "max-w-2xl" : "max-w-md"}`}>{children}</div>
        <p className="text-xs text-slate-500">Lawgic Pilot · Built for small law firms</p>
      </main>
      <aside aria-hidden className="relative hidden w-[44%] max-w-[640px] overflow-hidden bg-brand-900 p-3 lg:block">
        <div className="flex h-full flex-col justify-between rounded-3xl bg-gradient-to-br from-brand-600 to-brand-900 p-10 text-white">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-brand-100">The case desk for lawyers</p>
            <h2 className="mt-3 max-w-sm text-4xl leading-tight">Every matter, every date and every client update in one calm place.</h2>
          </div>
          <div className="rounded-2xl bg-surface/95 p-5 text-ink">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Morgan v. Westfield Logistics</p>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-inset ring-line">Discovery</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
              {[["Next date", "Dec 24"], ["Open tasks", "4"], ["Billed", "$18.4k"]].map(([l, v]) => (
                <div key={l} className="rounded-lg bg-muted px-3 py-2"><p className="text-slate-500">{l}</p><p className="mt-0.5 text-base font-semibold">{v}</p></div>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-2 text-xs text-slate-500"><CalendarDays size={14} />Motion to compel hearing · Superior Court</p>
          </div>
          <ul className="space-y-4">
            {POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface/10 ring-1 ring-white/15"><Icon size={17} /></span>
                <div><p className="text-sm font-medium">{title}</p><p className="text-sm text-brand-100">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
