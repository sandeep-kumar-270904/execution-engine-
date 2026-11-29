# Google OAuth Scope Matrix — ANCHOR

Verified against `https://developers.google.com/identity/protocols/oauth2/scopes` on `2026-11-29`.

## Least-Privilege Incremental Scope Design

ANCHOR never requests broad root Workspace scopes by default. Users authenticate into ANCHOR first (via Supabase Auth or local backend session), and separately opt into specific Google Workspace capabilities via incremental OAuth 2.0 + PKCE (`S256`).

| ANCHOR Capability Key | Google API Scope URL | Access Tier | Why Needed | Confirmation Gate Required |
| :--- | :--- | :--- | :--- | :--- |
| `identity_email` | `openid email profile` | Sign-in / Identity | Display connected Google account email in connection status | No |
| `calendar_read` | `https://www.googleapis.com/auth/calendar.readonly` | Sensitive | List upcoming events, check free/busy conflicts for realistic daily capacity | No (read-only) |
| `calendar_write` | `https://www.googleapis.com/auth/calendar.events` | Sensitive | Create or update Focus/Task calendar blocks in Google Calendar | **Yes (`confirm: true`)** |
| `gmail_read` | `https://www.googleapis.com/auth/gmail.readonly` | Restricted | Search messages and extract email-to-task drafts | No (read-only) |
| `gmail_compose` | `https://www.googleapis.com/auth/gmail.compose` | Restricted | Save email reply drafts for Open Loops without sending | **Yes (`confirm: true`)** |
| `gmail_send` | `https://www.googleapis.com/auth/gmail.send` | Restricted | Send confirmed follow-up emails | **Strict (`confirm: true` + recipient check)** |
| `drive_file` | `https://www.googleapis.com/auth/drive.file` | Non-sensitive / App-scoped | Access files created or explicitly opened by ANCHOR | **Yes for mutations** |
| `drive_read` | `https://www.googleapis.com/auth/drive.readonly` | Restricted | Search user-referenced project briefs and study PDFs | No (read-only) |
| `docs_rw` | `https://www.googleapis.com/auth/documents` | Sensitive | Export daily briefs / project checkpoints to Google Docs | **Yes (`confirm: true`)** |
| `sheets_rw` | `https://www.googleapis.com/auth/spreadsheets` | Sensitive | Sync life-admin bills or skill logs to spreadsheets | **Yes (`confirm: true`)** |
| `tasks_rw` | `https://www.googleapis.com/auth/tasks` | Sensitive | Bi-directional Google Tasks list/create/complete sync | **Yes (`confirm: true`)** |

## Token Storage & Revocation

- OAuth refresh tokens are encrypted server-side with **AES-256-GCM** using `GOOGLE_TOKEN_ENCRYPTION_KEY` before persistence in `google_connections.encrypted_refresh_token`.
- PKCE `code_verifier` and signed `state` tokens expire within 10 minutes and are HMAC-bound to the authenticated ANCHOR `ownerId` to stop OAuth CSRF / account-linking fixation attacks.
- `POST /api/integrations/google/disconnect` calls Google's revocation endpoint (when live) and deletes stored encrypted tokens locally.
