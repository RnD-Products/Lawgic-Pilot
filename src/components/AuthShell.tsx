import Image from "next/image";
import Link from "next/link";
import { Scale } from "lucide-react";
import AuthSlides from "./AuthSlides";

/**
 * Sign-in, sign-up and onboarding.
 * One light frame on the grey canvas: the form on the left (logo top, footer link bottom),
 * a flat green panel on the right with rotating product lines and a tilted preview of the real dashboard.
 */
export default function AuthShell({ children, wide = false, footer }: { children: React.ReactNode; wide?: boolean; footer?: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#eeeeef] sm:p-4 lg:p-6">
      <div className="mx-auto grid min-h-screen max-w-[1440px] overflow-hidden bg-[#f7f7f8] sm:min-h-[calc(100vh-2rem)] sm:rounded-[28px] lg:min-h-[calc(100vh-3rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* Form side */}
        <main className="relative flex min-w-0 flex-col px-6 py-7 sm:px-10 sm:py-9">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(#1112140a_1px,transparent_1px),linear-gradient(90deg,#1112140a_1px,transparent_1px)] bg-[size:96px_96px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
          <Link href="/login" className="relative w-fit text-[17px] font-semibold tracking-tight">Lawgic Pilot</Link>
          <div className={`relative mx-auto my-auto w-full py-10 ${wide ? "max-w-2xl" : "max-w-[340px]"}`}>
            {!wide && (
              <span className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-[#3a8530] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
                <Scale size={22} aria-hidden />
              </span>
            )}
            {children}
          </div>
          {footer && <div className="relative flex items-center justify-between text-sm text-[#5f6268]">{footer}</div>}
        </main>

        {/* Product side */}
        <aside aria-hidden className="relative m-2 hidden overflow-hidden rounded-[22px] bg-[#3a8530] lg:block">
          <div className="absolute inset-0 opacity-25 mix-blend-overlay [background-image:url('data:image/svg+xml;utf8,<svg_xmlns=%22http://www.w3.org/2000/svg%22_width=%22160%22_height=%22160%22><filter_id=%22n%22><feTurbulence_type=%22fractalNoise%22_baseFrequency=%220.9%22_numOctaves=%222%22/></filter><rect_width=%22100%25%22_height=%22100%25%22_filter=%22url(%23n)%22/></svg>')]" />
          <div className="relative px-10 pt-12 xl:px-12">
            <AuthSlides />
          </div>
          <div className="absolute bottom-[-12%] left-[14%] right-[-30%] top-[31%] [perspective:1800px]">
            <div className="h-full origin-top-left overflow-hidden rounded-[18px] bg-white shadow-[0_40px_80px_-30px_rgba(0,0,0,0.45)] [transform:rotateX(18deg)_rotateY(-14deg)_rotateZ(9deg)]">
              <Image src="/auth-dashboard.webp" alt="" width={1600} height={1025} priority className="h-auto w-full select-none" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
