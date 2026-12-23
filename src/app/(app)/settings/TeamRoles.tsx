"use client";
import { useState } from "react";
import { ROLES, PERMISSIONS } from "@/lib/demo/roles";
import { Card, Badge, DemoBadge, ConfirmButton } from "@/components/ui";

type Member = { id: string; name: string; email?: string; role: string; status: "Active" | "Invited" };
const LEVEL: Record<string, { label: string; cls: string }> = {
  full: { label: "Full", cls: "bg-muted text-slate-700" }, edit: { label: "Edit", cls: "bg-muted text-slate-700" },
  view: { label: "View", cls: "bg-slate-100 text-slate-700" }, none: { label: "—", cls: "text-slate-500" },
};
const fromDb = (r: string) => (r === "OWNER" ? "Owner" : r === "PARALEGAL" ? "Paralegal" : r === "STAFF" ? "Staff" : "Lawyer");

export default function TeamRoles({ team, currentUserId }: { team: { id: string; name: string; role: string; title?: string | null }[]; currentUserId: string }) {
  const [members, setMembers] = useState<Member[]>(team.map((t) => ({ id: t.id, name: t.name, role: fromDb(t.role), status: "Active" })));
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("Lawyer");
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  return (
    <Card className="min-w-0 md:col-span-2">
      <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">Team &amp; roles</h2><DemoBadge label="Demo: invites are not sent" /></div>
      <form className="mt-4 flex flex-wrap gap-2" onSubmit={(e) => {
        e.preventDefault(); if (!valid) return;
        setMembers([...members, { id: crypto.randomUUID(), name: email.trim().split("@")[0], email: email.trim(), role, status: "Invited" }]); setEmail("");
      }}>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="colleague@yourfirm.com" aria-label="Email to invite" className="min-w-48 flex-1 rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface px-3 py-2 text-sm" />
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role" className="rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface px-2 py-2 text-sm">{ROLES.filter((r) => r !== "Owner").map((r) => <option key={r}>{r}</option>)}</select>
        <button disabled={!valid} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink disabled:opacity-40">Send invite</button>
      </form>
      <ul className="mt-4 divide-y divide-line">
        {members.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <span className="min-w-0 flex-1"><span className="font-medium">{m.name}</span>{m.id === currentUserId && <span className="text-slate-500"> (you)</span>}{m.email && <span className="block text-xs text-slate-500">{m.email}</span>}</span>
            {m.status === "Invited" && <Badge tone="amber">Invite pending</Badge>}
            {m.role === "Owner" || m.id === currentUserId ? <Badge tone="violet">{m.role}</Badge> : (
              <select value={m.role} aria-label={`Role for ${m.name}`} onChange={(e) => setMembers(members.map((x) => (x.id === m.id ? { ...x, role: e.target.value } : x)))} className="rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface px-2 py-1 text-xs">
                {ROLES.filter((r) => r !== "Owner").map((r) => <option key={r}>{r}</option>)}
              </select>
            )}
            {m.status === "Invited" && <ConfirmButton confirmLabel="Cancel invite" onConfirm={() => setMembers(members.filter((x) => x.id !== m.id))}>Cancel</ConfirmButton>}
          </li>
        ))}
      </ul>
      <h3 className="mt-6 font-semibold">Permissions by role</h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead><tr className="text-left text-slate-500"><th className="py-2 font-medium">Area</th>{ROLES.map((r) => <th key={r} className="px-2 text-center font-medium">{r}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {PERMISSIONS.map((p) => (
              <tr key={p.area}><td className="py-2">{p.area}</td>{ROLES.map((r) => <td key={r} className="px-2 text-center"><span className={`inline-block rounded-full px-2 py-0.5 text-xs ${LEVEL[p.perms[r]].cls}`}>{LEVEL[p.perms[r]].label}</span></td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-500">Full = create, edit, delete and share. Role changes here are a preview and reset on reload.</p>
    </Card>
  );
}
