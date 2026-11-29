# Notification & Multi-Channel Delivery Architecture — ANCHOR

## 1. Core Requirement

Deadlines and critical reminders **must** reach the user even when the web app is closed, subject to channel setup, explicit user consent, device permissions, and provider rules.

---

## 2. Channels & Operational Constraints

| Channel | Implementation Standard | Phase 1 Status | Phase 4 Production Constraints |
| :--- | :--- | :--- | :--- |
| **In-App Center** | Persistent DB feed + unread state + quick actions | Interactive Mock | Always available when signed in |
| **Browser / PWA Push** | Service Worker + Web Push API (VAPID) | UI + Permission Preview | Requires explicit user action before prompt; OS/browser sleep policies affect delivery |
| **Email** | Server-side Transactional Email Provider (e.g., Resend / Postmark) | UI + Mock Test Mode | Verified sender domain, confirmed user email, separates personal reminders from marketing |
| **WhatsApp** | **Official WhatsApp Business Platform Cloud API** or approved BSP only | UI + Consent Preview (`Not Configured`) | Requires Meta Business account, registered phone number, pre-approved message templates for business-initiated notifications, explicit opt-in & instant opt-out. Never uses unofficial Web automation. |
| **SMS (Optional)** | Regional-compliant SMS provider | UI + Architecture Ready (`Not Configured`) | Subject to country-specific DLT/sender registration (especially India) and per-message cost |

---

## 3. Durable Reminder Workflow (10-Step Lifecycle)

```text
[Task/Event Saved with Reminder]
  → 1. Compute UTC trigger timestamps from user timezone + offsets
  → 2. Persist `notification_job` with unique `idempotency_key` (e.g., `task:{id}:offset:{-24h}:v{version}`)
  → 3. Durable scheduler enqueues job when `scheduled_for <= now()`
  → 4. Worker reloads authoritative task, user preferences, quiet hours & consent record
  → 5. Guard check: Is task still active? Did due date change? Is channel still opted-in? Are we in quiet hours?
       - If completed/cancelled/rescheduled → mark job `cancelled`
       - If in quiet hours (unless critical override) → defer to quiet-hours end
  → 6. Create `notification_attempt` row (`status = queued`)
  → 7. Call provider adapter with idempotency key
  → 8. Record `provider_accepted` (HTTP 2xx / message ID) vs. `delivered` (only when webhook confirms!)
  → 9. On transient error → exponential backoff retry; on permanent error → `dead_letter` + surface safe alert in UI
  → 10. Link reminder back to source record + explain "Why this reminder was sent"
```

---

## 4. User Controls & Consent Governance

- **Explicit Opt-In:** External channels (Email, WhatsApp, SMS) require explicit opt-in storing `consent_timestamp`, `source`, and `scope`.
- **Instant Opt-Out:** Single toggle or `STOP` keyword immediately revokes consent and cancels pending jobs on that channel.
- **Quiet Hours & Frequency Caps:** Configurable start/end time in user's local timezone + max notifications per day cap to avoid alert fatigue.
- **Truthful Status Reporting:** UI and logs strictly separate `Mock`, `Not Configured`, `Scheduled`, `Provider Accepted`, `Delivered (Webhook Confirmed)`, and `Failed`.
