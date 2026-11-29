# ANCHOR Security & Availability Incident Response Runbook

---

## 1. Severity Classification

- **SEV-1 (Critical):** Suspected unauthorized cross-user data access (IDOR / RLS bypass), secret/credential leak (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_TOKEN_ENCRYPTION_KEY`), or forged webhook acceptance.
- **SEV-2 (High):** Prolonged worker outage (>30m stalled reminders), database connectivity loss, or widespread auth failures.
- **SEV-3 (Moderate):** Single third-party provider outage (`email`/`whatsapp`/`gemini`) with graceful local fallback active.

## 2. Immediate Containment Checklist (SEV-1)

1. **Isolate & Rotate Secrets Immediately:**
   - Rotate `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `WHATSAPP_APP_SECRET`, `GOOGLE_CLIENT_SECRET`, `GEMINI_API_KEY` as affected.
   - If `GOOGLE_TOKEN_ENCRYPTION_KEY` is exposed, revoke all Google OAuth grants in Google Cloud Console and purge `google_connections` rows requiring clean user re-consent.
2. **Pause External Automation:**
   - Temporarily halt `/api/workflows/tick` cron and verify `WHATSAPP_APP_SECRET` signature enforcement.
3. **Preserve Evidence Without Reading Private Content:**
   - Inspect metadata-only logs (`GET /api/security/audit`, server request IDs via `x-request-id`) without dumping raw private notes/diary entries into plaintext tickets.
4. **Verify Fix & Regression Test:**
   - Add regression coverage to `tests/security/v9-owasp-security.test.ts` before re-enabling traffic.
