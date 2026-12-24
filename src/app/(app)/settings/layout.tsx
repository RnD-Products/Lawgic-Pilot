import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import SettingsNav from "./SettingsNav";

// The firm name and section tabs stay on screen while you switch between settings pages; only the section below reloads.
async function SettingsChrome() {
  const user = await requireUser();
  return (
    <>
      <h1 className="sr-only">Settings</h1>
      <p className="mb-6 text-sm text-slate-500">{user.firm.name}</p>
      <SettingsNav role={user.role} />
    </>
  );
}

function ChromeFallback() {
  return (
    <div aria-hidden>
      <div className="mb-6 h-5 w-32 rounded bg-slate-200/70" />
      <div className="mb-3 flex gap-2">{[88, 120, 104, 190, 150, 170].map((w, i) => <div key={i} className="h-9 rounded-full bg-white/70" style={{ width: w }} />)}</div>
    </div>
  );
}

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<ChromeFallback />}><SettingsChrome /></Suspense>
      {children}
    </>
  );
}
