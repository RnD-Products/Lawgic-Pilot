/**
 * Loading shapes, one per page. Each mirrors the real layout of its page (same cards, columns,
 * tables and controls in the same places), so while a page loads it already looks like that page.
 * The light sweep across every shape is the `.sk` class in globals.css (off for reduced motion).
 */

type Size = string | number;
const px = (v: Size) => (typeof v === "number" ? `${v}px` : v);

/** One grey shape with the shimmer sweep. */
export function Bone({ w = "100%", h = 12, r = "full", className = "" }: { w?: Size; h?: Size; r?: "full" | "md" | "lg" | "xl"; className?: string }) {
  const round = { full: "rounded-full", md: "rounded-md", lg: "rounded-lg", xl: "rounded-xl" }[r];
  return <div className={`sk ${round} ${className}`} style={{ width: px(w), height: px(h) }} />;
}

function Wrap({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="page-enter" aria-busy="true" aria-label={label}>
      <span className="sr-only">{label}…</span>
      {children}
    </div>
  );
}

function Card({ children, className = "", pad = true }: { children: React.ReactNode; className?: string; pad?: boolean }) {
  return <div className={`rounded-2xl bg-surface ${pad ? "p-6" : ""} ${className}`}>{children}</div>;
}

/** Card heading: round icon, title and a one-line note, with optional controls on the right. */
function Head({ title = 150, note = 110, right }: { title?: number; note?: number; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Bone w={36} h={36} />
        <div className="space-y-2"><Bone w={title} h={14} /><Bone w={note} h={9} /></div>
      </div>
      {right}
    </div>
  );
}

/** Line of text under the page title, with buttons on the right. */
function Intro({ text = 360, buttons = [] as number[] }: { text?: number; buttons?: number[] }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <Bone w={text} h={11} className="max-w-full" />
      {buttons.length > 0 && <div className="flex gap-2">{buttons.map((w, i) => <Bone key={i} w={w} h={36} />)}</div>}
    </div>
  );
}

/** Row of number tiles (label, big figure, note). */
function Tiles({ n = 4, icon = false }: { n?: number; icon?: boolean }) {
  const cols = { 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[n] ?? "sm:grid-cols-4";
  return (
    <div className={`mb-6 grid gap-4 ${cols}`}>
      {Array.from({ length: n }, (_, i) => (
        <Card key={i} className="!p-5">
          <div className="flex items-center justify-between"><Bone w={[90, 110, 80, 100][i % 4]} h={9} />{icon && <Bone w={22} h={22} r="md" />}</div>
          <Bone w={[70, 54, 96, 64][i % 4]} h={22} r="md" className="mt-3" />
          <Bone w={[100, 80, 120, 90][i % 4]} h={8} className="mt-3" />
        </Card>
      ))}
    </div>
  );
}

/** Filter pills next to a search field, as on list cards. */
function Filters({ pills = [44, 60, 58], search = true }: { pills?: number[]; search?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex gap-1">{pills.map((w, i) => <Bone key={i} w={w} h={26} />)}</div>
      {search && <Bone w={150} h={30} />}
    </div>
  );
}

/** A table inside a card: header row then rows. `cols` holds relative widths; `lead` adds an icon or avatar before the first column. */
function Table({ cols, rows = 7, lead, twoLine = true, action = true }: { cols: number[]; rows?: number; lead?: "icon" | "avatar" | "dot" | "check"; twoLine?: boolean; action?: boolean }) {
  const total = cols.reduce((a, b) => a + b, 0);
  return (
    <div className="mt-5">
      <div className="flex items-center gap-4 border-b border-[#0c2426]/[0.06] px-6 pb-3">
        {cols.map((c, i) => <div key={i} style={{ width: `${(c / total) * 100}%` }}><Bone w={i === 0 ? 70 : 50} h={8} /></div>)}
        {action && <div className="w-6" />}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-4 border-b border-[#0c2426]/[0.04] px-6 py-[18px] last:border-0">
          {cols.map((c, i) => (
            <div key={i} className="flex min-w-0 items-center gap-3" style={{ width: `${(c / total) * 100}%` }}>
              {i === 0 && lead === "icon" && <Bone w={28} h={28} r="lg" className="shrink-0" />}
              {i === 0 && lead === "avatar" && <Bone w={30} h={30} className="shrink-0" />}
              {i === 0 && lead === "dot" && <Bone w={8} h={8} className="shrink-0" />}
              {i === 0 && lead === "check" && <Bone w={16} h={16} r="md" className="shrink-0" />}
              <div className="min-w-0 flex-1 space-y-1.5">
                <Bone w={`${[78, 62, 70, 55, 84, 66][(r + i) % 6]}%`} h={i === 0 ? 11 : 9} />
                {twoLine && i < 2 && <Bone w={`${[45, 38, 52, 40][(r + i) % 4]}%`} h={7} />}
              </div>
            </div>
          ))}
          {action && <Bone w={14} h={14} className="w-6 shrink-0" />}
        </div>
      ))}
    </div>
  );
}

