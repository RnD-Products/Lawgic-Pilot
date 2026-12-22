# Lawgic Pilot front end: QA report

Date: 20 Dec 2026. Scope: every screen from Phases 1–3. That is 21 signed-in routes, 9 case tabs, the tab states on Intake, Analytics, Receptionist and Recorder, and the login, sign-up and onboarding screens. Each was checked at desktop (1440 px) and phone (390 px) width.

Method:
- Nielsen's 10 heuristics, by walking through every screen.
- An automated WCAG 2.1 AA scan with axe-core on 32 screen states.
- A code and security review of every server action and API route.
- Before and after screenshots, compared pixel by pixel.
- A scripted Phase 1 walkthrough.

Backups of every replaced file are in `_backup-2026-12-20-qa/`. A full copy of `src/` from before the QA is in `_backup-2026-12-20-qa/src/`.

## 1. Results at a glance

| Check | Before | After |
|---|---|---|
| axe WCAG 2.1 AA + best-practice violations | 269 elements, 7 rule types, 32 screens | **0** |
| Colour contrast failures | 241 elements | 0 |
| Missing or unknown case URL | 200 with an in-app "not found" | **404** with a proper not-found page |
| Signed-out access to the 8 Phase 2/3 routes | Page shell rendered before redirect | Redirected to sign-in by the proxy |
| HTML or SVG upload opened inline in the app's origin | Possible (stored XSS risk) | Blocked: type allowlist, download-only, sandbox CSP |
| `tsc --noEmit` (strict) / `eslint src` / `npm run build` | pass / pass / pass | pass / pass / pass |
| Pages returning 200 signed in | 21/21 | 21/21 |
| Browser console errors across all screens | 0 | 0 |
| Horizontal overflow at 390 px | 0 | 0 |
| Phase 1 walkthrough (16 checks) | n/a | 15 pass, 1 test-timing false fail (case was created, verified in DB) |

## 2. Heuristic scorecard (1 = poor, 5 = excellent)

| # | Heuristic | Before | After | What changed |
|---|---|---|---|---|
| 1 | Visibility of system status | 4 | 5 | Stage change now confirms ("Stage changed to …"). Upload, invoice and errors use one status component that screen readers announce. Stepper shows "Step x of y". |
| 2 | Match with the real world | 3 | 5 | Removed internal jargon ("Phase 2", "Phase 3 screens") from user-facing copy. |
| 3 | User control & freedom | 3 | 5 | Revoke, record payment, decline, remove and cancel now ask once and offer "Keep". Dialogs close with Escape or a backdrop click. |
| 4 | Consistency & standards | 3 | 4 | One tabs, toggle, switch, modal, button and field style everywhere. A few one-off button sizes remain (see 6). |
| 5 | Error prevention | 3 | 5 | Server checks upload type and count and validates stage. Required fields are marked with *. Inputs have length limits matching the server. |
| 6 | Recognition over recall | 4 | 4 | Already good: labels, sources and badges. |
| 7 | Flexibility & efficiency | 3 | 4 | Tabs support arrow keys and Home/End. Visible focus ring on everything. The upload button works from the keyboard. |
| 8 | Aesthetic & minimalist design | 4 | 4 | Unchanged by design. |
| 9 | Help users recover from errors | 3 | 5 | Error messages say what to do ("Use PDF, Word, Excel…", "Use an https:// address, e.g. …"). New error screen with "Try again". 404 page links back to Cases and Dashboard. |
| 10 | Help & documentation | 3 | 4 | Empty states now say what to do next (Documents, Tasks, Meetings, Hearings, Invoices, Client updates). |
| | **Average** | **3.3** | **4.5** | |

## 3. Findings (severity on Nielsen's 0–4 scale)

