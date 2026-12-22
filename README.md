# Lawgic Pilot — Phase 1 web app

Case dashboard for lawyers: cases and documents, meeting recording with consent and AI summary,
hearing updates, statistics, a client share mode and online payments.

## Getting started

1. Install Node.js 22 (`nvm use` reads `.nvmrc`).
2. Clone and install: `git clone https://github.com/RnD-Products/Lawgic-Pilot.git && cd Lawgic-Pilot && npm install`
3. Create the local database with sample data: `npm run db:setup`
4. Start the app: `npm run dev`, then open http://localhost:3000
5. Sign in with the demo login below, or create an account at `/signup`.

No API keys are needed to try it: features without a key run in a labeled **Demo** mode.

## Setup

Needs Node.js 22 (see `.nvmrc`).

```bash
npm install            # also generates the Prisma client
cp .env.example .env.local   # optional: add keys to switch features from demo to real
npm run db:setup       # creates dev.db (SQLite), applies migrations, loads the sample firm
npm run dev            # http://localhost:3000
```

Other database commands: `npm run db:seed` (re-run the seed; it skips if the demo user exists),
`npm run db:reset` (wipes dev.db and re-seeds), `npm run db:studio` (browse the data).

### Logins

- **Demo firm (seeded):** `demo@lawgicpilot.test` / `lawgicpilot-demo-2026` — Harper & Lane LLP with 5 sample cases.
- **Walkthrough firm (created while testing):** `walkthrough@lawgicpilot.test` / `walkthrough-test-2026` — one case made end to end.
- Or create your own at `/signup`: each sign-up gets its own firm, and every query is scoped to that firm.

These are local test accounts only. Change or remove them before any real deployment.

## Which features need which key

Without a key the feature still works, in a mode the UI labels **Demo** (Settings → Services shows the status of each).

| Feature | Key in `.env.local` | Without the key |
|---|---|---|
| Meeting summaries, key facts, action items, client-update draft | `ANTHROPIC_API_KEY` | Sample summary text marked "Demo summary" |
| Hearing extraction (outcome, next date, court's instructions) | `ANTHROPIC_API_KEY` | Rule-based extraction (`src/lib/extract.ts`), labeled "rule-based" |
| Transcribing recordings | `DEEPGRAM_API_KEY` | Sample transcript; the audio itself is still saved |
| Client "Pay now" | `STRIPE_SECRET_KEY` (+ `STRIPE_WEBHOOK_SECRET`) | Marks the invoice paid, labeled demo; no money moves |
| Trust (IOLTA) invoices through Stripe | `STRIPE_TRUST_ACCOUNT_ID` | Trust invoices can't be paid online (operating invoices can) |
| Cloud file storage | `STORAGE_BUCKET` (not wired yet) | Files are stored in `./uploads` |

AI calls use the Anthropic SDK with model `claude-sonnet-5-5`, structured JSON output, and server-side
refusal fallbacks enabled (`fallbacks: "default"`). Client data is sent only to the services whose keys you add.

### Testing Stripe payments locally

Use **test mode** keys (`sk_test_…`). Install the Stripe CLI, then:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Put the `whsec_…` secret it prints into `STRIPE_WEBHOOK_SECRET`, restart `npm run dev`, open a client share link and pay
with card `4242 4242 4242 4242`. The webhook marks the invoice paid.

## What's in the app

- `/signup`, `/login` — email + password (scrypt-hashed); sessions in an httpOnly cookie, stored hashed in the database.
  Signed-out visitors are sent to `/login` (`src/proxy.ts`).
- `/onboarding` — firm name, size, region and practice areas (they set case types and stages).
- `/dashboard` — court dates, tasks, meeting summaries, unpaid invoices.
- `/cases`, `/cases/[id]` — new case form; tabs for documents (upload, download, "client can see"), meetings,
  hearings, tasks, billing (create invoice, record payment), and **Client view** (share links).
- `/recorder` — record in the browser or upload a file. Recording is locked until consent is confirmed; consent
  time and names are saved. The summary is a draft: approving it creates tasks and a client-update draft.
- `/hearings/new` — paste notes or attach the order; review the extracted result; saving files the hearing, adds the
  next date to the calendar, turns the court's instructions into tasks and drafts a client update.
- `/stats`, `/billing`, `/settings`.
- `/share/[token]` — client view. Links use a random 32-byte token, expire, can require a 6-digit PIN (5 wrong tries
  locks it for 15 minutes) and can be revoked. Only the sections the lawyer switched on are sent to the browser.
  Every view, download and payment is written to the audit log.

Code layout: `prisma/` (schema, migrations, seed and sample data), `src/lib/` (db, auth, storage, ai, transcribe,
payments, queries), `src/app/actions/` (server actions), `src/app/api/` (file downloads, Stripe webhook).

## Deploy on Vercel

The Vercel project is linked to this GitHub repo, so every push to `main` deploys. Vercel runs
`npm run vercel-build` (`scripts/vercel-build.mjs`), which picks the database:

- **With Neon Postgres (recommended):**
  1. In the Vercel project, open **Storage → Create Database → Neon**, and connect it to the project
     (all environments). This adds `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct).
  2. Push to `main` (or redeploy). The build generates the Postgres client from
     `prisma/postgres/schema.prisma`, creates the tables with `prisma db push`, seeds the demo firm if it
     isn't there yet, and builds the app. Data is kept between deploys.
- **Without a database:** the deploy still works, using a demo SQLite database built during the deploy.
  Anything typed in is temporary and resets when Vercel restarts the server.

Uploaded documents and recordings go to the server's temp folder on Vercel, so they are also temporary
until a cloud storage provider is added (`src/lib/storage.ts`).

All service keys are optional: add `ANTHROPIC_API_KEY`, `DEEPGRAM_API_KEY`, `STRIPE_SECRET_KEY` and so on in
**Settings → Environment Variables** to switch a feature from Demo to real. Set `APP_URL` to the site's
address (for example https://lawgicpilot.com) so share and payment links point to it.

When you change `prisma/schema.prisma`, make the same model change in `prisma/postgres/schema.prisma`.

## Not in Phase 1 yet

S3 storage, inviting teammates and role permissions, two-factor sign-in, email notifications,
and an online-meeting notetaker. AI case prep, similar cases, strategy assistant, intake/conflicts/e-sign and
mobile apps are Phase 2.