/** Label above a field. */
function Field({ w = "100%", h = 40, label = 70 }: { w?: Size; h?: number; label?: number }) {
  return <div className="space-y-2" style={{ width: px(w) }}><Bone w={label} h={9} /><Bone w="100%" h={h} r="lg" /></div>;
}

/** Plain lines of text. */
function Lines({ n = 3, widths = [92, 80, 86, 64, 74] }: { n?: number; widths?: number[] }) {
  return <div className="space-y-2.5">{Array.from({ length: n }, (_, i) => <Bone key={i} w={`${widths[i % widths.length]}%`} h={10} />)}</div>;
}

/** Notice bar under the intro line. */
function Notice() {
  return <Card className="!rounded-xl !py-3 mb-5"><div className="flex items-center gap-3"><Bone w={14} h={14} /><Bone w="60%" h={9} /></div></Card>;
}

/** Labelled bars, as in the statistics cards. */
function Bars({ n = 6 }: { n?: number }) {
  return (
    <div className="mt-5 space-y-4">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="space-y-2">
          <div className="flex justify-between"><Bone w={[90, 70, 110, 80, 100, 60][i % 6]} h={9} /><Bone w={16} h={9} /></div>
          <Bone w={`${[40, 75, 30, 90, 55, 65][i % 6]}%`} h={5} />
        </div>
      ))}
    </div>
  );
}

/* ───────────────────────── Pages ───────────────────────── */

export function DashboardSkeleton() {
  return (
    <Wrap label="Loading dashboard">
      <Bone w={120} h={9} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <Bone w={300} h={30} r="md" />
        <div className="flex gap-2"><Bone w={200} h={36} /><Bone w={200} h={36} /></div>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card>
          <div className="flex items-center gap-3"><Bone w={32} h={32} /><div className="space-y-2"><Bone w={120} h={11} /><Bone w={90} h={8} /></div></div>
          <div className="mt-6 space-y-3"><Bone w="88%" h={20} r="md" /><Bone w="80%" h={20} r="md" /><Bone w="60%" h={20} r="md" /></div>
          <div className="mt-6 flex flex-wrap gap-2"><Bone w={140} h={30} /><Bone w={150} h={30} /><Bone w={120} h={30} /></div>
        </Card>
        <Card>
          <div className="flex justify-between"><Bone w={140} h={13} /><Bone w={50} h={9} /></div>
          <div className="mt-5 rounded-xl bg-canvas/60 p-4">
            <div className="flex gap-3"><Bone w={28} h={28} r="lg" /><div className="flex-1 space-y-2"><Bone w="80%" h={11} /><Bone w="60%" h={8} /></div></div>
            <Bone w="70%" h={22} className="mt-4" />
            <div className="mt-4 flex gap-2"><Bone w="50%" h={32} /><Bone w="50%" h={32} /></div>
          </div>
        </Card>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr_2fr]">
        <Card><Bone w={100} h={13} /><Bone w={80} h={8} className="mt-2" /><div className="mt-6 flex justify-center"><Bone w={150} h={80} r="xl" /></div><div className="mt-5"><Lines n={3} widths={[80, 70, 75]} /></div></Card>
        <Card><Bone w={110} h={13} /><Bone w={70} h={8} className="mt-2" /><Bone w={120} h={22} r="md" className="mt-5" /><div className="mt-6 flex h-16 items-end gap-2">{[50, 15, 30, 35, 40, 70].map((h, i) => <Bone key={i} w="100%" h={`${h}px`} r="md" />)}</div></Card>
        <Card><div className="flex justify-between"><Bone w={90} h={13} /><Bone w={110} h={30} /></div><Bone w={180} h={8} className="mt-2" /><div className="mt-6 space-y-3">{[60, 40, 55, 35].map((w, i) => <Bone key={i} w={`${w}%`} h={18} r="md" className={["ml-[8%]", "ml-[40%]", "ml-[25%]", "ml-[50%]"][i]} />)}</div></Card>
      </div>
    </Wrap>
  );
}

