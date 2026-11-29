# Component Boundaries — ANCHOR

See [system-context.md](system-context.md) for the architectural diagram. This specification locks module import boundaries:
- `src/domain/**` -> pure TypeScript only; zero imports from `next/*`, `react`, `@supabase/*`, `@google/genai`, or `src/server/*`.
- `src/app/api/**` -> thin HTTP controllers calling `requireAuthSession` + Zod validation + `src/server/modules/*` or `src/server/integrations/*`.
- `src/components/**` and `src/features/**` -> call `src/lib/api/client.ts` or `useAnchor()`, never direct `fetch()` to third-party APIs or raw secrets.
- `src/server/security/**` -> centralized SSRF guard, AES-256-GCM crypto, HMAC signature check, rate limiter, prompt injection sanitizer.
