# ADR: Direct Official Google REST APIs vs. Google Workspace Remote MCP Servers

- **Status:** Accepted (`2026-11-29`)
- **Context:** V6 Sec 4.14 evaluates Google Workspace official remote MCP servers alongside direct Google API REST/OAuth integrations.
- **Decision:** Keep **direct server-side Google OAuth 2.0 PKCE + typed REST adapters** (`src/server/integrations/google/{oauth,adapters,registry}.ts`) as the primary execution path for Gmail, Calendar, Drive, Docs, Sheets, and Tasks in ANCHOR v1.x. Allow future optional Workspace MCP server bridging strictly behind ANCHOR's backend tool confirmation gate (`ANCHOR_AI_TOOLS`) if multi-step Workspace orchestration demands it.
- **Rationale:**
  1. Direct per-user server-side REST calls enforce deterministic incremental OAuth scopes, AES-256-GCM encrypted refresh tokens, request-level confirmation gates, idempotency keys, and sync cursor persistence (`google_sync_cursors`).
  2. Tokens stay strictly inside the backend boundary and are never passed to Gemini prompts or model contexts.
  3. Zero extra runtime MCP gateway infrastructure is needed while preserving clean adapter interfaces that can call MCP in a later release.