| # | Page | Heuristic / rule | Sev | Finding | Fix | Status |
|---|---|---|---|---|---|---|
| 1 | All | WCAG 1.4.3 contrast | 3 | Grey secondary text (slate-400/500) was 2.4–4.4:1. 241 elements. | Darkened the gray text color to #5d6e88 (≥4.5:1 on every background) and replaced slate-400 text | Fixed |
| 2 | Case → Documents | Security | 4 | Any file type could be uploaded and was served `inline` with the uploader's MIME type, so an uploaded HTML file could run scripts in the app | Upload allowlist + 20 files/upload. Only PDF, images and text open inline; everything else downloads. Sandbox CSP on all non-PDF files | Fixed |
| 3 | Case page | Status codes / H9 | 3 | Unknown or other-firm case returned HTTP 200 | Proxy checks the case before streaming and returns a real 404. New 404 page | Fixed |
| 4 | Phase 2/3 routes | Security | 2 | The proxy only guarded the 8 Phase 1 routes; new routes relied on the page-level check alone | Proxy now guards everything except /, /login, /signup and share links | Fixed |
| 5 | Case → Overview | Data integrity | 2 | `updateStage` accepted any string | Server only accepts stages valid for the case's practice area | Fixed |
| 6 | Client view, Billing, Intake, Developers, Team, Recorder | H3 / H5 | 3 | Revoke link, Record payment, Decline, Revoke key, Remove webhook and Cancel invite/bot acted on one click, with no undo | Shared ConfirmButton (ask → "Keep") | Fixed |
| 7 | New case, E-filing | H3 / WCAG 2.1.2 | 3 | Dialogs had no Escape, no focus move or trap, and no focus return | Shared Modal | Fixed |
| 8 | All | WCAG 2.4.7 | 3 | No consistent visible keyboard focus | Global `:focus-visible` ring | Fixed |
| 9 | Case → Documents | WCAG 2.1.1 | 3 | Upload input was `display:none`, so it couldn't be reached by keyboard | `sr-only` input + focus ring on its label | Fixed |
| 10 | Case, Intake, Analytics, Receptionist tabs | WCAG 4.1.2 | 2 | Tabs had no tabpanel or keyboard pattern | Shared Tabs (roving tabindex, arrows, labelled panel) | Fixed |
| 11 | Case Overview / Documents | H2 | 2 | Copy mentioned "Phase 1 / Phase 2" | Plain-language copy | Fixed |
| 12 | Jurisdiction settings | H2 | 2 | "Applies to the Phase 3 screens" | "Applies to Dockets & e-filing now…" | Fixed |
| 13 | Strategy, Time, Research, Receptionist | WCAG 1.3.1 heading order | 1 | Headings skipped levels | Fixed levels (no visual change) | Fixed |
| 14 | Several lists | WCAG 1.3.1 list | 1 | Empty-state `<p>` inside `<ul>` | `<li>` | Fixed |
| 15 | Login, Sign-up, Onboarding | Landmarks | 1 | No `<main>` | Added | Fixed |
| 16 | Sign-up / Login | WCAG 1.4.1 | 2 | Link differed from text by colour only | Underlined | Fixed |
| 17 | Templates | WCAG 2.1.1 | 1 | Scrollable preview not keyboard-focusable | `tabIndex=0` + label | Fixed |
| 18 | Share toggles | WCAG 4.1.2 | 1 | Switch used `aria-pressed` | `role="switch"` + `aria-checked` | Fixed |
| 19 | Steppers (E-filing, Onboarding) | H1 | 1 | Current step not announced | `aria-current="step"` + "Step x of y" | Fixed |
| 20 | Share link copy | H9 | 1 | Copy failure was silent | Error message + select-on-focus | Fixed |
| 21 | App pages | H9 | 2 | A crash showed the default error | `(app)/error.tsx` with "Try again", sidebar kept | Fixed |
| 22 | Motion | WCAG 2.3.3 | 1 | No reduced-motion support | `prefers-reduced-motion` rule | Fixed |
| 23 | Case tabs | H7 | 1 | The selected tab isn't in the URL, so you can't link to it or go back to it | — | Open (small, next pass) |
| 24 | Various | H4 | 1 | Some one-off button sizes (px-3 py-1 etc.) remain | — | Open (cosmetic) |

## 4. Code QA

