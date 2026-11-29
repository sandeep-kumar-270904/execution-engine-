# System Context & Component Boundaries — ANCHOR

## System Context Diagram

```mermaid
flowchart TB
    User["User (Web Browser / Installed PWA)"]
    Vercel["Next.js 16 App Router + API Routes (Modular Monolith)"]
    Cron["Scheduler Trigger (vercel.json cron / POST /api/workflows/tick)"]
    Supabase["Supabase (PostgreSQL + Auth + RLS Policies)"]
    Gemini["Google Gemini API (@google/genai, server-only)"]
    GoogleWS["Google Workspace APIs (Calendar, Gmail, Drive, Docs, Sheets, Tasks)"]
    Notif["Notification Channels (Resend Email, Meta WhatsApp Cloud API, Web Push VAPID, Regional SMS)"]

    User -->|"HTTPS + HttpOnly Cookie / Session"| Vercel
    Cron -->|"Bearer CRON_SECRET"| Vercel
    Vercel -->|"Parameterized SQL / Service Role + RLS"| Supabase
    Vercel -->|"GEMINI_API_KEY (server-only)"| Gemini
    Vercel -->|"AES-GCM Encrypted OAuth Refresh Tokens"| GoogleWS
    Vercel -->|"Idempotent Channel Dispatchers"| Notif
    Notif -->|"Signed HMAC Webhooks (POST /api/webhooks/whatsapp)"| Vercel
```

## Module Boundaries (`src/`)

1. **Presentation (`src/app/**/page.tsx`, `src/components/`, `src/features/`):** UI rendering, local transient state, form input collection, confirmation dialogs. No direct DB, Gemini SDK, or Google OAuth secrets.
2. **Client API & State (`src/lib/api/client.ts`, `src/services/state/AnchorProvider.tsx`):** Single HTTP/JSON client with normalized errors (`ApiClientError`), correlation `x-request-id`, and React Query server state.
3. **API & Validation (`src/app/api/**`, `src/server/validation/schemas.ts`, `src/server/http/`):** Auth extraction (`requireAuthSession`), Zod boundary validation, rate limiting, structured `{ ok, data | error }` responses.
4. **Domain Logic (`src/domain/*.ts`, `src/server/modules/planning/`):** Pure business rules — capacity math, adaptive modes, personal rule engine, task dependency cycle detection (`dependency-graph.ts`).
5. **Security (`src/server/security/`):** SSRF IP/hostname guard (`ssrf-guard.ts`), AES-256-GCM token encryption & PKCE (`token-crypto.ts`), prompt injection delimiter/sanitizer (`prompt-guard.ts`), HMAC verification (`hmac.ts`), rate limiting (`rate-limit.ts`).
6. **AI & Agent (`src/server/integrations/gemini/`, `src/server/modules/ai/`):** Role-based model routing, schema-validated extractions, allowlisted tools (`ANCHOR_AI_TOOLS`) with server-derived `ownerId` and confirmation gating.
7. **Google Integrations (`src/server/integrations/google/`):** Least-privilege scope matrix, capability registry, PKCE OAuth lifecycle, typed Workspace adapters.
8. **Durable Workflow & Notifications (`src/server/modules/workflow/`, `src/server/modules/notifications/`):** Transactional `outbox_events`, leased `notification_jobs`, `dependsOnJobId` ordering, quiet hours, exponential backoff, dead-letter recovery, channel adapters.
9. **Persistence (`src/server/db/`):** Dual driver behind `IBackendRepository` (`SupabaseBackendRepository` + `InMemoryBackendRepository` parity).