/** List pages: intro line, number tiles, then one table card. */
function ListPage({ label, buttons, tiles = 4, title = 130, pills, cols, lead, rows, twoLine }: { label: string; buttons?: number[]; tiles?: number; title?: number; pills?: number[]; cols: number[]; lead?: "icon" | "avatar" | "dot" | "check"; rows?: number; twoLine?: boolean }) {
  return (
    <Wrap label={label}>
      <Intro buttons={buttons} />
      {tiles > 0 && <Tiles n={tiles} />}
      <Card pad={false} className="pb-2 pt-6">
        <div className="px-6"><Head title={title} note={70} right={<Filters pills={pills} />} /></div>
        <Table cols={cols} lead={lead} rows={rows} twoLine={twoLine} />
      </Card>
    </Wrap>
  );
}

export const CasesSkeleton = () => <ListPage label="Loading cases" buttons={[110]} pills={[44, 60, 58]} cols={[3, 2, 1.4, 1.2, 1.3, 0.6]} />;
export const ClientsSkeleton = () => <ListPage label="Loading clients" pills={[44, 60, 58]} cols={[2.4, 3, 1.6, 1]} lead="avatar" twoLine={false} />;
export const BillingSkeleton = () => <ListPage label="Loading billing" pills={[40, 60, 60, 64, 50]} cols={[2.2, 3, 1, 1, 0.9, 1.4]} />;
export const DocumentsSkeleton = () => <ListPage label="Loading documents" buttons={[140]} pills={[44, 60, 60, 80]} cols={[3, 2.6, 1, 1.2, 0.8, 1]} lead="icon" />;
export const HearingsSkeleton = () => <ListPage label="Loading hearings" buttons={[130]} pills={[90, 64, 50]} cols={[1.2, 2.2, 2.6, 2.4, 1]} lead="dot" />;
export const RecordingsSkeleton = () => <ListPage label="Loading recordings" buttons={[140, 150]} pills={[50, 100, 90]} cols={[3, 2.6, 1.2, 0.8, 1.2]} lead="icon" />;
export const DeletedSkeleton = () => <ListPage label="Loading recently deleted" tiles={0} pills={[44, 80, 90]} cols={[3, 2.4, 1.4, 1.2]} lead="icon" rows={5} />;
export const AdminSkeleton = () => <ListPage label="Loading platform console" pills={[44, 60, 60]} cols={[3, 1.4, 1, 1.2, 1.4]} lead="avatar" />;
export const DocketsSkeleton = () => <ListPage label="Loading dockets" buttons={[150]} pills={[60, 70, 60]} cols={[1.2, 3, 2.4, 1.4, 1]} lead="dot" />;

export function TasksSkeleton() {
  return (
    <Wrap label="Loading tasks">
      <Intro />
      <Tiles />
      <Card pad={false} className="pb-2 pt-6">
        <div className="px-6"><Head title={80} note={60} right={<Filters pills={[56, 72, 76, 70, 60]} />} /></div>
        <div className="mt-5">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-[#0c2426]/[0.04] px-6 py-3.5 last:border-0">
              <Bone w={16} h={16} r="md" />
              <div className="flex-1 space-y-1.5"><Bone w={`${[34, 26, 40, 30, 28, 36][i]}%`} h={11} /><Bone w={`${[42, 36, 48, 40, 34, 44][i]}%`} h={7} /></div>
              <Bone w={[130, 130, 80, 80, 80, 90][i]} h={22} />
              <Bone w={14} h={14} />
            </div>
          ))}
        </div>
      </Card>
    </Wrap>
  );
}

export function TimeSkeleton() {
  return (
    <Wrap label="Loading time">
      <Intro />
      <Tiles n={3} icon />
      <Card>
        <Head title={190} note={320} right={<div className="flex items-center gap-2"><Bone w={50} h={9} /><Bone w={110} h={32} r="lg" /></div>} />
        <div className="mt-5 flex gap-1"><Bone w={90} h={26} /><Bone w={60} h={26} /><Bone w={84} h={26} /></div>
        <div className="mt-4 divide-y divide-[#0c2426]/[0.05]">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 py-4">
              <div className="flex-1 space-y-2"><Bone w={`${[48, 36, 44, 40, 50][i]}%`} h={11} /><Bone w={`${[34, 30, 36, 32, 34][i]}%`} h={8} /><Bone w={140} h={18} /></div>
              <Bone w={70} h={11} /><Bone w={64} h={28} /><Bone w={34} h={11} /><Bone w={44} h={11} />
            </div>
          ))}
        </div>
      </Card>
    </Wrap>
  );
}

