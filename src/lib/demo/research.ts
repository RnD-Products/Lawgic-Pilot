// Demo data (front end only). Research: FICTIONAL sample cases with "(demo)" citations, never real authorities.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".
import { overlap } from "./text";

/* ---------- Research (fictional sample cases) ---------- */

export type ResearchCase = {
  id: string; name: string; citation: string; court: string; level: "Supreme" | "Appellate" | "Trial" | "Federal";
  jurisdiction: string; year: number; area: string; holding: string; verified: boolean;
};

export const SAMPLE_CASES: ResearchCase[] = [
  { id: "r1", name: "Alvarez v. Northgate Freight Co.", citation: "214 Demo App. 4th 118", court: "Court of Appeal", level: "Appellate", jurisdiction: "California", year: 2021, area: "Personal injury", holding: "A commercial carrier's failure to follow its own fatigue-rest policy was admissible evidence of breach of the duty of care.", verified: true },
  { id: "r2", name: "Benson v. Harbor Transit Authority", citation: "88 Demo Rptr. 3d 902", court: "Superior Court", level: "Trial", jurisdiction: "California", year: 2019, area: "Personal injury", holding: "Future medical expenses supported by a treating physician's testimony were recoverable despite gaps in treatment.", verified: true },
  { id: "r3", name: "Okafor v. Lindqvist", citation: "57 Demo 5th 340", court: "Supreme Court", level: "Supreme", jurisdiction: "California", year: 2023, area: "Personal injury", holding: "Comparative fault must be apportioned by the jury; a court may not reduce damages on its own assessment.", verified: true },
  { id: "r4", name: "Delgado v. Westline Logistics", citation: "301 Demo Fed. 2d 77", court: "U.S. District Court", level: "Federal", jurisdiction: "Federal (9th Cir.)", year: 2020, area: "Personal injury", holding: "Spoliation of driver logbooks warranted an adverse-inference instruction.", verified: false },
  { id: "r5", name: "In re Marriage of Ashworth", citation: "112 Demo App. 5th 655", court: "Court of Appeal", level: "Appellate", jurisdiction: "California", year: 2022, area: "Family law", holding: "Separate property used to pay down a community mortgage gives rise to a reimbursement right, not a change in character.", verified: true },
  { id: "r6", name: "In re Marriage of Patel", citation: "96 Demo App. 5th 210", court: "Court of Appeal", level: "Appellate", jurisdiction: "California", year: 2020, area: "Family law", holding: "A move-away request must be decided on the child's best interests, with stability weighed but not presumed.", verified: true },
  { id: "r7", name: "Reyes v. Sunfield Packaging, Inc.", citation: "73 Demo App. 5th 491", court: "Court of Appeal", level: "Appellate", jurisdiction: "California", year: 2021, area: "Employment", holding: "Termination within weeks of a written safety complaint supported an inference of retaliation.", verified: true },
  { id: "r8", name: "Kim v. Arcadia Health Partners", citation: "45 Demo Fed. 4th 1203", court: "U.S. Court of Appeals", level: "Federal", jurisdiction: "Federal (9th Cir.)", year: 2024, area: "Employment", holding: "Rounding timekeeping practices that systematically undercount hours violate wage-and-hour law.", verified: true },
  { id: "r9", name: "People v. Hollis", citation: "29 Demo 5th 77", court: "Supreme Court", level: "Supreme", jurisdiction: "California", year: 2018, area: "Criminal defense", holding: "A traffic stop extended solely to await a drug-detection dog, without new suspicion, was unreasonable.", verified: true },
  { id: "r10", name: "Marquez v. Brightline Foods", citation: "18 Demo Fed. 3d 552", court: "U.S. District Court", level: "Federal", jurisdiction: "Federal (C.D. Cal.)", year: 2022, area: "Business & corporate", holding: "A limitation-of-liability clause did not bar claims for intentional misrepresentation.", verified: false },
  { id: "r11", name: "Estate of Whitcombe", citation: "64 Demo App. 5th 932", court: "Court of Appeal", level: "Appellate", jurisdiction: "California", year: 2021, area: "Estate planning & probate", holding: "A trustee's undisclosed self-dealing shifted the burden to the trustee to prove fairness.", verified: true },
  { id: "r12", name: "Nguyen v. Department of Benefits", citation: "33 Demo Fed. 4th 610", court: "U.S. Court of Appeals", level: "Federal", jurisdiction: "Federal (9th Cir.)", year: 2023, area: "Immigration", holding: "An agency must address material evidence of hardship before denying a waiver.", verified: true },
  { id: "r13", name: "Halvorsen v. Bayview Apartments LLC", citation: "81 Demo App. 5th 1042", court: "Court of Appeal", level: "Appellate", jurisdiction: "California", year: 2022, area: "Real estate", holding: "A landlord who kept a deposit without an itemized statement within 21 days forfeited the right to withhold any of it.", verified: true },
  { id: "r14", name: "Moreno v. Crestline Property Management", citation: "140 Demo Rptr. 3d 288", court: "Superior Court", level: "Trial", jurisdiction: "California", year: 2023, area: "Real estate", holding: "Months of unrepaired leaks and mold breached the warranty of habitability and supported rent abatement.", verified: true },
  { id: "r15", name: "Fischer v. City of Glendale", citation: "92 Demo App. 5th 377", court: "Court of Appeal", level: "Appellate", jurisdiction: "California", year: 2021, area: "Civil litigation", holding: "An unmarked roadway trench was a dangerous condition of public property; the city had constructive notice.", verified: true },
  { id: "r16", name: "Ostrowski v. Coastal Realty Partners", citation: "58 Demo App. 5th 815", court: "Court of Appeal", level: "Appellate", jurisdiction: "California", year: 2020, area: "Civil litigation", holding: "A settlement agreement's broad release barred later claims arising from the same transaction.", verified: false },
];

