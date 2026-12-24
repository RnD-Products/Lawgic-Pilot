"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, KeyRound, Link2, Lock, Mail, Pencil, Power, Search, ShieldCheck, UserPlus, Users, X } from "lucide-react";
import { Card, SectionTitle, StatTile, Badge, Menu, Modal, ConfirmDialog, Switch, toast, btn, fieldBlock, labelText, table, type MenuItem } from "@/components/ui";
import { ROLE_INFO, PERMISSION_AREAS, ROLE_KEYS, roleLabel, type RoleKey } from "@/lib/permissions";
import { cancelInvite, changeRole, inviteMember, memberLink, setMemberActive, setRestrictCaseAccess, updateMember } from "@/app/actions/team";

export type TeamMember = {
  id: string; name: string; email: string; role: string; title: string | null;
  status: "active" | "invited" | "off"; invitedAt: string | null; lastActiveAt: string | null; cases: number;
};

const STATUS: Record<TeamMember["status"], { label: string; tone: string }> = {
  active: { label: "Active", tone: "green" }, invited: { label: "Invite pending", tone: "amber" }, off: { label: "Turned off", tone: "slate" },
};
const LEVEL: Record<string, string> = { full: "Full", edit: "Edit", view: "View", none: "—" };
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
function ago(iso: string | null) {
  if (!iso) return "Never";
  const d = Math.round((Date.now() - new Date(iso).getTime()) / 864e5);
  return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d < 30 ? `${d} days ago` : new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** A link shown once after it's made, with a copy button. Email isn't connected, so the admin passes it on. */
function LinkBox({ link, note }: { link: string; note: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-2xl bg-canvas p-4">
      <p className="text-sm text-slate-600">{note}</p>
      <div className="mt-3 flex gap-2">
        <input readOnly value={link} aria-label="Link" onFocus={(e) => e.currentTarget.select()} className="h-10 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 font-mono text-xs" />
        <button type="button" className={btn.smallPrimary + " h-10 px-4"} onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); toast("Link copied"); }}>
          {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}{copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="mt-2 text-xs text-slate-500">Works once and expires in 7 days.</p>
    </div>
  );
}

function RolePicker({ value, onChange, roles }: { value: string; onChange: (r: RoleKey) => void; roles: RoleKey[] }) {
  return (
    <fieldset className="grid gap-2">
      <legend className={labelText}>Role</legend>
      {roles.map((r) => (
        <label key={r} className={`flex cursor-pointer gap-3 rounded-xl border p-3 text-sm transition ${value === r ? "border-[#0c2426] bg-canvas" : "border-line hover:border-slate-300"}`}>
          <input type="radio" name="role" value={r} checked={value === r} onChange={() => onChange(r)} className="mt-0.5 accent-[#0c2426]" />
          <span><span className="font-medium">{ROLE_INFO[r].label}</span><span className="block text-xs text-slate-500">{ROLE_INFO[r].description}</span></span>
        </label>
      ))}
    </fieldset>
  );
}

