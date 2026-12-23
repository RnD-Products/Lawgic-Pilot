import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";
import SidebarUser from "@/components/SidebarUser";
import TopBar from "@/components/TopBar";
import { PageSkeleton, UserSkeleton } from "@/components/Skeleton";
import DemoBanner from "@/components/DemoBanner";
import { usesTempDemoDb } from "@/lib/demo-session";
import { Toaster } from "@/components/ui/Toast";
import { RoleMobileNav, SidebarNav } from "@/components/RoleNav";

// Two-part split: a full-height grey sidebar and a white main area, divided by one hairline. The window scrolls; the sidebar and top bar stay put.
// Pages read the session and the database at request time, so each streams in behind a Suspense boundary.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas md:flex-row">
      <Sidebar footer={<Suspense fallback={<UserSkeleton />}><SidebarUser /></Suspense>} nav={<SidebarNav />} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-1 flex-col">
          {usesTempDemoDb() && <DemoBanner />}
          <TopBar />
          <main className="w-full flex-1 px-4 pb-24 pt-6 md:px-8 md:py-7">
            <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
          </main>
        </div>
      </div>
      <Suspense fallback={null}><RoleMobileNav /></Suspense>
      <Toaster />
    </div>
  );
}
