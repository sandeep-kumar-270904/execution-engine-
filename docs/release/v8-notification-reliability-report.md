# ANCHOR V8 — Notification & Workflow Reliability Completion Report

**Date:** 2026-11-29  
**Overall Status:** Engine, Diagnostics & Reliability Tests Passed; External Dispatchers Unconfigured  

---

## 1. Delivered Scope

- **Workflow Diagnostics Endpoint (`src/app/api/workflows/diagnostics/route.ts`):**
  - Added `GET /api/workflows/diagnostics` requiring authenticated session or configured `CRON_SECRET` Bearer token; exposes sanitized counts (`scheduled`, `retrying`, `dead_letter`, `delivered`, `provider_accepted`, `cancelled`, `not_configured_skipped`, `outboxPending`, `outboxFailed`) with zero PII or secret exposure.
- **OpenAPI Updates:**
  - Updated `src/server/docs/openapi.ts` and `docs/openapi.yaml` with `/workflows/diagnostics` and `/auth/session` methods (`GET`, `POST` password recovery, `DELETE` logout).
- **Reliability Matrix & Runbooks:**
  - Created `docs/integrations/notification-provider-matrix.md` and `docs/operations/notification-runbook.md`.
- **Bug Caught & Fixed:**
  - `TaskUpdateSchema` in `src/server/validation/schemas.ts` previously inherited `.default(...)` via `.partial()`, inadvertently clearing `reminderOffsets` during partial task updates and scheduling fallback defaults; replaced with explicit `.optional()` schema fields.

## 2. Verification Results

- **`tests/backend/v8-notification-matrix.test.ts`:** 6/6 passed (date-only `09:00` vs timed offset scheduling, task completion/reschedule cancellation, timezone quiet hours deferral vs escalation bypass, immediate opt-out suppression, lease exclusivity & recovery after expiry, retries, diagnostics auth/output, duplicate WhatsApp HMAC webhook idempotency).
- **`tests/backend/workflow-notifications.test.ts`:** 4/4 passed.
- **`tests/backend/outbox-and-cycles.test.ts`:** 3/3 passed.
- **External Provider Limitation:** Resend Email, Meta WhatsApp Cloud API, VAPID Web Push, and SMS credentials are not configured (`not-configured`), so external providers skip honestly with `not_configured_skipped` in workflow ticks.