function InviteDialog({ roles, onClose }: { roles: RoleKey[]; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [form, setForm] = useState({ name: "", email: "", title: "", role: "LAWYER" as RoleKey });
  const [error, setError] = useState<string>();
  const [link, setLink] = useState<string>();
  const valid = form.name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  return (
    <Modal onClose={onClose} labelledBy="invite-title" className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-surface p-6">
      <div className="flex items-start justify-between gap-4">
        <div><h2 id="invite-title" className="text-lg font-semibold">{link ? `${form.name.split(" ")[0]} is invited` : "Invite someone"}</h2>
          <p className="mt-1 text-sm text-slate-500">{link ? "Send them this link to set a password and join." : "They'll get the access their role allows. You can change it later."}</p></div>
        <button type="button" onClick={onClose} aria-label="Close" className={btn.icon + " h-9 w-9"}><X size={16} aria-hidden /></button>
      </div>
      {link ? (
        <div className="mt-5 grid gap-4">
          <LinkBox link={link} note={`Email sending isn't connected yet, so copy this link and send it to ${form.email}.`} />
          <div className="flex justify-end gap-2">
            <button type="button" className={btn.secondary} onClick={() => { setLink(undefined); setForm({ name: "", email: "", title: "", role: form.role }); }}>Invite another</button>
            <button type="button" className={btn.primary} onClick={onClose}>Done</button>
          </div>
        </div>
      ) : (
        <form className="mt-5 grid gap-4" onSubmit={(e) => {
          e.preventDefault(); setError(undefined);
          start(async () => {
            const r = await inviteMember(form);
            if (!r.ok) return setError(r.error);
            setLink(r.link); router.refresh();
          });
        }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className={labelText}>Name</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldBlock} placeholder="Jordan Ellis" /></label>
            <label><span className={labelText}>Job title <span className="font-normal text-slate-500">(optional)</span></span><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={fieldBlock} placeholder="Associate" /></label>
          </div>
          <label><span className={labelText}>Work email</span><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={fieldBlock} placeholder="jordan@yourfirm.com" /></label>
          <RolePicker value={form.role} onChange={(role) => setForm({ ...form, role })} roles={roles} />
          {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className={btn.secondary} onClick={onClose}>Cancel</button>
            <button disabled={!valid || pending} className={btn.primary}><UserPlus size={16} aria-hidden />{pending ? "Inviting…" : "Create invite"}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function EditDialog({ m, onClose }: { m: TeamMember; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState(m.name);
  const [title, setTitle] = useState(m.title ?? "");
  const [error, setError] = useState<string>();
  return (
    <Modal onClose={onClose} labelledBy="edit-member" className="w-full max-w-md rounded-2xl bg-surface p-6">
      <h2 id="edit-member" className="text-lg font-semibold">Edit {m.name}</h2>
      <form className="mt-4 grid gap-4" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await updateMember(m.id, { name, title }); if (!r.ok) return setError(r.error); toast("Details saved"); router.refresh(); onClose(); }); }}>
        <label><span className={labelText}>Name</span><input required value={name} onChange={(e) => setName(e.target.value)} className={fieldBlock} /></label>
        <label><span className={labelText}>Job title</span><input value={title} onChange={(e) => setTitle(e.target.value)} className={fieldBlock} /></label>
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" className={btn.secondary} onClick={onClose}>Cancel</button><button disabled={pending || !name.trim()} className={btn.primary}>{pending ? "Saving…" : "Save"}</button></div>
      </form>
    </Modal>
  );
}

type Dialog = { kind: "invite" } | { kind: "edit"; m: TeamMember } | { kind: "link"; m: TeamMember; link: string } | { kind: "off" | "on" | "cancel"; m: TeamMember } | { kind: "role"; m: TeamMember; role: string };

export default function TeamManager({ members, me, myRole, assignable, restricted }: { members: TeamMember[]; me: string; myRole: string; assignable: RoleKey[]; restricted: boolean }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"all" | TeamMember["status"]>("all");
  const [restrict, setRestrict] = useState(restricted);
  const [, start] = useTransition();
  const counts = { all: members.length, active: members.filter((m) => m.status === "active").length, invited: members.filter((m) => m.status === "invited").length, off: members.filter((m) => m.status === "off").length };
  const shown = useMemo(() => members.filter((m) => (view === "all" || m.status === view) && (!q.trim() || `${m.name} ${m.email} ${m.title ?? ""} ${roleLabel(m.role)}`.toLowerCase().includes(q.trim().toLowerCase()))), [members, view, q]);
  const canTouch = (m: TeamMember) => m.id !== me && (m.role !== "OWNER" || assignable.includes("OWNER"));

  const getLink = (m: TeamMember) => start(async () => {
    const r = await memberLink(m.id);
    if (!r.ok) return void toast(r.error, { tone: "error" });
    setDialog({ kind: "link", m, link: r.link }); router.refresh();
  });

  const items = (m: TeamMember): MenuItem[] => {
    const list: MenuItem[] = [{ label: "Edit name and title", icon: Pencil, onSelect: () => setDialog({ kind: "edit", m }) }];
    if (m.status === "invited") list.push({ label: "Get a new invite link", icon: Link2, onSelect: () => getLink(m) });
    if (m.status === "active" && canTouch(m)) list.push({ label: "Create password reset link", icon: KeyRound, onSelect: () => getLink(m) });
    if (canTouch(m)) {
      list.push("divider");
      if (m.status === "invited") list.push({ label: "Cancel invite", icon: X, danger: true, onSelect: () => setDialog({ kind: "cancel", m }) });
      else if (m.status === "active") list.push({ label: "Turn off account", icon: Power, danger: true, onSelect: () => setDialog({ kind: "off", m }) });
      else list.push({ label: "Turn account back on", icon: Power, onSelect: () => setDialog({ kind: "on", m }) });
    }
    return list;
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile onCanvas label="Active members" value={counts.active} hint="Can sign in now" />
        <StatTile onCanvas label="Invites pending" value={counts.invited} hint={counts.invited ? "Waiting to join" : "None waiting"} />
        <StatTile onCanvas label="Owners & admins" value={members.filter((m) => m.status === "active" && (m.role === "OWNER" || m.role === "ADMIN")).length} hint="Manage team and settings" />
        <StatTile onCanvas label="Turned off" value={counts.off} hint="History is kept" />
      </div>

      <Card className="px-0 pb-2">
        <div className="px-6">
          <SectionTitle icon={Users} title="People" subtitle={`${counts.active} active of ${counts.all}`} action={<button type="button" className={btn.primary} onClick={() => setDialog({ kind: "invite" })}><UserPlus size={16} aria-hidden />Invite people</button>} />
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div role="tablist" aria-label="Filter people" className="flex h-10 max-w-full items-center overflow-x-auto rounded-full bg-muted p-1 text-[13px]">
              {(["all", "active", "invited", "off"] as const).map((k) => (
                <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)} className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 transition ${view === k ? "bg-[#0c2426] font-medium text-white" : "text-slate-600 hover:text-ink"}`}>
                  {k === "all" ? "All" : STATUS[k].label}<span className={view === k ? "text-white/70" : "text-slate-500"}>{counts[k]}</span>
                </button>
              ))}
            </div>
            <label className="relative w-full sm:w-64">
              <span className="sr-only">Search people</span>
              <Search size={15} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people…" className="h-10 w-full rounded-full border border-transparent bg-muted pl-9 pr-3 text-sm transition hover:border-line focus:border-accent-500 focus:bg-surface" />
            </label>
          </div>
        </div>
        {shown.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">No one matches. <button type="button" className="font-medium text-ink underline-offset-4 hover:underline" onClick={() => { setQ(""); setView("all"); }}>Clear filters</button></p>
        ) : (
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[760px]`}>
              <thead className={table.head}><tr>{["Person", "Role", "Status", "Cases", "Last active", ""].map((h, i) => <th key={i} className={table.th}>{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
              <tbody className={table.body}>
                {shown.map((m) => (
                  <tr key={m.id} className={`${table.row} ${m.status === "off" ? "text-slate-500" : ""}`}>
                    <td className={table.td}>
                      <span className="flex items-center gap-3">
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-semibold ${m.status === "off" ? "bg-slate-200 text-slate-600" : "bg-[#0c2426] text-white"}`}>{initials(m.name)}</span>
                        <span className="min-w-0"><span className="block font-medium text-ink">{m.name}{m.id === me && <span className="font-normal text-slate-500"> (you)</span>}</span><span className="block text-xs text-slate-500">{m.email}{m.title ? ` · ${m.title}` : ""}</span></span>
                      </span>
                    </td>
                    <td className={table.td}>
                      {canTouch(m) && m.status !== "off" ? (
                        <select value={m.role} aria-label={`Role for ${m.name}`} onChange={(e) => setDialog({ kind: "role", m, role: e.target.value })} className="h-9 rounded-full border border-line bg-surface pl-3.5 text-xs transition hover:border-slate-300">
                          {assignable.map((r) => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}
                        </select>
                      ) : <span className="inline-flex h-9 items-center gap-1.5 pl-3.5 text-xs">{m.role === "OWNER" && <ShieldCheck size={13} aria-hidden className="text-[#0c2426]" />}{roleLabel(m.role)}</span>}
                    </td>
                    <td className={table.td}><Badge tone={STATUS[m.status].tone} dot>{STATUS[m.status].label}</Badge></td>
                    <td className={`${table.td} tabular-nums`}>{m.cases}</td>
                    <td className={`${table.td} text-slate-500`}>{m.status === "invited" ? `Invited ${ago(m.invitedAt).toLowerCase()}` : ago(m.lastActiveAt)}</td>
                    <td className={`${table.td} text-right`}><Menu label={`Actions for ${m.name}`} items={items(m)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] [&>*]:min-w-0">
        <Card>
          <SectionTitle icon={Lock} title="Case access" subtitle="Who can open which cases" />
          <div className="flex items-start justify-between gap-4 border-t border-line pt-5">
            <div className="text-sm"><p className="font-medium">Only show people the cases they work on</p>
              <p className="mt-1 text-slate-500">Owners and admins always see every case. Everyone else sees cases where they&apos;re the lead or on the case team. Set the team from a case&apos;s ⋯ menu.</p></div>
            <Switch checked={restrict} label="Only show people the cases they work on" onChange={(v) => {
              setRestrict(v);
              start(async () => { const r = await setRestrictCaseAccess(v); if (!r.ok) { setRestrict(!v); toast(r.error, { tone: "error" }); } else toast(v ? "Case access is now limited to assigned people" : "Everyone can see every case again"); });
            }} />
          </div>
          <p className="mt-5 flex items-start gap-2 border-t border-line pt-4 text-xs text-slate-500"><Mail size={14} aria-hidden className="mt-0.5 shrink-0" />Invites and resets are shared as links until email sending is connected in Integrations.</p>
        </Card>
        <Card className="px-0">
          <div className="px-6"><SectionTitle icon={ShieldCheck} title="What each role can do" subtitle={`You're ${/^[AEIOU]/.test(roleLabel(myRole)) ? "an" : "a"} ${roleLabel(myRole)}`} /></div>
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[620px]`}>
              <thead className={table.head}><tr><th className={table.th}>Area</th>{ROLE_KEYS.map((r) => <th key={r} className={`${table.th} px-3 text-center`}>{ROLE_INFO[r].label}</th>)}</tr></thead>
              <tbody className={table.body}>
                {PERMISSION_AREAS.map((p) => (
                  <tr key={p.area}><td className="px-6 py-3">{p.area}</td>{ROLE_KEYS.map((r) => (
                    <td key={r} className="px-3 py-3 text-center"><span className={`inline-block min-w-12 rounded-full px-2 py-0.5 text-xs ${p.levels[r] === "full" ? "bg-[#0c2426] text-white" : p.levels[r] === "none" ? "text-slate-500" : "bg-muted text-slate-700"}`}>{LEVEL[p.levels[r]]}</span></td>
                  ))}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-6 pt-3 text-xs text-slate-500">Full means create, change, delete and share. These rules are checked on the server for every page and action.</p>
        </Card>
      </div>

      {dialog?.kind === "invite" && <InviteDialog roles={assignable} onClose={() => setDialog(null)} />}
      {dialog?.kind === "edit" && <EditDialog m={dialog.m} onClose={() => setDialog(null)} />}
      {dialog?.kind === "link" && (
        <Modal onClose={() => setDialog(null)} labelledBy="link-title" className="w-full max-w-lg rounded-2xl bg-surface p-6">
          <h2 id="link-title" className="text-lg font-semibold">{dialog.m.status === "invited" ? "New invite link" : "Password reset link"}</h2>
          <p className="mt-1 text-sm text-slate-500">{dialog.m.status === "invited" ? "Any earlier invite link for this person stops working." : `${dialog.m.name} can set a new password with this link. Their other sessions end when they do.`}</p>
          <div className="mt-4"><LinkBox link={dialog.link} note={`Send it to ${dialog.m.email}.`} /></div>
          <div className="mt-4 flex justify-end"><button type="button" className={btn.primary} onClick={() => setDialog(null)}>Done</button></div>
        </Modal>
      )}
      {dialog?.kind === "role" && (
        <ConfirmDialog title={`Make ${dialog.m.name} ${/^[AEIOU]/.test(roleLabel(dialog.role)) ? "an" : "a"} ${roleLabel(dialog.role)}?`} confirmLabel="Change role"
          body={<>{ROLE_INFO[dialog.role as RoleKey]?.description} The change applies the next time they open a page.</>}
          onConfirm={async () => { const r = await changeRole(dialog.m.id, dialog.role); if (r.ok) { toast(`${dialog.m.name} is now ${roleLabel(dialog.role)}`); router.refresh(); } return r; }}
          onClose={() => setDialog(null)} />
      )}
      {(dialog?.kind === "off" || dialog?.kind === "on") && (
        <ConfirmDialog danger={dialog.kind === "off"} title={dialog.kind === "off" ? `Turn off ${dialog.m.name}'s account?` : `Turn ${dialog.m.name}'s account back on?`}
          confirmLabel={dialog.kind === "off" ? "Turn off" : "Turn on"}
          body={dialog.kind === "off" ? "They're signed out everywhere straight away and can't sign in. Their cases, notes and history stay as they are, and you can turn the account back on later." : "They can sign in again with their existing password and keep their role."}
          onConfirm={async () => { const r = await setMemberActive(dialog.m.id, dialog.kind === "on"); if (r.ok) { toast(dialog.kind === "off" ? "Account turned off" : "Account turned on"); router.refresh(); } return r; }}
          onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "cancel" && (
        <ConfirmDialog danger title={`Cancel the invite for ${dialog.m.email}?`} confirmLabel="Cancel invite" body="Their invite link stops working. You can invite them again later."
          onConfirm={async () => { const r = await cancelInvite(dialog.m.id); if (r.ok) { toast("Invite cancelled"); router.refresh(); } return r; }}
          onClose={() => setDialog(null)} />
      )}
    </div>
  );
}
