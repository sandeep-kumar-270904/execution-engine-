# Component Boundaries & Deployment Topology — ANCHOR

## Component Interaction Rules
- **Domain Purity:** `src/domain/` never imports Next.js server/client APIs, Supabase, or provider SDKs.
- **No Bypassing Services:** API routes delegate domain side effects (reminders, outbox, dependency checks, OAuth decryption) to `src/server/modules/*` and `src/server/integrations/*`.
- **Single Source of Auth:** `ownerId` is derived strictly from `requireAuthSession(req)` in HTTP handlers; AI tools strip client-supplied `ownerId`.

## Production Deployment Topology
- **Web & API Tier:** Vercel / Node Next.js runtime serving App Router UI (`/`–`/today`–`/settings/*`) and Route Handlers (`/api/*`).
- **Data & Auth Tier:** Managed Supabase PostgreSQL + Supabase Auth, with migrations `00001`–`00004` applied and Row Level Security (`auth.uid() = owner_id`) enforced on all user-owned tables.
- **Durable Worker Invocation:** Scheduled every 5 minutes via `vercel.json` (`/api/workflows/tick`) authenticated by `Authorization: Bearer $CRON_SECRET`. For higher throughput or sub-minute SLAs, a standalone Node worker polling PostgreSQL `notification_jobs` / `outbox_events` with `locked_until` leases can share the exact same `processDueJobsTick()` module without code duplication.
- **PWA Shell:** `public/manifest.webmanifest` + `public/sw.js` (`anchor-shell-v2`) caching only static manifest/icon assets while leaving `/api/*` network-only to prevent stale/sensitive cache leaks.
