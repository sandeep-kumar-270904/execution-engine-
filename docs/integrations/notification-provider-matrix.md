# ANCHOR V8 Notification Provider & Reliability Matrix

**Status:** Backend engine & diagnostics implemented; external delivery providers gated by environment configuration  
**Date:** 2026-11-29  

---

## 1. Channel Provider Matrix

| Channel (`NotificationChannelId`) | Provider Adapter | Default Readiness (Current Workspace) | Confirmation / Delivery Semantics | Consent & Opt-Out Enforcement |
| :--- | :--- | :--- | :--- | :--- |
| `in_app` | Internal ANCHOR Repository (`repo.createNotification`) | **Active** (always available) | Immediately `delivered` with persisted `providerMessageId` | Respects `notificationsPaused` and channel `enabled` / `optedIn` |
| `email` | Resend (`RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`) | `not-configured` (no env keys set) | `provider_accepted` on API accept; `not_configured_skipped` when unconfigured (no fake `delivered`) | Consent-logged opt-in (`listChannels` + `recordConsent`) required |
| `whatsapp` | Meta WhatsApp Business Cloud API (`WHATSAPP_CLOUD_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`) | `not-configured` | `provider_accepted` on Cloud API accept; signed HMAC SHA-256 webhook updates `delivered` / `failed` | Consent opt-in + signed `STOP` opt-out webhook support |
| `web_push` | VAPID Web Push (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`) | `not-configured` | `delivered` / `provider_accepted` per push endpoint; SW `push` + `notificationclick` wired in `public/sw.js` | Requires browser push subscription + explicit channel opt-in |
| `sms` | External SMS gateway (optional) | `not-configured` / deferred | Marks `not_configured_skipped` (`dead_letter` with reason) rather than faking delivery | Requires consent + verified phone destination |

---

## 2. Scheduling & Execution Matrix

1. **Date-only vs Timed Task Reminders:**
   - Tasks with `dueDate` only (no `dueTime`) schedule reminders relative to `09:00` in the user's configured IANA timezone (`profile.timezone`, default `Asia/Kolkata`).
   - Tasks with explicit `dueDate` and `dueTime` schedule reminders relative to the exact local `dueTime` converted to UTC (`computeTriggerUtc`).
   - Tasks without `dueDate` (only `plannedDate`) do not create false hard-deadline escalation alarms.
2. **State Mutation Cancellation:**
   - Completing, archiving, cancelling, deleting, or changing the due date of a task invokes `repo.cancelJobsForSource(ownerId, "task", taskId)` and re-schedules if still active, preventing stale notifications.
   - Before dispatch, `processDueJobsTick` re-validates authoritative source state (`repo.tasks.getById` / `repo.customReminders.getById`) and writes a `cancelled` attempt audit if mutated out-of-band.
3. **Quiet Hours & Timezones:**
   - Evaluated via `isWithinQuietHours(nowIso, profile.timezone, quietStart, quietEnd)` supporting overnight intervals (e.g., `22:30`–`07:00`).
   - Non-escalation jobs triggered inside quiet hours transition to `deferred_quiet_hours` with `scheduledFor` moved to `computeQuietHoursResumeUtc(...)`.
   - Critical `escalation` jobs bypass quiet-hours deferral when opted in and enabled.
4. **Consent Withdrawal & Pause:**
   - `notificationsPaused === true` or `!channel.optedIn || !channel.enabled` immediately cancels queued jobs at execution time and records a `cancelled` delivery attempt.
5. **Worker Concurrency, Lease Recovery & Retries:**
   - `repo.acquireJobLease(jobId, workerId, 45_000, nowIso)` prevents concurrent workers from double-sending the same job; an expired lease allows a replacement worker to recover the job safely.
   - Transient failures transition to `failed_retrying` with exponential backoff (`computeExponentialBackoffSeconds`) up to `maxAttempts`, after which exhausted jobs enter `dead_letter` (manually retryable via `POST /api/workflows/runs`).
6. **Observability (`GET /api/workflows/diagnostics`):**
   - Authenticated via user session or `CRON_SECRET` Bearer token.
   - Returns sanitized aggregate counts (`scheduled`, `retrying`, `dead_letter`, `delivered`, `provider_accepted`, `cancelled`, `not_configured_skipped`, `outboxPending`, `outboxFailed`) with zero PII or credentials exposed.
