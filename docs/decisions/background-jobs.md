# ADR: Durable Background Jobs & Transactional Outbox — ANCHOR

- **Status:** Accepted
- **Date:** 2026-11-29
- **Context:** ANCHOR must reliably schedule and dispatch reminders, daily morning briefs, recurring task respawns, stall alerts, and Google Workspace sync cursors across timezone boundaries and quiet hours, even in serverless deployment environments (Next.js App Router + Supabase PostgreSQL).

## Decision

Implement a **PostgreSQL-backed Durable Job Queue + Transactional Outbox** directly inside the application database (`notification_jobs`, `notification_attempts`, `workflow_runs`, `outbox_events`) triggered via an authenticated worker tick endpoint (`POST /api/workflows/tick` protected by `CRON_SECRET` or authenticated user invocation).

## Design Details

1. **Transactional Outbox (`outbox_events`):**
   - Domain mutations (task creation, task completion, capture confirmation, rule evaluation) emit durable outbox records alongside state updates.
   - The workflow tick claims pending outbox events and translates them into scheduled jobs or audit/telemetry side effects idempotently.
2. **Worker Lease / Locking (`locked_until`, `worker_id`):**
   - Before executing a due `notification_jobs` record, the worker acquires a time-bounded lease (`locked_until` + `worker_id`). Expired leases recover automatically if a serverless function crashes mid-flight.
3. **DAG Dependencies & Idempotency:**
   - Jobs may specify `depends_on_job_id` so escalation/follow-up jobs wait for upstream jobs.
   - `idempotency_key` prevents duplicate scheduling or duplicate dispatches across retries.
4. **Failure Recovery:**
   - Transient failures schedule exponential backoff retries (`next_attempt_at`), incrementing `attempt_count` up to `max_attempts`, after which jobs move cleanly to `dead_letter` for manual retry (`POST /api/workflows/runs`).
5. **Quiet Hours & Caps:**
   - User-timezone-aware quiet hours (`quietHoursStart`, `quietHoursEnd`) defer non-emergency dispatches until window end; daily frequency caps prevent notification storms.

## Consequences

- Zero dependency on separate Redis/BullMQ infrastructure in initial deployment while preserving clean queue semantics that can later be mirrored to a dedicated worker process without changing domain callers.