**Issues found:**
- `CaseTabs.tsx` was one 344-line component holding 7 sub-screens.
- The same tab bar was copied into 4 files, and the toggle-chip pattern into 7 places.
- 2 hand-rolled dialogs.
- 2 copy-pasted localStorage stores.
- `demo-phase2.ts` and `demo-phase3.ts` were named after delivery phases, not features.
- `MotionBars` was imported across routes from a page file (`../../analytics/AnalyticsClient`).
- Field and button class strings were re-typed: 27 variants of the primary button.
- 4 security items (findings 2–5 above).

**Refactors (same look, behaviour kept):**
- `src/components/ui/` is now the shared library:
  - `primitives.tsx`: Card, PageHeader, Badge, Stat, ButtonLink, AiNote, SourceBadge, DemoBadge, SourceChips.
  - `styles.ts`: `field`, `fieldBlock`, `btn.*`.
  - `Tabs.tsx`.
  - `Controls.tsx`: ChipToggle, Switch, StatusMessage, ConfirmButton.
  - `Modal.tsx`.
  - Imports stay `@/components/ui`.
- The case page is now a 55-line shell plus `cases/[id]/tabs/` (Overview, Documents, Records = Meetings + Hearings, Tasks, Billing, ShareBuilder). `Records` is a server-compatible component with no client JavaScript of its own.
- `src/lib/demo/` holds 15 feature modules: sources, case-prep, research, meeting-bot, intake, templates, time, roles, hash, text, analytics, dockets, knowledge, receptionist, settings.
- `src/lib/client-store.ts` is one localStorage store. `saved-research.ts` and `locale.ts` are now 10–20 lines each, and the storage keys are unchanged, so saved data is kept.
- `src/lib/uploads.ts` holds the upload rules, shared by the input's `accept` and the server action.
- `src/components/analytics/MotionBars.tsx` is shared by Analytics and the case Outlook.
- New files:
  - `app/not-found.tsx`
  - `app/(app)/not-found.tsx`
  - `app/(app)/error.tsx`
  - `TeamMember` type in `lib/types.ts`
- Validation: all server actions were already behind `requireUser()`, firm-scoped and zod-validated where they take forms. The stage, upload-type and upload-count checks are added.

**Structure after:**
```
src/components/ui/          shared UI library (barrel: @/components/ui)
src/components/analytics/   MotionBars
src/app/(app)/cases/[id]/tabs/  one file per case tab
src/lib/demo/               demo data by feature
src/lib/client-store.ts, uploads.ts
```

**Numbers:**

| | Before | After |
|---|---|---|
| Source files (excl. generated Prisma) | 83 | 113 |
| Lines of code | 5,358 | 5,722 (+364: new 404/error screens, modal, confirm, tabs keyboard support, upload rules) |
| Largest file | 344 (CaseTabs) | 228 (IntakeClient) |
| Client JS chunks (`.next/static/chunks`) | 1,052 KB / 31 files | 1,084 KB / 32 files (+3%, for the modal, focus trap and keyboard tabs) |
| Routes | all ◐ partial prerender | unchanged |

## 5. Visual comparison

76 screens were compared (`screenshots/qa-before/` vs `screenshots/qa-after/`; red marks in `screenshots/qa-diff/`).
- 12 are pixel-identical. The other 64 differ by 0.003–1.9% of pixels.
- I checked the diffs by eye. Every change is one of the intended fixes: darker grey secondary text (contrast), reworded empty states and copy, the underlined sign-in link, and the now-real 404 page for `/cases/new`.
- No layout, colour scheme, spacing or brand change.

## 6. Still open / notes
- Finding 23: case tab in the URL. Finding 24: a few one-off button sizes.
- Bundle +32 KB from the accessibility work. That's acceptable, but it could be trimmed by lazy-loading the e-filing wizard.
- The walkthrough added a test case "QA v. Walkthrough" (with a task, a $250 paid invoice, a revoked share link and a text file) to the local demo database. Tell me if you want it removed.
- Demo features (Phases 2–3) still have no backend, as agreed.
