# API Conventions & Authentication Contract — ANCHOR

## 1. Base Path & Envelope Format

All backend endpoints reside under `/api/*` using Next.js App Router Route Handlers (TypeScript strict mode) validated by `zod`.

### Success Response
```json
{
  "ok": true,
  "data": { ... }
}
```
- `200 OK` — Standard read, update, lifecycle transition, or bulk operation.
- `201 Created` — Resource creation (`/api/tasks`, `/api/auth/register`, etc.).

### Error Response
```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message without stack traces or internal SQL.",
    "details": []
  }
}
```
- `400` — `VALIDATION_ERROR` / `CONFIRMATION_REQUIRED`
- `401` — `UNAUTHORIZED` / `INVALID_CREDENTIALS` / `INVALID_SIGNATURE`
- `404` — `NOT_FOUND` (returned identically whether record does not exist or belongs to another user, preventing IDOR enumeration)
- `409` — `EMAIL_IN_USE`
- `429` — `RATE_LIMITED` / `AI_RATE_LIMITED`
- `503` — `WEBHOOK_NOT_CONFIGURED` / `CRON_NOT_CONFIGURED`

---

## 2. Authentication & Authorization

- **User Endpoints:** Require either an `Authorization: Bearer <token>` header or an HttpOnly `anchor_session_token` cookie.
  - When `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured, tokens are verified against **Supabase Auth (`auth.getUser`)** and PostgreSQL **RLS (`auth.uid() = owner_id`)** enforces row isolation.
  - When running in local/test harness mode without Supabase credentials, tokens are HMAC-SHA256 signed (`signLocalSessionToken` / `verifyLocalSessionToken`) and `InMemoryBackendRepository` enforces strict `ownerId` isolation.
- **Worker Endpoints (`/api/workflows/tick`):** Require `Authorization: Bearer <CRON_SECRET>` in production.
- **Webhooks (`/api/webhooks/whatsapp`):** Verified via `X-Hub-Signature-256` HMAC-SHA256 using `WHATSAPP_APP_SECRET`.

---

## 3. Query & Lifecycle Conventions

Every core CRUD collection supports:
- `GET /api/{module}?search=...&status=...&lifeAreaId=...&kind=...&includeArchived=true|false`
- `POST /api/{module}` — Validate via Zod schema, enforce `ownerId`, record metadata-only audit event.
- `GET /api/{module}/{id}` — Ownership-checked single read.
- `PATCH /api/{module}/{id}` — Partial update OR `{ "lifecycleAction": "archive" | "restore" }`.
- `DELETE /api/{module}/{id}` — Ownership-checked permanent removal + audit log.
- `POST /api/{module}/bulk` — Batch `{ ids, action: "complete" | "archive" | "restore" | "reschedule" | "delete" }`.

---

## 4. OpenAPI 3.1 Specification

Live machine-readable spec is served at `GET /api/docs` (generated from `src/server/docs/openapi.ts`).
