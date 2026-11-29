# Integrations, Credentials & Official Documentation Verification — ANCHOR

> **Documentation Verification Policy:** Before implementing or modifying any external provider integration, official SDK/API behavior is verified against current official documentation and recorded below. No fake credentials are ever stored in the repository.

## 1. Current Provider Readiness (Workspace State)

- `.env.local` is not configured in this workspace; therefore all external providers operate in `not_configured` / deterministic local mock fallback mode during backend verification, and connector endpoints fail cleanly with `NOT_CONFIGURED` or `PERMISSION_NEEDED`.
- All integration modules accept injected/mocked transport adapters so unit and API contract tests execute deterministically without live credentials or outbound network calls.

---

## 2. Official Documentation Sources Verified (`2026-11-29`)

| Provider | What Was Verified | Official Reference | Date Checked |
| :--- | :--- | :--- | :--- |
| **Google Gen AI SDK (`@google/genai`)** | Client initialization (`new GoogleGenAI({})`), `ai.models.generateContent`, model selection (`gemini-2.5-flash`), Google Search grounding (`tools: [{ googleSearch: {} }]`) + `groundingMetadata` citations, URL Context (`{ urlContext: {} }` / `{ type: "url_context" }`), and Function Calling declarations | `https://ai.google.dev/gemini-api/docs` (via Vertex AI / Google AI docs search) | `2026-11-29` |
| **Google Identity OAuth 2.0** | Web server flow with PKCE (`code_verifier`, `S256` `code_challenge`), `/o/oauth2/v2/auth` parameters (`access_type=offline`, `prompt=consent`, `include_granted_scopes=true`), token exchange (`/token`), token revocation | `https://developers.google.com/identity/protocols/oauth2/web-server` | `2026-11-29` |
| **Google Workspace Scopes** | Minimum least-privilege scopes: Calendar (`calendar.readonly`, `calendar.events`), Gmail (`gmail.readonly`, `gmail.compose`, `gmail.send`), Drive (`drive.file`, `drive.readonly`), Docs (`documents`), Sheets (`spreadsheets`), Tasks (`tasks`) | `https://developers.google.com/identity/protocols/oauth2/scopes` | `2026-11-29` |
| **Meta WhatsApp Business Platform Cloud API** | `GET` webhook verification (`hub.mode=subscribe`, `hub.verify_token`, echo `hub.challenge`), `POST` event receiver HMAC `X-Hub-Signature-256` (`sha256=<hex>` computed over raw request body bytes using App Secret) | `https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks` | `2026-11-29` |

---

## 3. Environment Variables & Cost/Risk Matrix

| Service | Server Env Vars Required | Public Exposure Risk | Cost / Quota Safeguards |
| :--- | :--- | :--- | :--- |
| **Supabase (Auth + PostgreSQL)** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Service role must stay strictly server-only; RLS enforced on every user table | Connection pooling + indexed `owner_id` queries |
| **Google Gemini API** | `GEMINI_API_KEY`, `GEMINI_FAST_MODEL`, `GEMINI_REASONING_MODEL`, `GEMINI_MULTIMODAL_MODEL`, `GEMINI_EMBEDDING_MODEL` | `GEMINI_API_KEY` server-only | Per-user token metering (`ai_usage_events`), strict rate limits, role-based routing |
| **Google OAuth & Workspace** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_TOKEN_ENCRYPTION_KEY` | Client secret & encrypted refresh tokens strictly server-only (AES-256-GCM) | Incremental consent; Calendar/Gmail/Drive/Docs/Sheets/Tasks only requested when enabled |
| **Email (Resend)** | `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS` | Server-only | Frequency caps + quiet hours |
| **Web Push (VAPID)** | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Only `VAPID_PUBLIC_KEY` shared with browser push subscription | Quiet hours & user channel consent |
| **WhatsApp Cloud API** | `WHATSAPP_CLOUD_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_TEMPLATE_NAME` | All secrets server-only; webhook verifies `X-Hub-Signature-256` over raw bytes | Explicit opt-in consent record + utility template gating |
| **SMS (Optional)** | `SMS_PROVIDER_WEBHOOK_URL`, `SMS_PROVIDER_API_KEY`, `SMS_SENDER_ID` | Server-only | Regional DLT/sender registration required before live enablement |
