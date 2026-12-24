"use client";
import { useEffect, useRef, useState } from "react";
import { Send, FileUp, Paperclip, Check, Loader2, FileText, X, MessageSquare } from "lucide-react";
import type { MessageView } from "@/app/actions/messages";
import { btn, field, toast } from "@/components/ui";

type Props = {
  me: "firm" | "client";
  load: () => Promise<MessageView[]>;
  send: (text: string) => Promise<{ ok: boolean; error?: string }>;
  request?: (text: string) => Promise<{ ok: boolean; error?: string }>;
  cancelRequest?: (id: string) => Promise<{ ok: boolean; error?: string }>;
  upload?: (fd: FormData) => Promise<{ ok: boolean; error?: string }>;
  docHref: (id: string) => string;
  otherName: string;
};

const time = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Conversation between the firm and the client, with document requests the client can answer by uploading. */
export default function MessageThread({ me, load, send, request, cancelRequest, upload, docHref, otherName, requestsOnly = false }: Props & { requestsOnly?: boolean }) {
  const [items, setItems] = useState<MessageView[]>();
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"message" | "request">("message");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const list = useRef<HTMLOListElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [answering, setAnswering] = useState<string>();
  const refresh = () => load().then(setItems, () => { setError("Messages couldn't load. Check your connection and try again."); setItems([]); });
  useEffect(() => { load().then(setItems, () => { setError("Messages couldn't load. Check your connection and try again."); setItems([]); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [items]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy("send"); setError(undefined);
    const r = mode === "request" && request ? await request(text) : await send(text);
    setBusy(null);
    if (!r.ok) return setError(r.error);
    setText(""); setMode("message");
    toast(mode === "request" ? "Document requested" : "Message sent");
    await refresh();
  };
  const onFile = async (f?: File) => {
    if (!f || !upload) return;
    const fd = new FormData(); fd.set("file", f); if (answering) fd.set("requestId", answering);
    setBusy("upload"); setError(undefined);
    const r = await upload(fd);
    setBusy(null); setAnswering(undefined); if (file.current) file.current.value = "";
    if (!r.ok) return setError(r.error);
    toast(`${f.name} sent`); await refresh();
  };
  const open = (items ?? []).filter((m) => m.kind === "request" && !m.done);

  return (
    <div className="flex flex-col">
      {open.length > 0 && (
        <div className="mb-4 rounded-2xl border border-[#40ce82]/60 bg-[#40ce82]/10 p-4 text-ink">
          <p className="text-sm font-semibold">{me === "client" ? `${otherName} asked for ${open.length} document${open.length === 1 ? "" : "s"}` : `Waiting on ${open.length} document${open.length === 1 ? "" : "s"} from ${otherName}`}</p>
          <ul className="mt-2 space-y-2">
            {open.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#0c2426]/10 py-2 text-sm first:border-t-0">
                <span className="flex items-center gap-2"><FileText size={15} aria-hidden className="text-[#0c2426]/60" />{r.text}</span>
                {me === "client" && upload && <button type="button" disabled={!!busy} onClick={() => { setAnswering(r.id); file.current?.click(); }} className={`${btn.smallPrimary}`}>{busy === "upload" && answering === r.id ? <Loader2 size={13} aria-hidden className="animate-spin" /> : <FileUp size={13} aria-hidden />}Upload</button>}
                {me === "firm" && cancelRequest && <button type="button" onClick={async () => { await cancelRequest(r.id); toast("Request withdrawn"); await refresh(); }} className="rounded-full px-2 py-1 text-xs text-slate-600 hover:bg-white hover:text-ink">Withdraw</button>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {!requestsOnly && <>
      <ol ref={list} aria-label="Messages" aria-live="polite" className="max-h-[420px] min-h-[160px] space-y-3 overflow-y-auto rounded-2xl bg-muted p-4">
        {items === undefined ? [0, 1, 2].map((i) => <li key={i} className={`h-12 w-2/3 animate-pulse rounded-2xl bg-white ${i % 2 ? "ml-auto" : ""}`} />)
          : items.length === 0 ? <li className="flex flex-col items-center py-8 text-center text-sm text-slate-500"><MessageSquare size={22} aria-hidden className="mb-2" />No messages yet. {me === "client" ? "Ask a question any time." : "Say hello, or request a document."}</li>
          : items.map((m) => {
            const mine = m.author === me;
            if (m.kind === "request") return <li key={m.id} className="mx-auto max-w-[85%] rounded-full bg-white px-4 py-1.5 text-center text-xs text-slate-600 ring-1 ring-line">{m.done ? <Check size={12} aria-hidden className="mr-1 inline text-emerald-600" /> : <FileText size={12} aria-hidden className="mr-1 inline" />}{me === "firm" ? "You requested" : `${otherName} requested`}: {m.text}{m.done ? " · received" : ""}</li>;
            return (
              <li key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${mine ? "rounded-br-md bg-[#0c2426] text-white" : "rounded-bl-md bg-white text-ink"}`}>
                  {m.kind === "upload" && m.documentId
                    ? <a href={docHref(m.documentId)} target="_blank" rel="noopener" className="flex items-center gap-2 underline-offset-2 hover:underline"><Paperclip size={14} aria-hidden />{m.text}</a>
                    : <p className="whitespace-pre-wrap">{m.text}</p>}
                </div>
                <span className="mt-1 px-1 text-[11px] text-slate-500">{mine ? "You" : otherName} · {time(m.at)}{mine && m.read ? " · Seen" : ""}</span>
              </li>
            );
          })}
      </ol>
      {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <form onSubmit={submit} className="mt-3">
        {mode === "request" && <p className="mb-2 flex items-center justify-between rounded-xl bg-[#40ce82]/15 px-3 py-2 text-xs text-[#0c2426]"><span><b>Requesting a document.</b> The client sees it as a to-do with an upload button.</span><button type="button" onClick={() => setMode("message")} aria-label="Cancel request" className="grid h-6 w-6 place-items-center rounded-full hover:bg-white"><X size={13} aria-hidden /></button></p>}
        <div className="flex items-end gap-2">
          <label htmlFor={`msg-${me}`} className="sr-only">{mode === "request" ? "Which document do you need?" : "Message"}</label>
          <textarea id={`msg-${me}`} value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={2000}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
            placeholder={mode === "request" ? "e.g. Signed lease agreement" : `Message ${otherName}…`} className={`${field} h-auto min-h-11 flex-1 resize-none rounded-2xl py-3`} />
          {me === "firm" && request && mode === "message" && <button type="button" onClick={() => setMode("request")} className={`${btn.icon} h-11 w-11`} aria-label="Request a document" title="Request a document"><FileUp size={17} aria-hidden /></button>}
          {me === "client" && upload && <button type="button" onClick={() => { setAnswering(undefined); file.current?.click(); }} disabled={!!busy} className={`${btn.icon} h-11 w-11`} aria-label="Attach a file" title="Attach a file">{busy === "upload" && !answering ? <Loader2 size={17} aria-hidden className="animate-spin" /> : <Paperclip size={17} aria-hidden />}</button>}
          <button disabled={!text.trim() || !!busy} className={`${btn.primary} h-11 !px-4`} aria-label={mode === "request" ? "Send request" : "Send message"}>{busy === "send" ? <Loader2 size={16} aria-hidden className="animate-spin" /> : <Send size={16} aria-hidden />}<span className="hidden sm:inline">{mode === "request" ? "Request" : "Send"}</span></button>
        </div>
        {upload && <input ref={file} type="file" hidden accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.txt,.heic" onChange={(e) => onFile(e.target.files?.[0])} />}
      </form>
      </>}
    </div>
  );
}