export function IntakeSkeleton() {
  return (
    <Wrap label="Loading intake">
      <Intro buttons={[110]} />
      <div className="mb-3 flex gap-1"><Bone w={56} h={30} /><Bone w={96} h={30} /></div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[3, 1, 2, 1, 0, 1].map((n, c) => (
          <div key={c} className="min-h-[calc(100dvh-340px)] rounded-2xl bg-[#f6f7f7] p-2 ring-1 ring-[#0c2426]/[0.05]">
            <div className="mb-2 flex h-11 items-center gap-2 rounded-xl bg-white px-3"><Bone w={10} h={10} r="md" /><Bone w={[40, 90, 110, 56, 76, 64][c]} h={11} /><Bone w={20} h={20} r="md" /></div>
            <div className="space-y-2">
              {n === 0 && <div className="grid place-items-center gap-2 rounded-xl border border-dashed border-[#0c2426]/15 py-7"><Bone w={16} h={16} r="md" /><Bone w={70} h={8} /></div>}
              {Array.from({ length: n }, (_, i) => (
                <div key={i} className="rounded-xl bg-surface p-3.5">
                  <div className="flex justify-between"><Bone w={70} h={16} r="md" /><Bone w={40} h={9} /></div>
                  <Bone w="70%" h={12} className="mt-3" />
                  <div className="mt-2 space-y-1.5"><Bone w="95%" h={8} /><Bone w="75%" h={8} /></div>
                  <div className="mt-3 flex justify-between border-t border-dashed border-[#0c2426]/12 pt-2.5"><Bone w={24} h={24} /><Bone w={64} h={20} /></div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Wrap>
  );
}

export function TemplatesSkeleton() {
  return (
    <Wrap label="Loading templates">
      <div className="mb-5 flex justify-between"><Bone w={330} h={11} /><Bone w={140} h={24} /></div>
      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <Card className="!p-4">
          <Field label={80} /><div className="mt-3"><Field label={40} /></div>
          <div className="mt-5 space-y-1">
            {Array.from({ length: 7 }, (_, i) => <div key={i} className={`space-y-1.5 rounded-lg p-2.5 ${i === 0 ? "bg-canvas/70" : ""}`}><Bone w={`${[70, 85, 60, 80, 55, 90, 75][i]}%`} h={11} /><Bone w="45%" h={7} /></div>)}
          </div>
        </Card>
        <Card>
          <div className="flex flex-wrap justify-between gap-3"><div className="space-y-2"><Bone w={170} h={16} r="md" /><Bone w={70} h={8} /></div><Field w={240} label={80} /></div>
          <div className="mt-4 flex flex-wrap gap-1.5">{[80, 96, 90, 86, 110, 96, 104, 70].map((w, i) => <Bone key={i} w={w} h={20} r="md" />)}</div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {[0, 1].map((k) => <div key={k}><Bone w={60} h={9} /><div className="mt-2 h-[420px] rounded-xl border border-[#0c2426]/[0.08] p-4"><Lines n={9} widths={[30, 50, 92, 86, 70, 0, 80, 60, 40]} /></div></div>)}
          </div>
        </Card>
      </div>
    </Wrap>
  );
}

export function StatsSkeleton() {
  return (
    <Wrap label="Loading statistics">
      <Intro buttons={[110]} />
      <div className="mb-4 flex gap-1">{[56, 56, 70, 64, 60].map((w, i) => <Bone key={i} w={w} h={28} />)}</div>
      <Tiles icon />
      <div className="grid gap-5 lg:grid-cols-3">
        {[9, 6, 4].map((n, i) => <Card key={i}><Head title={[170, 150, 140][i]} note={120} /><Bars n={n} /></Card>)}
      </div>
    </Wrap>
  );
}

export function AnalyticsSkeleton() {
  return (
    <Wrap label="Loading analytics">
      <Intro />
      <div className="mb-4 flex gap-1">{[70, 64, 120].map((w, i) => <Bone key={i} w={w} h={30} />)}</div>
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <Card className="!p-4"><Bone w="100%" h={36} r="lg" /><div className="mt-4 space-y-1">{Array.from({ length: 6 }, (_, i) => <div key={i} className="flex items-center gap-3 rounded-lg p-2.5"><Bone w={30} h={30} /><div className="flex-1 space-y-1.5"><Bone w="70%" h={11} /><Bone w="45%" h={7} /></div></div>)}</div></Card>
        <div className="space-y-5"><Tiles /><Card><Head /><Bars n={5} /></Card></div>
      </div>
    </Wrap>
  );
}

export function ResearchSkeleton() {
  return (
    <Wrap label="Loading research">
      <Intro />
      <Card><Bone w="100%" h={44} r="lg" /><div className="mt-3 flex gap-2">{[80, 90, 70, 100].map((w, i) => <Bone key={i} w={w} h={26} />)}</div></Card>
      <div className="mt-5 space-y-4">{Array.from({ length: 4 }, (_, i) => <Card key={i}><div className="flex justify-between"><Bone w={`${[45, 38, 50, 42][i]}%`} h={14} r="md" /><Bone w={70} h={22} /></div><Bone w={200} h={8} className="mt-2" /><div className="mt-4"><Lines n={2} /></div></Card>)}</div>
    </Wrap>
  );
}

export function KnowledgeSkeleton() {
  return (
    <Wrap label="Loading knowledge base">
      <Intro buttons={[130]} />
      <div className="mb-4 flex flex-wrap gap-2"><Bone w={260} h={36} /><Bone w={60} h={28} /><Bone w={80} h={28} /><Bone w={70} h={28} /></div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Card key={i}><div className="flex justify-between"><Bone w={80} h={20} r="md" /><Bone w={14} h={14} /></div><Bone w="75%" h={14} r="md" className="mt-4" /><div className="mt-3"><Lines n={3} /></div><div className="mt-5 flex justify-between"><Bone w={90} h={8} /><Bone w={90} h={30} /></div></Card>)}</div>
    </Wrap>
  );
}

export function ReceptionistSkeleton() {
  return (
    <Wrap label="Loading receptionist">
      <Intro buttons={[120]} />
      <div className="mb-3 flex gap-1">{[84, 90, 76].map((w, i) => <Bone key={i} w={w} h={30} />)}</div>
      <Tiles />
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <Card pad={false} className="pb-2 pt-6"><div className="px-6"><Head /></div><Table cols={[2.4, 2, 1.2, 1]} lead="avatar" rows={6} /></Card>
        <Card><Head title={120} /><div className="mt-5 space-y-3">{Array.from({ length: 5 }, (_, i) => <div key={i} className={`flex ${i % 2 ? "justify-end" : ""}`}><Bone w={`${[70, 55, 80, 50, 65][i]}%`} h={34} r="xl" /></div>)}</div></Card>
      </div>
    </Wrap>
  );
}

export function SearchSkeleton() {
  return (
    <Wrap label="Searching">
      <Bone w={540} h={40} className="max-w-full" />
      <Bone w={150} h={10} className="mt-5" />
      <div className="mt-3 flex gap-1.5">{[56, 58, 84, 70].map((w, i) => <Bone key={i} w={w} h={22} />)}</div>
      <div className="mt-4 space-y-3">
        {[1, 1, 3, 2].map((n, g) => (
          <Card key={g} className="!py-4">
            <div className="flex items-center gap-2"><Bone w={14} h={14} r="md" /><Bone w={[50, 54, 80, 64][g]} h={10} /><Bone w={10} h={10} /></div>
            <div className="mt-3 divide-y divide-[#0c2426]/[0.05]">{Array.from({ length: n }, (_, i) => <div key={i} className="space-y-1.5 py-2.5"><Bone w={`${[26, 18, 22, 20][(g + i) % 4]}%`} h={11} /><Bone w={`${[34, 28, 30, 26][(g + i) % 4]}%`} h={8} /></div>)}</div>
          </Card>
        ))}
      </div>
    </Wrap>
  );
}

export function HearingNewSkeleton() {
  return (
    <Wrap label="Loading hearing form">
      <Intro text={520} />
      <Notice />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="grid grid-cols-[1.4fr_1fr] gap-3"><Field label={40} /><Field label={80} /></div>
          <div className="mt-4"><Field label={80} /></div>
          <div className="mt-4 flex flex-wrap gap-2"><Bone w={150} h={30} /><Bone w={120} h={30} /><Bone w={110} h={30} /></div>
          <Bone w="100%" h={150} r="lg" className="mt-4" />
          <Bone w={150} h={36} className="mt-5" />
        </Card>
        <Card><Head title={70} note={170} /><div className="mt-10 grid place-items-center gap-3"><Bone w={36} h={36} /><Bone w={170} h={14} r="md" /><Bone w={300} h={9} className="max-w-full" /><Bone w={240} h={9} className="max-w-full" /></div></Card>
      </div>
    </Wrap>
  );
}

export function RecorderSkeleton() {
  return (
    <Wrap label="Loading recorder">
      <Intro />
      <Notice />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <Head title={140} note={110} />
          <div className="mt-6 space-y-4"><Field label={40} /><Field label={90} /></div>
          <Bone w={90} h={9} className="mt-4" />
          <div className="mt-2 grid grid-cols-2 gap-3"><Bone w="100%" h={74} r="xl" /><Bone w="100%" h={74} r="xl" /></div>
        </Card>
        <Card>
          <Head title={150} note={160} />
          <div className="mt-5 border-l-2 border-[#0c2426]/10 pl-4"><Lines n={3} /></div>
          <div className="mt-5"><Field label={170} /></div>
          <div className="mt-4 flex gap-3"><Bone w={16} h={16} r="md" /><Bone w="80%" h={9} /></div>
          <Bone w="100%" h={40} className="mt-5" />
          <Bone w="70%" h={8} className="mx-auto mt-3" />
        </Card>
      </div>
    </Wrap>
  );
}

export function RecordingSkeleton() {
  return (
    <Wrap label="Loading recording">
      <Bone w={100} h={10} className="mb-4" />
      <Card>
        <div className="flex justify-between gap-3">
          <div className="flex gap-4"><Bone w={40} h={40} /><div className="space-y-2.5"><Bone w={240} h={18} r="md" /><Bone w={170} h={9} /><div className="flex gap-2"><Bone w={110} h={20} /><Bone w={170} h={20} /></div></div></div>
          <div className="flex gap-2"><Bone w={100} h={34} /><Bone w={34} h={34} /></div>
        </div>
        <div className="mt-5 space-y-2.5"><Bone w="55%" h={9} /><Bone w="45%" h={9} /></div>
      </Card>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card><Bone w={90} h={14} r="md" /><Bone w={110} h={8} className="mt-2" /><div className="mt-5"><Lines n={3} /></div><Bone w={70} h={8} className="mt-5" /><div className="mt-3"><Lines n={2} widths={[50, 40]} /></div><Bone w={80} h={8} className="mt-5" /><div className="mt-3"><Lines n={2} widths={[45, 38]} /></div></Card>
        <Card><Bone w={100} h={14} r="md" /><Bone w={50} h={8} className="mt-2" /><div className="mt-5 space-y-4">{Array.from({ length: 5 }, (_, i) => <div key={i} className="flex gap-3"><Bone w={40} h={9} /><div className="flex-1"><Lines n={2} widths={[90, 60 + i * 5]} /></div></div>)}</div></Card>
      </div>
    </Wrap>
  );
}

export function CaseSkeleton() {
  return (
    <Wrap label="Loading case">
      <Card>
        <div className="flex flex-wrap justify-between gap-3">
          <div className="flex gap-4"><Bone w={48} h={48} r="xl" /><div className="space-y-2.5"><div className="flex gap-2"><Bone w={260} h={18} r="md" /><Bone w={64} h={20} /><Bone w={64} h={20} /></div><Bone w={200} h={9} /><Bone w={380} h={8} className="max-w-full" /></div></div>
          <div className="flex gap-2"><Bone w={140} h={36} /><Bone w={150} h={36} /><Bone w={36} h={36} /></div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className={`space-y-2 ${i ? "md:border-l md:border-[#0c2426]/[0.06] md:pl-4" : ""}`}><Bone w={60} h={8} /><Bone w={[64, 24, 34, 60][i]} h={20} r="md" /><Bone w={[150, 60, 80, 60][i]} h={8} /></div>)}
        </div>
      </Card>
      <div className="mb-3 mt-9 flex gap-1.5">{[84, 96, 88, 76, 64, 70, 96].map((w, i) => <Bone key={i} w={w} h={30} />)}</div>
      <Card>
        <div className="flex justify-between"><Head title={60} note={60} /><Bone w={150} h={34} r="lg" /></div>
        <div className="mt-6 flex items-center justify-between">{Array.from({ length: 8 }, (_, i) => <div key={i} className="grid place-items-center gap-2"><Bone w={20} h={20} /><Bone w={[44, 70, 56, 60, 64, 54, 34, 44][i]} h={8} /></div>)}</div>
      </Card>
      <Card className="mt-5"><Head title={130} note={70} /><div className="mt-5 space-y-2.5"><Bone w={180} h={9} /><Bone w="70%" h={10} /></div></Card>
      <Card className="mt-5"><Head title={80} note={110} /><div className="mt-5 space-y-3">{Array.from({ length: 3 }, (_, i) => <div key={i} className="flex gap-3"><Bone w={22} h={22} /><Bone w={`${[40, 50, 36][i]}%`} h={10} /></div>)}</div></Card>
    </Wrap>
  );
}

export function ClientSkeleton() {
  return (
    <Wrap label="Loading client">
      <Bone w={80} h={10} className="mb-4" />
      <Card>
        <div className="flex gap-4"><Bone w={48} h={48} /><div className="space-y-2.5"><Bone w={180} h={18} r="md" /><div className="flex gap-3"><Bone w={180} h={9} /><Bone w={110} h={9} /></div></div></div>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className={`space-y-2 ${i ? "md:border-l md:border-[#0c2426]/[0.06] md:pl-4" : ""}`}><Bone w={50} h={8} /><Bone w={[24, 40, 90, 24][i]} h={20} r="md" /><Bone w={[60, 120, 50, 90][i]} h={8} /></div>)}</div>
      </Card>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2"><Head title={70} note={60} /><div className="mt-5 flex justify-between border-t border-[#0c2426]/[0.06] pt-4"><div className="space-y-2"><Bone w={170} h={11} /><Bone w={220} h={8} /></div><div className="flex gap-2"><Bone w={64} h={20} /><Bone w={70} h={20} /></div></div></Card>
        <Card><Head title={110} note={160} /><div className="mt-5 space-y-2.5"><Bone w="70%" h={10} /><Bone w="90%" h={8} /><Bone w={110} h={9} className="mt-3" /></div></Card>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card><Head title={120} note={170} /><Bone w={80} h={30} className="mt-5" /><Bone w={60} h={22} r="md" className="mt-4" /><div className="mt-3"><Lines n={2} widths={[90, 50]} /></div></Card>
        <Card pad={false} className="pb-2 pt-6 lg:col-span-2"><div className="px-6"><Head title={80} note={50} /></div><Table cols={[1.2, 2.4, 1.4, 1, 1]} rows={3} twoLine={false} action={false} /></Card>
      </div>
    </Wrap>
  );
}

