# Feature-to-API & Database Traceability Matrix — ANCHOR

| Module / Capability | Database Tables | API Endpoints | Status |
| :--- | :--- | :--- | :--- |
| **Health & API Docs** | — | `GET /api/health`, `GET /api/docs` | `implemented` + `unit-tested` |
| **Auth, Profile, Export & Account Deletion** | `user_profiles`, `life_areas`, `personal_rules` | `POST /api/auth/{register,login,logout,recover-password}`, `GET /api/auth/session`, `GET/PATCH/DELETE /api/profile`, `GET /api/export` | `implemented` + `integration-tested` |
| **Categories & Tags** | `life_areas`, `custom_tags` | `GET/POST /api/categories/life-areas`, `GET/POST/DELETE /api/categories/tags` | `implemented` + `integration-tested` |
| **Brain Inbox & Draft Confirm** | `inbox_items` | `GET/POST /api/inbox`, `GET/PATCH/DELETE /api/inbox/{id}`, `POST /api/inbox/{id}/confirm` | `implemented` + `integration-tested` |
| **Tasks, Subtasks, Cycles, Recurrence & Bulk** | `tasks`, `outbox_events` | `GET/POST /api/tasks`, `POST /api/tasks/bulk`, `GET/PATCH/DELETE /api/tasks/{id}`, `POST /api/tasks/{id}/lifecycle` | `implemented` + `integration-tested` |
| **Projects & Future-Me Checkpoints** | `projects`, `tasks` | `GET/POST /api/projects`, `GET/PATCH/DELETE /api/projects/{id}`, `POST /api/projects/{id}/lifecycle` | `implemented` + `integration-tested` |
| **Calendar & Time Blocking** | `calendar_blocks` | `GET/POST /api/calendar`, `GET/PATCH/DELETE /api/calendar/{id}`, `POST /api/calendar/bulk` | `implemented` + `integration-tested` |
| **Personal Memory Vault & Recall** | `memory_items`, `memory_embeddings` | `GET/POST /api/memory`, `GET/PATCH/DELETE /api/memory/{id}`, `GET /api/memory-engine/recall` | `implemented` + `integration-tested` |
| **Commitments / Open Loops** | `open_loops` | `GET/POST /api/commitments`, `GET/PATCH/DELETE /api/commitments/{id}` | `implemented` + `integration-tested` |
| **Life Administration & Manual Bills** | `life_admin_items` | `GET/POST /api/life-admin`, `GET/PATCH/DELETE /api/life-admin/{id}` | `implemented` + `integration-tested` |
| **Opportunities** | `opportunities` | `GET/POST /api/opportunities`, `GET/PATCH/DELETE /api/opportunities/{id}` | `implemented` + `integration-tested` |
| **Goals, Routines & Skills** | `goals`, `routines`, `skills` | `GET/POST /api/development/{goals,routines,skills}` (plus `{id}` routes) | `implemented` + `integration-tested` |
| **Focus Sessions** | `focus_sessions`, `inbox_items` | `GET/POST /api/focus` | `implemented` + `integration-tested` |
| **Planning, Priority & Adaptive Engine** | `tasks`, `calendar_blocks`, `user_profiles` | `GET /api/planning/capacity`, `POST /api/planning/schedule`, `POST /api/adaptive/{mode,recovery}` | `implemented` + `unit-tested` |
| **Reviews & Personal Rules** | `reviews`, `personal_rules` | `GET/POST /api/reviews`, `GET/POST /api/rules`, `POST /api/rules/evaluate` | `implemented` + `integration-tested` |
| **Gemini AI, Grounding, URL, Multimodal & Tools** | `ai_conversations`, `ai_usage_events` | `POST /api/ai/{organize,breakdown,assist,research,url-extract,multimodal,tools/execute}`, `GET /api/ai/usage`, `GET/POST /api/ai/conversations` | `implemented` + `unit-tested` (`GEMINI_API_KEY` optional/fallback) |
| **Google OAuth & Workspace Connectors** | `google_connections`, `google_sync_cursors` | `/api/integrations/google/{connect,callback,status,disconnect,scopes,calendar,gmail,drive,docs,sheets,tasks}` | `implemented` + `unit-tested` (`GOOGLE_CLIENT_*` not configured) |
| **Durable Workflow Engine & Outbox** | `workflow_runs`, `notification_jobs`, `outbox_events` | `POST /api/workflows/tick`, `GET/POST /api/workflows/runs` | `implemented` + `unit-tested` |
| **Notifications & Webhooks** | `notification_channels`, `consent_records`, `push_subscriptions`, `notifications`, `notification_attempts` | `/api/notifications*`, `GET/POST /api/webhooks/whatsapp` | `implemented` + `unit-tested` |
| **Security & Audit** | `audit_events` | `GET /api/security/audit` | `implemented` + `unit-tested` |
