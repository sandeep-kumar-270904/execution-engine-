# ANCHOR Production Release Checklist

**Do not mark a release ready for production deployment until every gate below is verified and signed off by an operator.**

---

## 1. Code & Automated Quality Gates

- [ ] `npm run lint` passes with 0 errors.
- [ ] `npm run typecheck` passes with 0 errors.
- [ ] `npm test` passes across all unit, integration, backend, AI eval, and OWASP security suites.
- [ ] `npm run build` succeeds cleanly.
- [ ] `npm audit --omit=dev --audit-level=high` shows zero unmitigated high/critical production vulnerabilities.

## 2. Database & Environment Secrets

- [ ] Production Supabase database provisioned; migrations `00001`–`00004` applied cleanly.
- [ ] RLS cross-user isolation verified against live Supabase Postgres.
- [ ] Mandatory production secrets configured (never committed to Git):
  - `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
  - `CRON_SECRET`
  - `GEMINI_API_KEY` (and model role overrides if customized)
  - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_TOKEN_ENCRYPTION_KEY`
  - `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`
  - `WHATSAPP_CLOUD_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`
  - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`

## 3. Staging Live Verification (Required Before Prod Cutover)

- [ ] `GET /api/health` returns `repositoryMode: "supabase"` and expected `providers` flags.
- [ ] Real Supabase email/password signup, login, logout, and password recovery flow verified.
- [ ] Real Google OAuth PKCE connect, Calendar/Gmail read, confirmed write, and disconnect verified.
- [ ] Live Chromium UI/PWA verification completed across mobile (`390px`) and desktop (`1280px`) viewports with zero console/runtime errors.
- [ ] Rollback target (previous deployment + database snapshot) confirmed before traffic cutover.
