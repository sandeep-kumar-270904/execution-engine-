# Security, Privacy & Trust Architecture — ANCHOR

## 1. Foundational Trust Model

ANCHOR holds deeply personal information: goals, worries, commitments, deadlines, career opportunities, and decisions. Privacy and user agency are architectural invariants, not afterthoughts.

---

## 2. Security Controls (Enforced Across Phases)

1. **Authentication & Authorization (Phase 2+):**
   - Server-verified session validation on every API route, Server Action, and AI tool invocation.
   - Mandatory **Row-Level Security (RLS)** on every PostgreSQL table (`auth.uid() = owner_id`).
   - Integration tests explicitly verifying cross-user isolation (User A cannot read/mutate User B records).
2. **Secrets & Provider Isolation:**
   - Gemini API keys, email provider keys, WhatsApp Business tokens, SMS credentials, VAPID private keys, and OAuth client secrets reside strictly server-side (`server-only` / worker env). Never exposed to client bundles.
3. **Input, Webhook & Injection Defense:**
   - All request payloads and AI outputs validated with strict `zod` schemas.
   - External webhooks (WhatsApp, Email delivery events) verified via cryptographic HMAC signatures + timestamp replay checks.
   - **Prompt Injection Defense:** Imported/pasted job descriptions, emails, or web URLs are treated as **untrusted data**, wrapped in data delimiters, and never permitted to override system instructions or trigger Tier 3/4 tools autonomously.
4. **Sensitive Data Prohibition:**
   - ANCHOR **must never** store passwords, bank account credentials, payment card numbers, CVVs, or government identity numbers (e.g., Aadhaar, SSN, passport numbers). Life Admin tracks renewal dates/names only.
5. **Safe Logging & Error Handling:**
   - Audit logs record action metadata (`actor`, `action_type`, `target_id`, `timestamp`, `outcome`) without logging raw private journal text or message bodies.
   - User-facing error states hide stack traces, SQL errors, and internal identifiers.

---

## 3. Privacy & User Agency Controls

- **Private by Default:** Zero public profiles, zero social feeds, zero ad tracking, zero cross-user model training.
- **AI Transparency & Fallback:** Users see clearly what data is sent to AI providers (in Phase 3), can distinguish `user-entered` vs `extracted` vs `AI-suggested` fields, and can disable AI features while keeping all core execution features functional.
- **Consent Provenance:** External notification channels and future OAuth integrations record opt-in timestamp and scope, with one-click revocation.
- **Data Portability & Deletion:** User-accessible JSON export of all personal records and verifiable account/data deletion flow (implemented as interactive mock export/confirm in Phase 1, full cascade purge in Phase 2).
