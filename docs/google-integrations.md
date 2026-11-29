# Google Workspace Integrations Architecture — ANCHOR

## 1. Separation from Primary Auth

Connecting Google Workspace APIs (`Calendar`, `Gmail`, `Drive`, `Docs`, `Sheets`, `Tasks`) is completely decoupled from ANCHOR primary account login:
- Unauthenticated requests to `/api/integrations/google/*` fail with `401 Unauthorized`.
- `GET /api/integrations/google/connect` issues an OAuth 2.0 authorization URL using PKCE (`S256`), signed `state` (bound to `ownerId` + requested capability keys), `access_type=offline`, `include_granted_scopes=true`, and `prompt=consent`.
- When `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are absent, endpoints return deterministic `NOT_CONFIGURED` responses (and unit tests verify full OAuth callback, scope enforcement, and API connectors via injected mock transport adapters).

---

## 2. Connector Services & Endpoints

| Connector | Endpoint | Supported Operations | Sync / Safety Behavior |
| :--- | :--- | :--- | :--- |
| **OAuth Lifecycle** | `/api/integrations/google/connect`, `/callback`, `/status`, `/disconnect`, `/scopes` | Initiate PKCE OAuth, handle callback & AES-GCM encryption, inspect connected scopes, disconnect/revoke | Verifies HMAC `state` + `ownerId` match; checks granted scopes before connector calls |
| **Google Calendar** | `GET / POST /api/integrations/google/calendar` | List events, conflict-check against local blocks, create confirmed event (`confirm: true`) | Respects `calendar_read` vs `calendar_write`; returns preview diff when `confirm !== true` |
| **Gmail** | `GET / POST /api/integrations/google/gmail` | Search inbox snippets, convert email message into structured ANCHOR Task Draft, create draft or send confirmed follow-up | Strips HTML/untrusted bodies; blocks `send` without `gmail_send` + `confirm: true` |
| **Google Drive** | `GET / POST /api/integrations/google/drive` | Search Drive files (`q`) or inspect metadata / attach reference to Memory/Project | Enforces `drive_read` or `drive_file` |
| **Google Docs** | `GET / POST /api/integrations/google/docs` | Read doc structure or export ANCHOR project/review snapshot to a new Google Doc | Write requires `docs_rw` + `confirm: true` |
| **Google Sheets** | `GET / POST /api/integrations/google/sheets` | Read range or export/append Life Admin bills / habit log rows | Write requires `sheets_rw` + `confirm: true` |
| **Google Tasks** | `GET / POST /api/integrations/google/tasks` | List Google Tasks, push ANCHOR task to Google Tasks, or import to ANCHOR inbox | Updates `google_sync_cursors` (`tasks`) on sync |

## 3. Sync Cursors (`google_sync_cursors`)

Each provider (`calendar`, `gmail`, `drive`, `tasks`) stores `sync_token` / `history_id` / `page_token` per `owner_id` so background sync ticks perform incremental delta pulls instead of re-scanning entire mailboxes or calendars.
