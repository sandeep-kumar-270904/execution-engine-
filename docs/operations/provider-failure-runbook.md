# ANCHOR External Provider Failure Runbook

**Covers:** Supabase, Gemini API, Google Workspace OAuth/Connectors, Resend Email, Meta WhatsApp Cloud API, Web Push VAPID.

---

## 1. Triage Entry Point

Query `GET /api/health` to verify `repositoryMode` (`in_memory` vs `supabase`) and boolean `providers` flags:
- `supabase`, `supabaseAdmin`
- `gemini`
- `googleOAuth`
- `email`
- `whatsapp`
- `webPush`
- `sms`

## 2. Per-Provider Degradation & Actions

| Provider | Expected Graceful Behavior When Unavailable | Immediate Operator Action |
| :--- | :--- | :--- |
| **Gemini (`GEMINI_API_KEY` missing or quota `429`/5xx)** | AI endpoints fall back deterministically (`mode: "fallback"`), metered cleanly in `GET /api/ai/usage`. No fabricated external claims. | Verify key validity/quota in Google AI Studio or GCP; check rate-limit spikes; monitor fallback ratio. |
| **Google Workspace (`GOOGLE_CLIENT_*`, `GOOGLE_TOKEN_ENCRYPTION_KEY`)** | `/api/integrations/google/status` reports `configured: false`; core ANCHOR tasks/calendar continue locally. | Verify redirect URI exact match, OAuth consent scopes (`google-oauth-scopes.md`), and 32-byte AES-GCM key integrity. Never log refresh tokens. |
| **Email (Resend) / WhatsApp / Web Push** | Dispatches return `not_configured_skipped` (`not_configured`) or `transient_error` -> retry with exponential backoff -> `dead_letter`. In-app delivery continues unaffected. | Confirm provider status page, DNS/DKIM (Resend), token expiration (Meta), or VAPID key match; then retry eligible dead-letter jobs. |
| **Supabase DB / Auth** | Production deployments require `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. | Check Supabase incident status & connection pool; verify RLS policies (`00001`–`00004` migrations) were applied intact. |
