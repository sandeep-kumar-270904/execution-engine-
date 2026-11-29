# ANCHOR Notification Operations Runbook

**Owner:** Platform / On-Call Engineering  
**Related Endpoints:** `POST /api/workflows/tick`, `GET /api/workflows/runs`, `POST /api/workflows/runs`, `GET /api/workflows/diagnostics`, `POST /api/webhooks/whatsapp`

---

## 1. Routine Health Verification

1. Check worker & queue health without exposing user data:
   - Authenticated user scope: `GET /api/workflows/diagnostics` with session cookie/Bearer token.
   - Worker/cron scope: `GET /api/workflows/diagnostics` with `Authorization: Bearer $CRON_SECRET`.
2. Key indicators to inspect:
   - `dead_letter`: Non-zero indicates permanently failed or unconfigured channel dispatches.
   - `retrying`: Jobs waiting for exponential backoff (`30s -> 60s -> 120s -> ...` capped at `3600s`).
   - `outboxPending` / `outboxFailed`: Outbox backlog indicates stalled tick execution or repository errors.

## 2. Manual Worker Tick Execution

- Trigger a cron tick against the deployed endpoint:
  ```bash
  curl -X POST "$APP_URL/api/workflows/tick" -H "Authorization: Bearer $CRON_SECRET"
  ```
- Inspect summary counts: `processed`, `delivered`, `providerAccepted`, `deferredQuietHours`, `leaseSkipped`, `retrying`, `deadLettered`, `notConfiguredSkipped`.

## 3. Recovering Dead-Letter Jobs

1. Identify root cause (`lastError` via `GET /api/workflows/runs` or inspect env readiness at `GET /api/health`):
   - If `not_configured_skipped`: Provision missing provider credentials (`RESEND_API_KEY` + `EMAIL_FROM_ADDRESS`, `WHATSAPP_*`, or `VAPID_*`) and restart deployment before retrying.
   - If upstream outage resolved: Re-queue via `POST /api/workflows/runs` with `{ "jobId": "<job-id>" }`.

## 4. Emergency Notification Pause / Opt-Out Handling

- Users can pause all reminders via `PATCH /api/profile` (`{ "notificationsPaused": true }`) or opt out per channel via `PATCH /api/notifications/preferences`.
- Inbound WhatsApp `STOP` webhooks require valid `WHATSAPP_APP_SECRET` HMAC signature on `/api/webhooks/whatsapp`. Never bypass signature verification.