export function StatementSkeleton() {
  return (
    <Wrap label="Loading statement">
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex justify-between"><Bone w={110} h={10} /><Bone w={90} h={34} /></div>
        <Card className="!p-10">
          <div className="flex justify-between"><div className="space-y-2.5"><Bone w={180} h={18} r="md" /><Bone w={150} h={9} /><Bone w={120} h={9} /></div><div className="space-y-2.5 text-right"><Bone w={110} h={14} r="md" /><Bone w={90} h={9} /></div></div>
          <div className="mt-10 space-y-2"><Bone w={70} h={8} /><Bone w={160} h={12} /></div>
          <div className="-mx-10 mt-8"><Table cols={[1.2, 3, 1.2, 1]} rows={6} twoLine={false} action={false} /></div>
          <div className="mt-6 flex justify-end"><div className="w-56 space-y-2.5"><Bone w="100%" h={10} /><Bone w="100%" h={10} /><Bone w="100%" h={16} r="md" /></div></div>
        </Card>
      </div>
    </Wrap>
  );
}

/* ─────────────── Settings (the firm name and tabs above stay on screen) ─────────────── */

export function FirmSettingsSkeleton() {
  return (
    <Wrap label="Loading firm settings">
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="lg:row-span-3">
          <Head title={110} note={260} />
          <div className="mt-6 grid grid-cols-2 gap-4"><Field label={70} /><Field label={44} /></div>
          <div className="mt-4"><Field label={56} h={44} /></div>
          <div className="mt-4 grid grid-cols-[2fr_1fr_1fr] gap-4"><Field label={56} /><Field label={80} /><Field label={90} /></div>
          <div className="mt-4"><Field label={170} h={48} /></div>
          <div className="mt-5 flex justify-end"><Bone w={110} h={36} /></div>
        </Card>
        <Card><Head title={120} note={250} /><div className="mt-5 flex flex-wrap gap-1.5">{[90, 74, 80, 92, 104, 80, 120, 140, 80].map((w, i) => <Bone key={i} w={w} h={22} />)}</div><Bone w={140} h={10} className="mt-4" /></Card>
        <Card><Head title={50} note={150} /><Bone w={70} h={20} r="md" className="mt-5" /><div className="mt-3"><Lines n={2} widths={[90, 40]} /></div><Bone w={100} h={10} className="mt-4" /></Card>
        <Card><Head title={140} note={300} /><div className="mt-5 flex justify-between"><Bone w={50} h={10} /><Bone w={36} h={20} /></div></Card>
      </div>
    </Wrap>
  );
}

