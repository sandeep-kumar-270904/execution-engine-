# Key User Flows — ANCHOR (V4)

1. **Auth & Optional Onboarding (`/auth` -> `/onboarding` -> `/today`)**
   - User signs up or logs in via `/api/auth/register` or `/api/auth/login` (HTTP-only cookie + session verification via `GET /api/auth/session`).
   - Onboarding is concise and skippable: Display Name, Timezone, Working Hours (`workStartHour`/`workEndHour`), Editable Life Areas (`POST /api/categories/life-areas`), Optional Reminder Channel overview, Optional Google OAuth info.
2. **Universal Capture & AI Draft Review (`+ Add` / `/inbox`)**
   - User captures rough thought -> `POST /api/inbox`. Always succeeds offline/without AI.
   - If Gemini is enabled, user optionally triggers Organize (`POST /api/ai/organize`), reviews each extracted candidate with source provenance, edits/skips items, and clicks Confirm (`POST /api/inbox/{id}/confirm`) to persist into real Tasks/Notes/Open Loops.
   - URL extraction (`POST /api/ai/url-extract`) and File/Image/PDF capture (`POST /api/ai/multimodal`) produce editable confirmation drafts before creating records.
3. **Manual Task Creation & Lifecycle (`+ Add` -> `/tasks` -> `/tasks/[id]`)**
   - Quick Create requires only `title`; Full Create exposes `dueDate` (hard deadline), `plannedDate`/`plannedTime` (work intention), `reminderOffsets` (notification timing), `estimatedMinutes`, `priority`, `projectId`, `lifeAreaId`, `subtasks`, and `dependsOnIds` (cycle-validated by backend).
   - Lifecycle actions (`POST /api/tasks/{id}/lifecycle`): Complete (spawns recurring next occurrence), Postpone (asks `reason` & `newPlannedDate` while keeping hard `dueDate` explicit), Split into subtasks, Duplicate, Archive/Restore, Delete.
4. **Project Workspace & Future-Me Checkpoint (`/projects/[id]`)**
   - Manage Milestones, Blockers, Linked Tasks, Resources & Future-Me Checkpoint (`POST /api/projects/{id}/lifecycle`). Returning to the project displays "Pick up where you left off".
5. **Calendar & Realistic Time Reality (`/calendar`)**
   - Distinct visual badges + icons for Events, Hard Deadlines, Planned Work Sessions, and Google Calendar events (when authorized). Shows working-hour capacity warning when planned minutes exceed available minutes.
6. **Focus & Distraction Parking Lot (`/focus`)**
   - Pre-start -> calm tabular-nums timer (Pause/Resume/End) -> 1-line Distraction input -> Finish Session logs `POST /api/focus`, auto-parking distractions into Brain Inbox (`sourceType: "distraction"`) without forcing automatic task conversion.
7. **Gemini Assistant & Confirmation Gate (`Ask ANCHOR` / `Cmd+K`)**
   - Reads context via `POST /api/ai/assist` / `POST /api/ai/research` (preserving Search grounding URLs when available). Tool executions call `POST /api/ai/tools/execute` first with `confirm: false` (preview card) -> only mutates state on explicit user Confirm (`confirm: true`).
8. **Google Workspace Connection (`/settings/integrations`)**
   - Shows truthful connection & granted scope state via `GET /api/integrations/google/status`. Explains exact scopes before launching PKCE OAuth (`POST /api/integrations/google/connect`). Supports read + preview-then-confirm write flows for Calendar, Gmail, Drive, Docs, Sheets, and Google Tasks; supports Disconnect/Revoke (`POST /api/integrations/google/disconnect`).
9. **Notifications & Adaptive Recovery (`/notifications`, `/settings/notifications`, `/recovery`)**
   - Notification Center (`GET /api/notifications`, `PATCH /api/notifications/{id}`), Delivery Attempt log (`GET /api/notifications/attempts`), Channel consent & quiet hours (`GET/PATCH /api/notifications/preferences`), Custom Reminders (`POST /api/notifications`), and Recovery Minimum Viable Day (`POST /api/adaptive/recovery`).
