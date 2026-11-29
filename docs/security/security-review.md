# ANCHOR V9 Security & OWASP ASVS Review

**Date:** 2026-11-29  
**Scope:** Backend APIs, Next.js Runtime Headers, PWA Service Worker, AI Tool & URL Guardrails, Google OAuth & Encryption, Notifications & Webhooks.  

---

## 1. OWASP ASVS Control Verification Summary

| Control Area | Implementation Status | Notes |
| :--- | :--- | :--- |
| **Authentication & Session Hygiene (V2/V3)** | Verified in automated tests | Signed local tokens (dev/in-memory) & Supabase JWT resolution; HttpOnly logout clears `anchor_session_token`; rate limiting on auth routes. |
| **Access Control & Anti-IDOR (V4)** | Verified in automated tests | Every protected route calls `requireAuthSession(req)`; all repository CRUD queries scope by `session.userId`; Postgres RLS policies in migrations `00001_foundation_and_auth.sql`–`00004_gemini_google_and_outbox.sql` align at DB layer (unverified against live Supabase host until env configured). |
| **Input Validation & Injection Defense (V5)** | Verified in automated tests | Strict Zod validation at all route boundaries; prompt-injection patterns neutralized at AI planner/assistant boundaries without triggering side-effect tools. |
| **Cryptography at Rest & Transport (V6)** | Verified in code & unit tests | Google OAuth refresh tokens encrypted with AES-256-GCM (`src/server/security/token-crypto.ts`); PKCE S256 verifier + CSRF pending state consumed once (`consumeOAuthPendingState`). |
| **SSRF Protection (V12)** | Verified in automated tests | `src/server/security/ssrf-guard.ts` rejects `127.0.0.1`, `169.254.169.254`, private RFC1918 subnets (`10.0.0.0/8`, `192.168.0.0/16`, `172.16.0.0/12`), IPv6 loopback/ULA, and non-HTTP(S) schemes before outbound fetch. |
| **HTTP Security Headers & PWA Safety (V14)** | Verified in `next.config.ts` & `public/sw.js` | `next.config.ts` injects `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy`; `public/sw.js` (`anchor-shell-v2`) strictly bypasses `/api/*` from Cache Storage. |
| **Metadata-Only Audit Logging (V7)** | Verified in automated tests | Security audit events exclude raw private notes, task bodies, API keys, and OAuth tokens. |

---

## 2. Residual Risks & Pre-Production Requirements

1. **External CSP / Live Penetration Check:** CSP and security headers are configured in `next.config.ts` and unit-tested against `nextConfig.headers()`, while full production-domain CSP tightening (removing `'unsafe-inline'`/`'unsafe-eval'` if migrating to strict nonce middleware) remains a hardening enhancement.
2. **Distributed Rate Limiter:** Current `src/server/security/rate-limit.ts` is process-memory backed; multi-region production traffic should back rate limits with Redis/Upstash or edge WAF rules.
3. **Production Secret Rotation:** Ensure `CRON_SECRET`, `GOOGLE_TOKEN_ENCRYPTION_KEY`, `WHATSAPP_APP_SECRET`, and `SUPABASE_SERVICE_ROLE_KEY` are provisioned per environment before deployment (never committed to Git).
