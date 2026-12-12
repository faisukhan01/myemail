# LeadPilot

Single-user cold-email campaign manager. Import leads, build multi-step email sequences, and let an hourly cron send (and stop) everything automatically via Resend.

Built with **Next.js (App Router, TypeScript) + Tailwind CSS + shadcn/ui + Prisma (Turso/libSQL) + Auth.js v5 (credentials, single admin) + Resend + React Email + Vercel Cron**.

## Features

- **Dashboard** — Total Leads, Contacted, Replied, Interested/Won, Emails Sent Today + recent activity feed. Starts at zero.
- **Leads** — searchable table with status filters (New / Contacted / Replied / Interested / Won / Lost / Bounced), add/edit, **bulk paste import** with parse preview, CSV export, bulk delete.
- **Campaigns** — pick leads by niche/city/country/status, build up to a 4-step sequence with `{{first_name}} {{business_name}} {{niche}} {{city}} {{country}} {{website}} {{sender_name}}` variables, activate/pause.
- **Automation** — hourly cron (`/api/cron/sequence`, bearer-protected) sends due emails via Resend, schedules next steps, honors the daily cap (default 40), skips leads without email, marks bounced/erroring leads **Bounced**, and auto-stops sequences when a lead turns Replied / Won / Lost / Bounced.
- **Lead detail** — full timeline (every email: step, subject, time, status; status history; notes), editable notes, “Mark Replied”, “Move to Campaign”.
- **Settings** — sender name/from email, daily cap, **Send test email**.

No seed or dummy data anywhere — every table starts empty with an empty-state, and `/setup` creates the single admin account once, then locks itself.

## Required environment variables

| Variable | Purpose |
| --- | --- |
| `TURSO_DATABASE_URL` | `libsql://…turso.io` URL of your Turso database |
| `TURSO_AUTH_TOKEN` | Turso auth token (create with `turso db tokens create <db>`) |
| `DATABASE_URL` | `file:./dev.db` — used **only** by the Prisma CLI for local migrations |
| `AUTH_SECRET` | NextAuth secret — `openssl rand -base64 32` |
| `CRON_SECRET` | Bearer token Vercel Cron sends to `/api/cron/sequence` — `openssl rand -base64 32` |
| `RESEND_API_KEY` | Resend API key (`re_…`) |

Copy `.env.example` to `.env` and fill in the values.

## Local development

```bash
npm install            # also runs `prisma generate`
npx prisma migrate dev # optional: local sqlite for CLI work
npm run db:push:turso  # apply prisma/migrations to Turso (tracked, idempotent)
npm run dev            # http://localhost:3000
```

First run → `/setup` creates your admin account and locks the setup page. Then sign in at `/signin`.

If you ever change `prisma/schema.prisma`: run `npx prisma migrate dev --name <change>` locally, then `npm run db:push:turso` again.

`node scripts/db-wipe.mjs` deletes **all LeadPilot data** (not the schema, not other projects' tables in the same database).

## Deploy to Vercel + Turso

1. **Turso** — create a database (`turso db create leadpilot`), grab the URL (`turso db show leadpilot --url`) and a token (`turso db tokens create leadpilot`).
2. **Push this repo to GitHub** and import it in Vercel (framework preset: Next.js).
3. **Environment variables** — add all six variables above in *Project → Settings → Environment Variables* **before the first deploy** (Prisma client generation and NextAuth need them at build time).
4. **Deploy.** `vercel.json` registers the hourly cron:
   ```json
   { "crons": [{ "path": "/api/cron/sequence", "schedule": "0 * * * *" }] }
   ```
   Vercel automatically calls it with `Authorization: Bearer <CRON_SECRET>`. Requests without the secret get `401`.
5. **Resend** — add and verify your sending domain (or use `onboarding@resend.dev` for tests), then set the sender email in `/settings`.
6. Open your deployment → `/setup` → create the admin account → start adding leads.

> Note: Vercel's Hobby plan allows crons that run up to 60s — the route sets `maxDuration = 60` and respects the daily cap, so a full 40-email hour finishes comfortably.

## Project layout

```
prisma/schema.prisma          User / Setting / Lead / Campaign / SequenceStep /
                              CampaignEnrollment / EmailLog / Activity (lp_ prefixed tables)
src/lib                       db (Turso adapter), auth (Auth.js v5), sequence engine,
                              template rendering, CSV parse/export, zod validators
src/actions                   server actions for leads / campaigns / settings / setup
src/app/(app)                 dashboard, leads, lead detail, campaigns, settings
src/app/api                   auth handler, cron route, CSV export
src/emails                    React Email template used by Resend
scripts/db-push.mjs           apply migrations to Turso
scripts/db-wipe.mjs           reset all LeadPilot data
```
