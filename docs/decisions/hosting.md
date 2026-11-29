# ADR: Production Hosting Topology

- **Status:** Accepted (`2026-11-29`)
- **Decision:** Deploy Next.js App Router (UI + API modular monolith) to Vercel / Node web hosting, database + auth + RLS to Supabase PostgreSQL, and durable job ticks to `vercel.json` 5-minute authenticated cron (`/api/workflows/tick`) backed by PostgreSQL `notification_jobs` / `outbox_events` with time-bounded `locked_until` leases.
- **Scaling Path:** When reminder cadence drops below 5 minutes or volume exceeds serverless limits, run `processDueJobsTick()` inside a dedicated persistent Node worker container pointing at the same Supabase PostgreSQL instance — zero domain rewrites required.
