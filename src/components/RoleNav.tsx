import { getCurrentUser } from "@/lib/auth";
import { ActiveNav } from "./Sidebar";
import MobileNav from "./MobileNav";
import NewMenu from "./NewMenu";

// Server wrappers: read the signed-in person's role once and hand it to the client navs.
export async function SidebarNav() {
  const u = await getCurrentUser();
  return <ActiveNav role={u?.role ?? null} platformAdmin={u?.platformAdmin ?? false} preview={u?.firm.previewFeatures ?? false} />;
}
export async function RoleMobileNav() {
  const u = await getCurrentUser();
  return <MobileNav role={u?.role ?? null} platformAdmin={u?.platformAdmin ?? false} preview={u?.firm.previewFeatures ?? false} />;
}
export async function RoleNewMenu() {
  const u = await getCurrentUser();
  return <NewMenu role={u?.role ?? null} />;
}
