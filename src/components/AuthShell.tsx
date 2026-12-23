import Image from "next/image";
import Link from "next/link";
import { Scale, ArrowUpRight } from "lucide-react";
import AuthSlides from "./AuthSlides";

/**
 * Sign-in, sign-up and onboarding.
 * Left: the form on a soft card (grey to warm sand), with a small note card below it.
 * Right (desktop): a green panel with rotating product lines and a tilted preview of the real dashboard.
 */
export default function AuthShell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-screen bg-[#eeeeef] p-3 sm:p-4">
      <div className="grid min-h-[calc(100vh-1.5rem)] gap-3 sm:min-h-[calc(100vh-2rem)] sm:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Form side */}
        <div className="flex min-w-0 flex-col gap-3 sm:gap-4">
          <main className="relative flex flex-1 flex-col overflow-hidden rounded-[28px] bg-[linear-gradient(160deg,#f7f7f8_0%,#f1f0ee_55%,#ece3d2_100%)] px-5 py-7 sm:px-10">
            {/* faint grid lines, as on a drafting sheet */}
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(#11121408_1px,transparent_1px),linear-gradient(90deg,#11121408_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />
            <Link href="/login" className="relative flex w-fit items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#111214] text-white"><Scale size={18} aria-hidden /></span>
              <span className="text-[15px] font-semibold tracking-tight">Lawgic Pilot</span>
            </Link>
            <div className={`relative mx-auto my-auto w-full py-10 ${wide ? "max-w-2xl" : "max-w-[400px]"}`}>{children}</div>
          </main>
          <footer className="flex items-center gap-4 rounded-[28px] bg-white px-5 py-4 sm:px-6">
            <div className="flex -space-x-2" aria-hidden>
              {[["#111214", "#fff"], ["#2fbf5e", "#111214"], ["#f26b1d", "#111214"]].map(([c, t], i) => (
                <span key={c} className="grid h-9 w-9 place-items-center rounded-full border-2 border-white text-[11px] font-semibold" style={{ background: c, color: t }}>{["AH", "JL", "SO"][i]}</span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Built for small law firms</p>
              <p className="truncate text-xs text-[#5f6268]">Cases, meetings, hearings and billing in one place</p>
            </div>
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f1f1f3]"><ArrowUpRight size={15} /></span>
          </footer>
        </div>

        {/* Product side */}
        <aside aria-hidden className="relative hidden overflow-hidden rounded-[28px] bg-[linear-gradient(165deg,#155c33_0%,#1d7a43_45%,#2fa95c_100%)] lg:block">
          <div aria-hidden className="absolute inset-0 opacity-[0.18] mix-blend-overlay [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:3px_3px]" />
          <div className="relative px-12 pt-14">
            <AuthSlides />
          </div>
          <div className="absolute -bottom-10 left-16 right-[-22%] top-[46%] [perspective:1600px]">
            <div className="h-full origin-top-left overflow-hidden rounded-2xl bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] ring-1 ring-black/5 [transform:rotateX(14deg)_rotateY(-10deg)_rotateZ(4deg)]">
              <Image src="/auth-dashboard.webp" alt="" width={1600} height={1025} priority className="h-auto w-full select-none" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