export function TeamSettingsSkeleton() {
  return (
    <Wrap label="Loading team">
      <Tiles />
      <Card pad={false} className="pb-2 pt-6">
        <div className="px-6"><Head title={70} note={70} right={<Bone w={130} h={36} />} /></div>
        <div className="mt-4 px-6"><Filters pills={[44, 60, 100, 84]} /></div>
        <Table cols={[3.4, 1.4, 1.2, 0.7, 1.2]} lead="avatar" rows={6} />
      </Card>
    </Wrap>
  );
}

export function AccountSettingsSkeleton() {
  return (
    <Wrap label="Loading your account">
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><Head title={70} note={200} /><div className="mt-6 space-y-4"><Field label={40} /><Field label={56} /><Field label={40} /></div><Bone w={260} h={8} className="mt-2" /><div className="mt-5 flex justify-between"><div className="space-y-2"><Bone w={150} h={10} /><Bone w={260} h={8} /></div><Bone w={70} h={20} /></div><div className="mt-5 flex justify-end"><Bone w={110} h={36} /></div></Card>
        <div className="space-y-5">
          <Card><Head title={90} note={210} /><div className="mt-6 space-y-4"><Field label={110} /><div className="grid grid-cols-2 gap-4"><Field label={90} /><Field label={130} /></div></div><div className="mt-5 flex justify-end"><Bone w={140} h={36} /></div></Card>
          <Card><div className="flex items-center justify-between"><div className="space-y-2"><Bone w={70} h={12} /><Bone w={200} h={8} /></div><Bone w={90} h={34} /></div></Card>
        </div>
      </div>
    </Wrap>
  );
}

