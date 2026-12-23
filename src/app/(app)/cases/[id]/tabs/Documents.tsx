"use client";
import DocumentActions from "@/app/(app)/documents/DocumentActions";
import { useMemo, useRef, useState, useTransition } from "react";
import type { CaseView } from "@/lib/types";
import { fmtDate } from "@/lib/format";
import { ACCEPTED_UPLOADS } from "@/lib/uploads";
import { setDocumentShared, uploadDocuments } from "@/app/actions/cases";
import { FileText, FileImage, FileSpreadsheet, Upload, Search, FolderOpen, SearchX } from "lucide-react";
import { Card, Badge, Tag, AiNote, SectionTitle, EmptyState, Switch, StatusMessage, btn, field, table, toast, type Msg } from "@/components/ui";

const fileIcon = (type: string) => /image|png|jpe?g/i.test(type) ? FileImage : /sheet|xls|csv/i.test(type) ? FileSpreadsheet : FileText;
const ext = (name: string) => name.includes(".") ? name.split(".").pop()!.slice(0, 4) : "file";

export default function Documents({ c }: { c: CaseView }) {
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<Msg>();
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const docs = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? c.docs.filter((d) => d.name.toLowerCase().includes(s) || d.tags.some((t) => t.includes(s)) || d.type.toLowerCase().includes(s)) : c.docs;
  }, [q, c.docs]);
  const upload = (fd: FormData) => start(async () => {
    const r = await uploadDocuments(c.id, fd);
    setMsg(r.ok ? { ok: true, text: r.message ?? "Uploaded" } : { ok: false, text: r.error });
    form.current?.reset();
  });

  return (
    <Card className="p-0">
      <div className="p-5 pb-4">
      <SectionTitle className="mb-0" icon={FolderOpen} title="Documents" subtitle={`${c.docs.length} file${c.docs.length === 1 ? "" : "s"} · ${c.docs.filter((d) => d.sharedWithClient).length} visible to client`} action={
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={15} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, type or tag…" aria-label="Search documents" className={`${field} w-60 rounded-full pl-9`} />
        </div>
        <form ref={form} action={upload}>
          {/* The visible label is the button; the real file input stays keyboard-focusable (sr-only, not display:none). */}
          <label className={`cursor-pointer ${btn.primary} focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-500 ${pending ? "opacity-50" : ""}`}><Upload size={15} aria-hidden />{pending ? "Uploading…" : "Upload"}
            <input name="files" type="file" multiple accept={ACCEPTED_UPLOADS} className="sr-only" disabled={pending} onChange={() => form.current?.requestSubmit()} />
          </label>
        </form>
      </div>} />
      <StatusMessage msg={msg} className="mt-2 text-sm" />
      </div>
      {docs.length > 0 && (
        <div className={table.wrap}>
          <table className={`${table.table} min-w-[720px]`}>
            <thead className={table.head}><tr>{["Document", "Format", "Tags", "Added", "Client can see", ""].map((h, i) => <th key={i} className={table.th}>{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
            <tbody className={table.body}>
              {docs.map((d) => {
                const Icon = fileIcon(d.type);
                return (
                  <tr key={d.id} className={table.row}>
                    <td className={table.td}>
                      <span className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-slate-500"><Icon size={17} aria-hidden /></span>
                        <span className="min-w-0">
                          <a href={`/api/documents/${d.id}`} target="_blank" rel="noopener" className="font-medium hover:text-brand-600">{d.name}<span className="sr-only"> (opens in a new tab)</span></a>
                          <span className="block text-xs text-slate-500">{d.type} · {d.size}</span>
                        </span>
                      </span>
                    </td>
                    <td className={table.td}><Tag>{ext(d.name)}</Tag></td>
                    <td className={table.td}><span className="flex flex-wrap gap-1">{d.tags.length ? d.tags.map((t) => <Badge key={t}>{t}</Badge>) : <span className="text-slate-400">—</span>}</span></td>
                    <td className={`${table.td} whitespace-nowrap text-slate-600`}>{fmtDate(d.uploaded)}</td>
                    <td className={table.td}>
                      <span className="flex items-center gap-2">
                        <Switch checked={d.sharedWithClient} label={`Client can see ${d.name}`} onChange={(v) => start(async () => { const r = await setDocumentShared(d.id, v); toast(r.ok ? (v ? "Shared with the client" : "No longer shared") : r.error, { tone: r.ok ? "ok" : "error" }); })} />
                        <span className="text-xs text-slate-500">{d.sharedWithClient ? "Shared" : "Private"}</span>
                      </span>
                    </td>
                    <td className={`${table.td} text-right`}><DocumentActions id={d.id} name={d.name} shared={d.sharedWithClient} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {docs.length === 0 && (c.docs.length
        ? <EmptyState icon={SearchX} title="No documents match" hint={`Nothing matches “${q}”.`} />
        : <EmptyState icon={FolderOpen} title="No documents yet" hint="Upload pleadings, evidence or letters: PDF, Word, images or text, up to 50 MB each." />)}
      <div className="px-5 pb-5"><AiNote>Files are stored privately and every download is recorded in the audit log. Text files are searchable now; OCR and auto-tagging of PDFs arrive with document AI.</AiNote></div>
    </Card>
  );
}
