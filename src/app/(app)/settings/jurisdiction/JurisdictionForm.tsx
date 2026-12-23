"use client";
import { useState } from "react";
import { COUNTRIES, LANGUAGES, type CountryCode } from "@/lib/demo/settings";
import { useLocalePrefs, saveLocalePrefs, formatters, type LocalePrefs } from "@/lib/locale";
import { Card, Badge, DemoBadge, fieldBlock as field } from "@/components/ui";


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
        <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">Jurisdiction</h2><DemoBadge label="Saved in this browser" /></div>
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <label>Country<select value={p.country} onChange={(e) => { const k = e.target.value as CountryCode; set({ country: k, region: COUNTRIES[k].regions[0] }); setSaved(false); }} className={field}>
            {Object.entries(COUNTRIES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></label>
          <label>{p.country === "US" || p.country === "AU" ? "State" : p.country === "CA" ? "Province" : "Jurisdiction"}<select value={p.region} onChange={(e) => { set({ region: e.target.value }); setSaved(false); }} className={field}>
            {c.regions.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label>Date format<select value={p.dateStyle} onChange={(e) => { set({ dateStyle: e.target.value as LocalePrefs["dateStyle"] }); setSaved(false); }} className={field}>
            <option value="medium">Written ({formatters({ ...p, dateStyle: "medium" }).date("2027-01-08")})</option>
            <option value="numeric">Numeric ({formatters({ ...p, dateStyle: "numeric" }).date("2027-01-08")})</option></select></label>
          <label>Currency<input value={c.currency} readOnly className={`${field} bg-muted`} /><span className="mt-1 block text-xs text-slate-500">Set by country.</span></label>
        </div>
        <h3 className="mt-6 font-semibold">Court terminology</h3>
        <p className="mt-1 text-xs text-slate-500">Preset for {c.name}. Used in templates and AI drafts as those screens connect.</p>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Parties</dt><dd>{c.terms.party}</dd></div>
          <div><dt className="text-slate-500">Lawyer</dt><dd>{c.terms.lawyer}</dd></div>
          <div><dt className="text-slate-500">Request to the court</dt><dd>{c.terms.motion}</dd></div>
          <div><dt className="text-slate-500">Trial courts</dt><dd>{c.terms.court}</dd></div>
        </dl>
      </Card>
      <div className="space-y-6">
        <Card>
          <h2 className="font-semibold">Language</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {LANGUAGES.map((l) => (
              <li key={l.code}><label className={`flex items-center gap-2 ${l.ready ? "" : "text-slate-500"}`}>
                <input type="radio" name="lang" checked={p.language === l.code} disabled={!l.ready} onChange={() => set({ language: l.code })} />
                {l.name}{!l.ready && <Badge>Coming soon</Badge>}</label></li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">Preview</h2>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <dt className="text-slate-500">Hearing date</dt><dd>{f.date("2027-01-08")}</dd>
            <dt className="text-slate-500">Retainer</dt><dd>{f.money(5000)}</dd>
            <dt className="text-slate-500">Filing fee</dt><dd>{f.money(435)}</dd>
          </dl>
          <p className="mt-3 text-xs text-slate-500">Applies to Dockets &amp; e-filing now. The rest of the app follows once this setting is saved to your firm account.</p>
          <div className="mt-4 flex items-center gap-3">
            <button onClick={() => { saveLocalePrefs(p); setDraft(null); setSaved(true); }} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink">Save</button>
            {saved && <span className="text-sm text-emerald-700" role="status">Saved</span>}
          </div>
        </Card>
      </div>
    </div>
  );
}
