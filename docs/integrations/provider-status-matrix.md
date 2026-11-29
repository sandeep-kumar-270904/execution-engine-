# Current Test Baseline & Status Matrix — ANCHOR

> Verified Baseline (`2026-11-29` pre-V5–V10 hardening): `typecheck` (0 errors), `lint` (0 errors/warnings), `vitest` (8 files / 29 tests passed), `next build` (97 pages/routes compiled).

| Provider / Channel | Config Env Vars | Implementation Status | Local Test Mode | Live Verification Status |
| :--- | :--- | :--- | :--- | :--- |
| **PostgreSQL / Supabase Auth** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | `implemented` (Migrations `00001`–`00004` + `SupabaseBackendRepository`) | `InMemoryBackendRepository` parity | `not-configured` (awaiting `.env.local`) |
| **Gemini API (`@google/genai`)** | `GEMINI_API_KEY`, `GEMINI_FAST_MODEL`, `GEMINI_REASONING_MODEL`, `GEMINI_MULTIMODAL_MODEL`, `GEMINI_EMBEDDING_MODEL` | `implemented` (Organize, Breakdown, Assist, Research, URL Extract, Multimodal, Tools) | Deterministic fallback + mocked transport tests | `not-configured` (`GEMINI_API_KEY` missing in `.env.local`) |
| **Google OAuth & Workspace** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_TOKEN_ENCRYPTION_KEY` | `implemented` for Calendar, Gmail, Drive, Docs, Sheets, Tasks (`People/Chat/Slides/Maps/YouTube` `deferred`) | PKCE + AES-GCM + mock HTTP transport tests | `not-configured` (awaiting Google OAuth app credentials) |
| **Email (Resend)** | `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS` | `implemented` | Adapter unit tests (`not_configured_skipped`) | `not-configured` |
| **WhatsApp Business Cloud API** | `WHATSAPP_CLOUD_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_TEMPLATE_NAME` | `implemented` + HMAC `X-Hub-Signature-256` webhook + `STOP` opt-out | Signed webhook & adapter unit tests | `not-configured` |
| **Web Push (VAPID)** | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | `implemented` (`web-push` + `/api/notifications/push-subscribe`) | Subscription & guard unit tests | `not-configured` |
| **Regional SMS** | `SMS_PROVIDER_WEBHOOK_URL`, `SMS_PROVIDER_API_KEY`, `SMS_SENDER_ID` | `implemented` generic webhook adapter | Guard unit tests | `not-configured` (requires regional DLT before live use) |
