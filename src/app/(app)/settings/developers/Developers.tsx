"use client";
import { useState } from "react";
import { DEMO_API_KEYS, DEMO_WEBHOOKS, WEBHOOK_EVENTS, INTEGRATIONS } from "@/lib/demo/settings";
import { Card, Badge, DemoBadge, ChipToggle, ConfirmButton, SectionTitle, field, btn } from "@/components/ui";
import { KeyRound, Webhook, Blocks } from "lucide-react";

const SCOPES = ["cases:read", "cases:write", "documents:read", "documents:write", "invoices:read", "hearings:read"];
const toggleIn = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export default function Developers() {
  const [keys, setKeys] = useState(DEMO_API_KEYS);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<string[]>(["cases:read"]);
  const [shown, setShown] = useState<string>();
  const [hooks, setHooks] = useState(DEMO_WEBHOOKS);
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>(["case.created"]);
  const [connected, setConnected] = useState<string[]>([]);
  const urlOk = /^https:\/\/[^\s/]+\.[^\s]+$/.test(url.trim());

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="min-w-0">
        <SectionTitle icon={KeyRound} title="API keys" subtitle="For scripts that read or write your data" action={<DemoBadge label="Demo keys" />} />
        <ul className="divide-y divide-line border-t border-line">
          {keys.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
              <span className="min-w-0 flex-1"><span className="font-medium">{k.name}</span><span className="block font-mono text-xs text-slate-500">{k.prefix}••••••••</span><span className="block text-xs text-slate-500">Created {k.created} · last used {k.lastUsed} · {k.scopes.join(", ")}</span></span>
              <ConfirmButton confirmLabel="Revoke key" onConfirm={() => setKeys(keys.filter((x) => x.id !== k.id))}>Revoke</ConfirmButton>
            </li>
          ))}
        </ul>
        {shown && <p className="mt-2 border-l-2 border-[#40ce82] pl-3 text-xs text-slate-700">New key (demo, shown once): <span className="break-all font-mono">{shown}</span></p>}
        <form className="mt-4 space-y-2 text-sm" onSubmit={(e) => {
          e.preventDefault(); if (!name.trim()) return;
          const suffix = crypto.randomUUID().replace(/-/g, "");
          setKeys([...keys, { id: suffix, name: name.trim(), prefix: `cd_demo_${suffix.slice(0, 4)}`, created: new Date().toISOString().slice(0, 10), lastUsed: "never", scopes }]);
          setShown(`cd_demo_${suffix}`); setName("");
        }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Key name, e.g. Reporting script" aria-label="Key name" className={`w-full ${field}`} />
          <div className="flex flex-wrap gap-1" role="group" aria-label="Key permissions">{SCOPES.map((s) => <ChipToggle key={s} on={scopes.includes(s)} onToggle={() => setScopes(toggleIn(scopes, s))} className="rounded-md px-2 py-0.5 font-mono text-xs">{s}</ChipToggle>)}</div>
          <button disabled={!name.trim() || !scopes.length} className={btn.primary}>Create key</button>
        </form>
      </Card>
      <Card className="min-w-0">
        <SectionTitle icon={Webhook} title="Webhooks" subtitle="Tell your other systems when things change" action={<DemoBadge label="Nothing is sent" />} />
        <ul className="divide-y divide-line border-t border-line">
          {hooks.map((h) => (
            <li key={h.id} className="py-2 text-sm">
              <div className="flex flex-wrap items-center gap-2"><span className="min-w-0 flex-1 break-all font-mono text-xs">{h.url}</span><Badge tone={h.status === "Active" ? "green" : "red"}>{h.status}</Badge>
                <ConfirmButton confirmLabel="Remove webhook" onConfirm={() => setHooks(hooks.filter((x) => x.id !== h.id))}>Remove</ConfirmButton></div>
              <p className="text-xs text-slate-500">{h.events.join(", ")} · last delivery {h.lastDelivery}</p>
            </li>
          ))}
        </ul>
        <form className="mt-4 space-y-2 text-sm" onSubmit={(e) => {
          e.preventDefault(); if (!urlOk || !events.length) return;
          setHooks([...hooks, { id: crypto.randomUUID(), url: url.trim(), events, status: "Active", lastDelivery: "not yet" }]); setUrl("");
        }}>
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://your-server.example/webhook" aria-label="Webhook URL" className={`w-full ${field}`} />
          <div className="flex flex-wrap gap-1" role="group" aria-label="Events to send">{WEBHOOK_EVENTS.map((ev) => <ChipToggle key={ev} on={events.includes(ev)} onToggle={() => setEvents(toggleIn(events, ev))} className="rounded-md px-2 py-0.5 font-mono text-xs">{ev}</ChipToggle>)}</div>
          <button disabled={!urlOk || !events.length} className={btn.primary}>Add webhook</button>
          {url && !urlOk && <p className="text-xs text-rose-600" role="alert">Use an https:// address, e.g. https://example.com/webhook.</p>}
        </form>
      </Card>
      <Card className="lg:col-span-2">
        <SectionTitle icon={Blocks} title="Integrations" subtitle="Apps you can connect" action={<DemoBadge />} />
        <ul className="grid gap-x-8 border-t border-line sm:grid-cols-2 [&>li]:border-b [&>li]:border-line">
          {INTEGRATIONS.map((i) => {
            const on = connected.includes(i.name);
            return (
              <li key={i.name} className="flex items-center gap-4 py-3.5 text-sm">
                <div className="min-w-0 flex-1"><span className="font-medium">{i.name}</span> <span className="text-xs text-slate-500">· {i.cat}</span>
                <p className="mt-0.5 text-xs text-slate-500">{i.desc}</p></div>
                <div className="shrink-0">
                  {i.status === "Coming soon" ? <Badge>Coming soon</Badge> : on
                    ? <span className="flex items-center gap-2"><Badge tone="green">Connected (demo)</Badge><button onClick={() => setConnected(connected.filter((x) => x !== i.name))} className="text-xs text-slate-500 hover:underline">Disconnect</button></span>
                    : <button onClick={() => setConnected([...connected, i.name])} className={btn.smallSecondary}>Connect</button>}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
