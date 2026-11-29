# ANCHOR V9 Threat Model

**Product:** ANCHOR — Hybrid Personal Life Operating System  
**Architecture:** Next.js App Router Modular Monolith + Supabase Postgres (RLS) + Durable Worker + Gemini & Google Workspace Connectors  
**Date:** 2026-11-29  

---

## 1. Assets & Trust Boundaries

1. **Primary User Assets:** Personal tasks, projects, reflections, diary/memory vault notes, commitments, financial bills, focus logs, personal rules, and review summaries.
2. **High-Sensitivity Secrets:** `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_TOKEN_ENCRYPTION_KEY` (AES-256-GCM 32-byte key), `CRON_SECRET`, `RESEND_API_KEY`, `WHATSAPP_APP_SECRET`, `WHATSAPP_CLOUD_API_TOKEN`, `VAPID_PRIVATE_KEY`, plus per-user encrypted Google OAuth refresh tokens.
3. **Trust Boundaries:**
   - **Browser Client <-> Next.js API Routes:** Authenticated via HttpOnly cookie (`anchor_session_token`) or Bearer token; all mutations validated with Zod schemas and scoped to server-resolved `session.userId`.
   - **Next.js API <-> External AI/URL Targets:** Prompts & external URLs can carry untrusted/injected text or private-IP SSRF payloads.
   - **Worker Cron (`vercel.json` / `/api/workflows/tick`) <-> Repository:** Protected by `CRON_SECRET`; enforces worker leases (`acquireJobLease`) and re-verifies source state & consent before dispatch.
   - **Inbound Webhooks (`/api/webhooks/whatsapp`) <-> Delivery Pipeline:** Untrusted HTTP senders verified via HMAC-SHA256 (`x-hub-signature-256`) using constant-time comparison (`crypto.timingSafeEqual`).

---

## 2. STRIDE Analysis & Mitigations

| Threat Category | Attack Scenario | Existing Control / V9 Hardening | Verification |
| :--- | :--- | :--- | :--- |
| **Spoofing** | Forged session cookie or spoofed cron/webhook call | HMAC-SHA256 signed local tokens / Supabase Auth verification; `CRON_SECRET` Bearer check; Meta `x-hub-signature-256` `timingSafeEqual` check | `tests/security/v9-owasp-security.test.ts` |
| **Tampering** | Body manipulation on signed webhooks; AI tool argument injection (`ownerId` override); cross-user IDOR | Signature computed over raw request body; AI tool execution binds server `session.userId` exclusively; repository & RLS filter every lookup/mutation by `ownerId` | `v9-owasp-security.test.ts`, `v7-gemini-eval.test.ts` |
| **Repudiation** | Unattributed destructive actions or external tool calls | Metadata-only `AuditEventEntity` records actor (`user`, `system_rule`, `workflow_worker`, `ai_confirmed`), `safetyTier`, `actionName`, `targetType`, `outcome` | `/api/security/audit` + audit sanitization tests |
| **Information Disclosure** | Clickjacking, MIME sniffing, Service Worker caching `/api/*`, SSRF to localhost/cloud metadata, secret leakage in audit logs or diagnostics | `next.config.ts` sets CSP (`frame-ancestors 'none'`), `X-Frame-Options: DENY`, `nosniff`, strict `Referrer-Policy`; `public/sw.js` (`anchor-shell-v2`) excludes `/api/*`; `ssrf-guard.ts` blocks loopback/RFC1918/link-local/non-HTTP(S); `GET /api/workflows/diagnostics` omits PII | `v9-owasp-security.test.ts` |
| **Denial of Service** | AI / URL extraction flooding or retry storms | Per-user sliding window `checkRateLimit` on `/api/ai/*`, `/api/auth/*`, and exponential backoff + `maxAttempts` dead-lettering in `workflow-engine.ts` | `rate-limit.ts`, `v8-notification-matrix.test.ts` |
| **Elevation of Privilege** | Prompt injection forcing AI assistant to delete/complete tasks or send emails without consent | Two-step confirmation gate (`confirm: true` required for `tier_2_reversible`+ writes), allowlisted Zod tool registry, Google scope minimization | `v7-gemini-eval.test.ts`, `tool-registry.ts` |
