/** Loading state between pages: white cards in the real layout with soft grey lines, so the page looks like it is filling in, not broken or offline. */
function Line({ w, h = "h-3" }: { w: string; h?: string }) {
  return <div className={`${h} rounded-full bg-[#0c2426]/[0.06]`} style={{ width: w }} />;
}
function CardSkel({ lines = 3, className = "" }: { lines?: number; className?: string }) {
  return (
    <div className={`rounded-2xl bg-surface p-6 ${className}`}>
      <div className="flex items-center gap-3"><div className="h-9 w-9 rounded-full bg-[#0c2426]/[0.06]" /><div className="space-y-2"><Line w="140px" h="h-3.5" /><Line w="200px" h="h-2.5" /></div></div>
      <div className="mt-6 space-y-3">{Array.from({ length: lines }, (_, i) => <Line key={i} w={`${[92, 78, 85, 64, 88][i % 5]}%`} />)}</div>
    </div>
  );
}
export function PageSkeleton() {
  return (
    <div className="page-enter" aria-busy="true" aria-label="Loading"><div className="motion-safe:animate-pulse [animation-duration:1.6s]">
      <span className="sr-only">Loading…</span>
      <div className="grid gap-6 lg:grid-cols-2">
        <CardSkel lines={5} />
        <CardSkel lines={5} />
      </div>
      <CardSkel lines={4} className="mt-6" />
    </div></div>
  );
}

export function UserSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-4 w-28 rounded bg-slate-200" />
      <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
    </div>
  );
}