export function JurisdictionSettingsSkeleton() {
  return (
    <Wrap label="Loading jurisdiction settings">
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="lg:row-span-2">
          <Head title={100} note={150} right={<Bone w={120} h={22} />} />
          <div className="mt-6 grid grid-cols-2 gap-4"><Field label={56} /><Field label={40} /><Field label={80} /><Field label={60} /></div>
          <div className="mt-6 border-t border-[#0c2426]/[0.06] pt-6"><Head title={160} note={260} /><div className="mt-5 grid grid-cols-2 gap-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="space-y-2"><Bone w={90} h={8} /><Bone w={140} h={11} /></div>)}</div></div>
        </Card>
        <Card><Head title={100} note={120} /><div className="mt-5 space-y-3">{Array.from({ length: 5 }, (_, i) => <div key={i} className="flex items-center gap-2.5"><Bone w={14} h={14} /><Bone w={60} h={10} />{i > 0 && <Bone w={80} h={20} />}</div>)}</div></Card>
        <Card><Head title={80} note={170} /><div className="mt-5 space-y-3">{Array.from({ length: 3 }, (_, i) => <div key={i} className="grid grid-cols-2"><Bone w={90} h={10} /><Bone w={70} h={10} /></div>)}</div><Bone w="85%" h={8} className="mt-4" /></Card>
      </div>
      <div className="mt-5 flex justify-end"><Bone w={130} h={36} /></div>
    </Wrap>
  );
}

