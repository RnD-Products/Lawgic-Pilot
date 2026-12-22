# QA report 2: heuristic evaluation after the dashboard-style redesign

Date: 22 Dec 2026. Scope: all 19 signed-in pages (plus case tabs) at 1440 px and 390 px, run against a production build with the seeded demo firm.

## Method
- Expert review against Nielsen's 10 usability heuristics, plus visual consistency with the approved style: flat grey page, white cards with no border or shadow, black primary pills, grey secondary pills, dot status pills, Newsreader titles and DM Sans.
- Automated checks on every page: axe-core (WCAG 2 A/AA and best practice), horizontal overflow, browser console errors and HTTP status.
- Severity scale: 0 = not a problem, 1 = cosmetic, 2 = minor, 3 = major, 4 = catastrophe.

## Findings

| # | Page | Issue | Heuristic | Sev | Status |
|---|------|-------|-----------|-----|--------|
| 1 | Dashboard | The greeting, date, brief time and "Now" marker used the server's clock (UTC), so the live site showed the wrong time of day. | Match with real world | 3 | Fixed: rendered in the viewer's own time zone (`LocalTime`, `NowMarker`) |
| 2 | Case page | The ten case tabs overflowed at laptop widths, and the last tab ("Client view") was cut off. | Visibility, Recognition | 3 | Fixed: icons only from 2xl; tabs wrap on desktop and scroll on phones |
| 3 | Cases | The Lead column was clipped at the table's right edge at 1440 px. | Aesthetic & minimalist | 2 | Fixed: avatar only below 2xl, with the full name for screen readers |
| 4 | Dashboard (mobile) | Priority titles truncated to a few characters, squeezed by the pill and button. | Flexibility, Readability | 2 | Fixed: the pill and button move to a second line on phones |
| 5 | Dashboard (mobile) | The "Now" label ran off the left edge of the schedule card. | Aesthetic | 2 | Fixed: the label is anchored at the line |
| 6 | Research | "✓ Verified citation" appeared on made-up demo cases. | Error prevention, honesty (AI citation risk) | 2 | Fixed: now "✓ Citation format checked (demo)" |
| 7 | All pages | The top bar (title, search, quick actions) sat outside any landmark (axe `region`). | Accessibility | 2 | Fixed: the top bar is a `<header>` landmark |
| 8 | Cases | Two unnamed search landmarks (axe `landmark-unique`). | Accessibility | 1 | Fixed: "Search the workspace" and "Search cases" |
| 9 | Billing | Draft invoices used the same orange dot as Due. | Consistency | 1 | Fixed: Draft is neutral grey |
| 10 | Dashboard | The Fees subtitle wrapped onto two lines, and "Paid" had no amount while Due and Overdue did. | Consistency | 1 | Fixed: "Last 6 months", and the Paid amount is shown |
| 11 | Mobile nav | The horizontal menu gave no hint that it scrolls. | Visibility | 1 | Fixed: fade at the right edge |
| 12 | Dashboard | The page's hidden heading used the UTC greeting. | Accessibility | 1 | Fixed: the heading is "Dashboard" |

Left open (not front-end fixes, or bigger than this pass):
- Overdue and "today" logic on the server still uses UTC calendar days. On the live site this differs from local time only around midnight. Needs a firm time-zone setting.
- Stat tiles differ slightly between pages (icon left on the dashboard, right on Billing and Stats).
- The earlier dashboard versions are still reachable at /dashboard-old, /dashboard-blue and /dashboard-green (not linked in the menu).

## Scores (1–5, per heuristic, before → after)

| Heuristic | Before | After |
|---|---|---|
| Visibility of system status | 4 | 5 |
| Match with the real world | 3 | 5 |
| User control and freedom | 4 | 4 |
| Consistency and standards | 4 | 4.5 |
| Error prevention | 4 | 4.5 |
| Recognition rather than recall | 4 | 5 |
| Flexibility and efficiency | 4 | 4.5 |
| Aesthetic and minimalist design | 4 | 4.5 |
| Help users recover from errors | 4 | 4 |
| Help and documentation | 4 | 4 |
| **Average** | **3.9** | **4.6** |

## Automated results (after)
- axe-core (WCAG 2 A/AA and best practice): 0 violations on all 19 pages, down from 2 rules (`region` on 18 pages, `landmark-unique` on 1).
- Horizontal overflow: none at 1440 px or 390 px.
- Console errors: none. All pages return 200.
- `eslint`, `tsc --noEmit` and `next build`: pass.
