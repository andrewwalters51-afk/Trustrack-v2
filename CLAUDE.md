# CLAUDE.md — Trustrack Technical Reference

Technical reference for working in this codebase. For tone/values/priorities, see `SOUL.md` instead.

## What this app is

Trustrack is a family safety app: parents can track a young adult's location, with check-ins, SOS alerts, and activity history. Tracking is not gated on notification being accepted, but the young adult must always be notified that tracking occurred — this is a product principle, not just a technical detail (see `SOUL.md`).

## Stack

- **Frontend:** React 18 + Vite. Routing via `react-router-dom` (all routes defined in `src/App.jsx`). Data fetching/caching via `@tanstack/react-query`.
- **Styling/UI:** Tailwind CSS + Radix UI primitives, shadcn-style component kit in `src/components/ui/` (buttons, dialogs, dropdowns, etc. — prefer reusing these over adding new UI libraries).
- **Backend:** Base44 (low-code builder). Two parts live in the `base44/` folder:
  - `base44/entities/*.jsonc` — the database schema. Each file is one data type (`Family`, `User`, `LocationCheck`, `LocationUpdate`, `Notification`, `SafetyEvent`), including field definitions and RLS (Row-Level Security) rules controlling who can read/write/delete each record.
  - `base44/functions/*/entry.ts` — serverless backend functions, written in TypeScript, run on Deno (not Node). These use `createClientFromRequest` for the calling user's own permissions, or `base44.asServiceRole` to bypass RLS when the function needs to check across records the calling user couldn't normally see (e.g. `getMyFamily` scanning all families to find membership).
- **Connection layer:** `src/api/base44Client.js` creates the one Base44 SDK client the whole frontend uses, configured via `src/lib/app-params.js`.

## Folder layout

- `src/pages/` — one file per screen (`Login`, `Register`, `Onboarding`, `ParentMap`, `ParentActivity`, `YoungAdultStatus`, `YoungAdultActivity`, `Settings`, `Account`, etc.)
- `src/components/` — shared pieces used across pages (nav bar, SOS banner, location-check banner, map view, notification manager)
- `src/components/ui/` — generic UI kit, not app-specific
- `src/lib/` — shared logic: auth (`AuthContext.jsx`), family data (`familyContext.jsx`), font size, timestamps
- `base44/` — backend schema + functions (see above)

## Non-negotiables (confirmed with Andrew, 2026-07-13)

1. When a young adult is tracked, a notification must be sent. It does not need to be acknowledged or confirmed received — but it must be initiated every time.
2. Never make an irreversible change without first stating plainly that it's irreversible and what the consequences would be — and getting a yes before proceeding.
3. Never publish unverified content.

## Workflow: GitHub is the source of truth

1. Make code changes locally (in this repo, with Claude).
2. Commit and push to GitHub.
3. Go into Base44's web UI and click **Publish** to make the change live.

**Do not edit directly in Base44's in-browser code editor** while also working here — that creates two sources of truth that can silently diverge. If local git is ever behind `origin` (check with `git fetch` + `git status` before starting work), that means something changed outside this repo (e.g. in Base44's editor) — pull those changes into git and reconcile before making further edits.

**Base44 SDK quirk:** function call payloads are sometimes wrapped in an extra `{ body: {...} }` envelope. If a `base44/functions/*/entry.ts` function receives an unexpectedly nested payload, that's this SDK behavior, not a bug in the calling code.

## Environment variable setup

Local dev needs a `.env.local` file at the repo root (already gitignored via `.gitignore`'s `.env` / `.env.*` rules — never commit this file). Required:

```
VITE_BASE44_APP_ID=<from Base44 dashboard, project settings>
VITE_BASE44_APP_BASE_URL=<your Base44 app's live URL, from the same dashboard>
```

Optional:

```
VITE_BASE44_FUNCTIONS_VERSION=<pins to a specific deployed backend function version; leave unset to use latest>
BASE44_LEGACY_SDK_IMPORTS=true|false   # vite.config.js only — legacy import-path compatibility, not a secret
```

After setting these, install dependencies with `npm install` and start the local server with `npm run dev` (default `http://localhost:5173`). Note: `vite.config.js` sets `logLevel: 'error'`, so Vite's usual "ready, running at ..." startup message won't print — the server is up even without that line; check by requesting the URL directly if unsure.

## Conventions to follow

- Reuse `src/components/ui/*` instead of adding new component libraries.
- New pages go in `src/pages/` and must be wired into the route list in `src/App.jsx`.
- New backend data types go in `base44/entities/` as a `.jsonc` file with explicit RLS rules — don't skip RLS, it's what enforces who can see/edit what.
- New backend logic that needs elevated permissions goes in `base44/functions/` using `asServiceRole`; anything that only needs the calling user's own permissions should use the plain client from `createClientFromRequest`.
- Prefer Base44's own AI/prompt builder for a change when it can do the job well, instead of always hand-writing code (see `SOUL.md`).