export function DevelopersSettingsSkeleton() {
  return (
    <Wrap label="Loading integrations">
      <Card>
        <Head title={170} note={290} />
        <div className="mt-5 divide-y divide-[#0c2426]/[0.05]">{Array.from({ length: 5 }, (_, i) => <div key={i} className="flex justify-between py-3"><Bone w={[240, 180, 160, 230, 210][i]} h={11} /><Bone w={150} h={20} /></div>)}</div>
      </Card>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {[0, 1].map((k) => <Card key={k}><Head title={[80, 100][k]} note={170} right={<Bone w={90} h={22} />} /><div className="mt-5 space-y-5">{[0, 1].map((i) => <div key={i} className="flex justify-between"><div className="flex-1 space-y-2"><Bone w="45%" h={11} /><Bone w="40%" h={8} /><Bone w="70%" h={8} /></div><Bone w={50} h={10} /></div>)}</div><Bone w="100%" h={38} r="lg" className="mt-5" /><div className="mt-3 flex flex-wrap gap-1.5">{[80, 84, 100, 110, 90, 96].map((w, i) => <Bone key={i} w={w} h={20} r="md" />)}</div></Card>)}
      </div>
    </Wrap>
  );
}

export function SecuritySettingsSkeleton() {
  return (
    <Wrap label="Loading security">
      <Card><Head title={110} note={250} /><div className="mt-5"><Lines n={2} widths={[95, 40]} /></div><div className="mt-4 space-y-2.5">{[50, 45, 38].map((w, i) => <Bone key={i} w={`${w}%`} h={9} />)}</div></Card>
      <Card pad={false} className="mt-5 pb-2 pt-6">
        <div className="px-6"><Head title={110} note={200} right={<div className="flex gap-2"><Bone w={180} h={34} /><Bone w={120} h={34} /></div>} /></div>
        <Table cols={[1.4, 2, 3]} rows={8} twoLine={false} action={false} />
      </Card>
    </Wrap>
  );
}
