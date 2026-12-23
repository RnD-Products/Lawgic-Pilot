"use client";
import { useState } from "react";
import { Pencil, PauseCircle, Archive, RotateCcw, MoreHorizontal, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { setCaseTeam } from "@/app/actions/team";
import { can, roleLabel } from "@/lib/permissions";
import { updateCase, setCaseStatus } from "@/app/actions/cases";
import type { CaseView, TeamMember } from "@/lib/types";
import { Menu, Modal, ConfirmDialog, toast, btn, fieldBlock, labelText } from "@/components/ui";

const OUTCOMES = [["WON", "Won"], ["SETTLED", "Settled"], ["LOST", "Lost"], ["DISMISSED", "Dismissed"], ["OTHER", "Other / withdrawn"]] as const;

/** Case-level actions: edit details, put on hold, archive with an outcome, or reopen. Nothing is deleted. */
function TeamDialog({ c, team, onClose }: { c: CaseView; team: TeamMember[]; onClose: () => void }) {
  const router = useRouter();
  const [lead, setLead] = useState(c.leadId ?? "");
  const [members, setMembers] = useState<string[]>(c.memberIds);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <Modal onClose={() => !busy && onClose()} labelledBy="case-team" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-surface p-6">
      <h2 id="case-team" className="text-lg font-semibold">Case team</h2>
      <p className="mt-1 text-sm text-slate-500">When the firm limits case access, only these people (plus owners and admins) can open this case.</p>
      <label className={`mt-4 block ${labelText}`}>Lead lawyer
        <select value={lead} onChange={(e) => setLead(e.target.value)} className={fieldBlock}>
          <option value="">No lead</option>
          {team.map((m) => <option key={m.id} value={m.id}>{m.name}{m.role ? ` · ${roleLabel(m.role)}` : ""}</option>)}
        </select>
      </label>
      <fieldset className="mt-4">
        <legend className={labelText}>Also working on this case</legend>
        <div className="mt-2 grid gap-1">
          {team.filter((m) => m.id !== lead).map((m) => (
            <label key={m.id} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm transition hover:bg-canvas">
              <input type="checkbox" checked={members.includes(m.id)} onChange={(e) => setMembers(e.target.checked ? [...members, m.id] : members.filter((x) => x !== m.id))} className="h-4 w-4 accent-[#0c2426]" />
              <span className="flex-1">{m.name}<span className="block text-xs text-slate-500">{[m.role && roleLabel(m.role), m.title].filter(Boolean).join(" · ")}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={btn.secondary}>Cancel</button>
        <button type="button" disabled={busy} className={btn.primary} onClick={async () => {
          setBusy(true); setError(undefined);
          const r = await setCaseTeam(c.id, lead || null, members.filter((m) => m !== lead));
          setBusy(false);
          if (!r.ok) return setError(r.error);
          toast("Case team saved"); router.refresh(); onClose();
        }}>{busy ? "Saving…" : "Save team"}</button>
      </div>
    </Modal>
  );
}

export default function CaseActions({ c, team, role }: { c: CaseView; team: TeamMember[]; role: string }) {
  const [ask, setAsk] = useState<"edit" | "hold" | "archive" | "reopen" | "team" | null>(null);
  const [outcome, setOutcome] = useState<(typeof OUTCOMES)[number][0]>("SETTLED");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const save = async (fd: FormData) => {
    setSaving(true); setError(undefined);
    const r = await updateCase(c.id, fd);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    toast(r.message ?? "Saved"); setAsk(null);
  };
  const status = async (s: "ACTIVE" | "ON_HOLD" | "CLOSED") => {
    const r = await setCaseStatus(c.id, s, s === "CLOSED" ? outcome : undefined);
    if (r.ok) toast(r.message ?? "Saved");
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  };
  return (
    <>
      {can(role, "cases.edit") && <Menu label="Case actions" items={[
        { label: "Edit case details", icon: Pencil, onSelect: () => setAsk("edit") },
        { label: "Case team", icon: Users, onSelect: () => setAsk("team") },
        ...(can(role, "cases.archive") && c.status === "Active" ? [{ label: "Put on hold", icon: PauseCircle, onSelect: () => setAsk("hold") }] : []),
        ...(can(role, "cases.archive") && c.status !== "Active" ? [{ label: "Reopen case", icon: RotateCcw, onSelect: () => setAsk("reopen") }] : []),
        ...(can(role, "cases.archive") && c.status !== "Closed" ? ["divider" as const, { label: "Archive case", icon: Archive, danger: true, onSelect: () => setAsk("archive") }] : []),
      ]} trigger={<span className={`${btn.secondary} w-11 !px-0`}><MoreHorizontal size={18} aria-hidden /></span>} />}
      {ask === "team" && <TeamDialog c={c} team={team} onClose={() => setAsk(null)} />}
      {ask === "edit" && (
        <Modal onClose={() => !saving && setAsk(null)} labelledBy="edit-case" className="w-full max-w-xl rounded-2xl bg-surface p-6">
          <h2 id="edit-case" className="text-lg font-semibold">Edit case details</h2>
          <form action={save} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={`sm:col-span-2 ${labelText}`}>Case title<input name="title" defaultValue={c.title} required maxLength={200} className={fieldBlock} /></label>
            <label className={labelText}>Case number<input name="number" defaultValue={c.number} maxLength={60} className={fieldBlock} /></label>
            <label className={labelText}>Judge<input name="judge" defaultValue={c.judge} maxLength={100} className={fieldBlock} /></label>
            <label className={`sm:col-span-2 ${labelText}`}>Court<input name="court" defaultValue={c.court} maxLength={200} className={fieldBlock} /></label>
            <label className={labelText}>Client name<input name="clientName" defaultValue={c.client} required maxLength={150} className={fieldBlock} /></label>
            <label className={labelText}>Client email<input name="clientEmail" type="email" defaultValue={c.clientEmail} className={fieldBlock} /></label>
            {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2">{error}</p>}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" onClick={() => setAsk(null)} className={btn.secondary}>Cancel</button>
              <button disabled={saving} className={btn.primary}>{saving ? "Saving…" : "Save changes"}</button>
            </div>
          </form>
        </Modal>
      )}
      {ask === "hold" && <ConfirmDialog title="Put this case on hold?" confirmLabel="Put on hold" onClose={() => setAsk(null)}
        body="It stays in your cases with an On hold badge and drops out of today's priorities. Reopen it any time." onConfirm={() => status("ON_HOLD")} />}
      {ask === "reopen" && <ConfirmDialog title="Reopen this case?" confirmLabel="Reopen" onClose={() => setAsk(null)}
        body="It moves back to your active cases." onConfirm={() => status("ACTIVE")} />}
      {ask === "archive" && (
        <ConfirmDialog title="Archive this case?" confirmLabel="Archive case" onClose={() => setAsk(null)}
          body="Archived cases are read-only in lists and hidden from the dashboard. Documents, recordings and invoices are kept, and you can reopen it later."
          onConfirm={() => status("CLOSED")}>
          <label className={`mt-4 block ${labelText}`}>Outcome
            <select value={outcome} onChange={(e) => setOutcome(e.target.value as typeof outcome)} className={fieldBlock}>
              {OUTCOMES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </ConfirmDialog>
      )}
    </>
  );
}
