"use client";
import { useState } from "react";
import { COUNTRIES, LANGUAGES, type CountryCode } from "@/lib/demo/settings";
import { useLocalePrefs, saveLocalePrefs, formatters, type LocalePrefs } from "@/lib/locale";
import { Card, Badge, DemoBadge, SectionTitle, fieldBlock as field, btn } from "@/components/ui";
import { Globe, Languages, Eye, Scale } from "lucide-react";


export default function JurisdictionForm() {
  const stored = useLocalePrefs();
  const [draft, setDraft] = useState<LocalePrefs | null>(null);
  const p = draft ?? stored;
  const set = (patch: Partial<LocalePrefs>) => setDraft({ ...p, ...patch });
  const c = COUNTRIES[p.country];
  const f = formatters(p);
  const [saved, setSaved] = useState(false);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <SectionTitle icon={Globe} title="Jurisdiction" subtitle="Where your firm practices" action={<DemoBadge label="Saved in this browser" />} />
        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <label>Country<select value={p.country} onChange={(e) => { const k = e.target.value as CountryCode; set({ country: k, region: COUNTRIES[k].regions[0] }); setSaved(false); }} className={field}>
            {Object.entries(COUNTRIES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></label>
          <label>{p.country === "US" || p.country === "AU" ? "State" : p.country === "CA" ? "Province" : "Jurisdiction"}<select value={p.region} onChange={(e) => { set({ region: e.target.value }); setSaved(false); }} className={field}>
            {c.regions.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label>Date format<select value={p.dateStyle} onChange={(e) => { set({ dateStyle: e.target.value as LocalePrefs["dateStyle"] }); setSaved(false); }} className={field}>
            <option value="medium">Written ({formatters({ ...p, dateStyle: "medium" }).date("2027-01-08")})</option>
            <option value="numeric">Numeric ({formatters({ ...p, dateStyle: "numeric" }).date("2027-01-08")})</option></select></label>
          <label>Currency<input value={c.currency} readOnly className={`${field} bg-muted`} /><span className="mt-1 block text-xs text-slate-500">Set by country.</span></label>
        </div>
        <div className="mt-6 border-t border-line pt-6"><SectionTitle icon={Scale} title="Court terminology" subtitle={`Preset for ${c.name}. Used in templates and AI drafts.`} className="mb-3" /></div>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Parties</dt><dd>{c.terms.party}</dd></div>
          <div><dt className="text-slate-500">Lawyer</dt><dd>{c.terms.lawyer}</dd></div>
          <div><dt className="text-slate-500">Request to the court</dt><dd>{c.terms.motion}</dd></div>
          <div><dt className="text-slate-500">Trial courts</dt><dd>{c.terms.court}</dd></div>
        </dl>
      </Card>
      <div className="space-y-6">
        <Card>
          <SectionTitle icon={Languages} title="Language" subtitle="For your team's screens" />
          <ul className="space-y-2 text-sm">
            {LANGUAGES.map((l) => (
              <li key={l.code}><label className={`flex items-center gap-2 ${l.ready ? "" : "text-slate-500"}`}>
                <input type="radio" name="lang" checked={p.language === l.code} disabled={!l.ready} onChange={() => set({ language: l.code })} />
                {l.name}{!l.ready && <Badge>Coming soon</Badge>}</label></li>
            ))}
          </ul>
        </Card>
        <Card>
          <SectionTitle icon={Eye} title="Preview" subtitle="How dates and money will look" />
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-slate-500">Hearing date</dt><dd>{f.date("2027-01-08")}</dd>
            <dt className="text-slate-500">Retainer</dt><dd>{f.money(5000)}</dd>
            <dt className="text-slate-500">Filing fee</dt><dd>{f.money(435)}</dd>
          </dl>
          <p className="mt-3 text-xs text-slate-500">Applies to Dockets &amp; e-filing now. The rest of the app follows once this setting is saved to your firm account.</p>
        </Card>
      </div>
      <div className="flex items-center justify-end gap-3 lg:col-span-2">
        {saved && <span className="text-sm text-emerald-700" role="status">Saved</span>}
        <button onClick={() => { saveLocalePrefs(p); setDraft(null); setSaved(true); }} className={btn.primary}>Save settings</button>
      </div>
    </div>
  );
}
