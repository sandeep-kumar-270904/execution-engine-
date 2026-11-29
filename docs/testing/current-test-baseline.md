# Current Test Baseline — ANCHOR

| Suite File | Coverage Area | Cases | Status |
| :--- | :--- | :---: | :--- |
| `tests/domain.test.ts` | Capacity math, deterministic brain-dump parser, rules, adaptive modes | 5 | Passed |
| `tests/backend/security-and-auth.test.ts` | Unauth 401 rejection, cross-tenant isolation, prompt guard, WhatsApp HMAC | 4 | Passed |
| `tests/backend/crud-lifecycle.test.ts` | Task CRUD lifecycle, postpone/split/duplicate, archive/restore, bulk, intelligence endpoints | 2 | Passed |
| `tests/backend/workflow-notifications.test.ts` | Quiet hours, idempotency, task-complete/opt-out cancellation, backoff, dead-letter | 4 | Passed |
| `tests/backend/intelligence-and-workflows-extended.test.ts` | Recurrence spawn, AI breakdown confirmation, inbox confirm, project revival, DAG job deps | 4 | Passed |
| `tests/backend/gemini-and-ssrf.test.ts` | SSRF blocking, malformed AI JSON guard, Search grounding fallback/citations, multimodal MIME/size, tool allowlist | 4 | Passed |
| `tests/backend/google-oauth-and-connectors.test.ts` | AES-256-GCM crypto/tamper, OAuth CSRF/PKCE, granular scopes, mocked Calendar/Gmail/Drive/Docs/Sheets/Tasks, disconnect | 3 | Passed |
| `tests/backend/outbox-and-cycles.test.ts` | Task dependency cycle rejection, transactional outbox, worker lease contention, Section 50.3 zero-AI/zero-Google workflow | 3 | Passed |

*Note:* V5–V10 adds dedicated `tests/integration/v5-full-journeys.test.ts`, `tests/ai/v7-gemini-eval.test.ts`, `tests/backend/v8-notification-matrix.test.ts`, and `tests/security/v9-owasp-security.test.ts` suites.