export type ResearchFilters = { jurisdiction: string; level: string; from: number; to: number; area: string };

export function searchCases(q: string, f: ResearchFilters) {
  return SAMPLE_CASES
    .filter((r) => (!f.jurisdiction || r.jurisdiction.startsWith(f.jurisdiction)) && (!f.level || r.level === f.level) && r.year >= f.from && r.year <= f.to && (!f.area || r.area === f.area))
    .map((r) => {
      const score = q.trim() ? overlap(q, `${r.name} ${r.holding} ${r.area}`) : 1;
      return { ...r, relevance: Math.min(98, q.trim() ? 40 + score * 14 : 60 + (r.year - 2015) * 3) };
    })
    .filter((r) => !q.trim() || r.relevance > 40)
    .sort((a, b) => b.relevance - a.relevance);
}

/* ---------- Citation checker ---------- */

export type CitationCheck = { text: string; status: "verified" | "not_found" | "review"; note: string; match?: ResearchCase };

export function checkCitations(draft: string): CitationCheck[] {
  const found = [...draft.matchAll(/\b(\d{1,4})\s+([A-Z][A-Za-z.]*(?:\s+[A-Za-z0-9.]+){0,3}?)\s+(\d{1,5})\b/g)];
  const seen = new Set<string>();
  return found.flatMap((m): CitationCheck[] => {
    const text = m[0].replace(/\s+/g, " ");
    if (seen.has(text)) return [];
    seen.add(text);
    const exact = SAMPLE_CASES.find((r) => r.citation === text);
    if (exact) return [exact.verified
      ? { text, status: "verified" as const, note: `${exact.name} (${exact.year}) — reporter, volume and page match.`, match: exact }
      : { text, status: "review" as const, note: `${exact.name}: found, but the citation is not yet confirmed against the official reporter.`, match: exact }];
    const sameVolume = SAMPLE_CASES.find((r) => r.citation.startsWith(`${m[1]} `) && r.citation.includes(m[2].split(" ")[0]));
    if (sameVolume) return [{ text, status: "review" as const, note: `Close to ${sameVolume.name}, ${sameVolume.citation} — check the page number.`, match: sameVolume }];
    return [{ text, status: "not_found" as const, note: "No matching case found. Do not file until this is checked." }];
  });
}

export const SAMPLE_DRAFT = "Defendant's driver ignored the company's rest policy. See Alvarez v. Northgate Freight Co., 214 Demo App. 4th 118 (2021). Logbooks were destroyed, warranting an adverse inference. Delgado v. Westline Logistics, 301 Demo Fed. 2d 77 (2020). Damages for future care are recoverable. Benson v. Harbor Transit Authority, 88 Demo Rptr. 3d 905 (2019); Carver v. Pell, 412 Demo App. 4th 9 (2017).";
