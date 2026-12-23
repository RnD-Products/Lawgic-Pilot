import Link from "next/link";
import { ChevronsUpDown, LogOut, Settings, UserRound, Users } from "lucide-react";
import { can, roleLabel } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "@/app/actions/auth";

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span aria-hidden style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size / 3)) }} className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-slate-200 to-slate-300 font-semibold text-slate-700 ring-2 ring-white">
      {initials(name)}
    </span>
  );
}

export default async function SidebarUser() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-2 transition hover:bg-surface [&::-webkit-details-marker]:hidden">
        <Avatar name={user.name} size={34} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{user.name}</span>
          <span className="block truncate text-xs text-slate-500">{user.email}</span>
        </span>
        <ChevronsUpDown size={16} aria-hidden className="shrink-0 text-slate-500" />
      </summary>
      <div className="absolute inset-x-0 bottom-full mb-2 rounded-xl bg-surface p-1.5 shadow-pop ring-1 ring-line">
        <p className="truncate px-3 py-2 text-xs text-slate-500">{user.firm.name} · {roleLabel(user.role)}</p>
        <Link href="/settings/account" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted"><UserRound size={16} aria-hidden />My account</Link>
        {can(user.role, "team.manage") && <Link href="/settings/team" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted"><Users size={16} aria-hidden />Team & roles</Link>}
        {can(user.role, "settings.manage") && <Link href="/settings" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted"><Settings size={16} aria-hidden />Firm settings</Link>}
        <form action={signOut}>
          <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"><LogOut size={16} aria-hidden />Sign out</button>
        </form>
      </div>
    </details>
  );
}
