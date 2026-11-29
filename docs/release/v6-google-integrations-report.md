# ANCHOR V6 — Google Workspace Integrations Completion Report

**Date:** 2026-11-29  
**Overall Status:** Connectors & Registry Verified via Automated Tests; Live Google OAuth Unconfigured Locally  

---

## 1. Delivered Scope

- **Google Service Capability Registry (`src/server/integrations/google/registry.ts`):**
  - Explicit service classification separating `implemented` connectors (`calendar`, `gmail`, `drive`, `docs`, `sheets`, `tasks`) from `deferred` services (`people`, `chat`, `slides`, `maps`, `youtube`, `meet`, `forms`).
  - Wired into `getGoogleIntegrationStatus()` (`src/server/integrations/google/oauth.ts`) as `serviceRegistry`.
- **Least-Privilege OAuth & Token Encryption (`src/server/integrations/google/oauth.ts`, `src/server/security/encryption.ts`):**
  - OAuth 2.0 PKCE + CSRF single-use `pendingState` (`consumeOAuthPendingState`), AES-256-GCM encrypted refresh token storage, and clean disconnect flow.
- **Connector APIs & Confirmation Gates:**
  - Server routes under `/api/integrations/google/{connect,callback,status,disconnect,scopes,calendar,gmail,drive,docs,sheets,tasks}`.
- **Documentation:**
  - `docs/integrations/google-oauth-scopes.md`, `docs/integrations/google-service-capability-matrix.md`, and `docs/decisions/google-api-vs-workspace-mcp.md`.

## 2. Verification Results

- **`tests/backend/google-oauth-and-connectors.test.ts`:** 3/3 passed (unit/integration mocked transport).
- **External Provider Limitation:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_TOKEN_ENCRYPTION_KEY` are not configured in `.env.local` (`googleOAuth: false`), so live Google API round-trips require real credentials in staging/production.
