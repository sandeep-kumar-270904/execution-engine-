# Google OAuth Scopes — ANCHOR Least-Privilege Consent Catalog

Verified against `https://developers.google.com/identity/protocols/oauth2/scopes` (`2026-11-29`).

| Capability Key | Scope | Sensitivity | Consent Screen & App Verification Impact |
| :--- | :--- | :--- | :--- |
| `identity_email` | `openid email profile` | Standard | Minimal basic profile/email display |
| `calendar_read` | `https://www.googleapis.com/auth/calendar.readonly` | Sensitive | Requires Google OAuth Consent verification for public release |
| `calendar_write` | `https://www.googleapis.com/auth/calendar.events` | Sensitive | Requires verification; requested only if user enables write |
| `gmail_read` | `https://www.googleapis.com/auth/gmail.readonly` | **Restricted** | Requires Restricted-Scope verification + CASA assessment if public |
| `gmail_compose` | `https://www.googleapis.com/auth/gmail.compose` | **Restricted** | Requested only on draft save opt-in |
| `gmail_send` | `https://www.googleapis.com/auth/gmail.send` | **Restricted** | Requested separately from read; strict send confirmation |
| `drive_file` | `https://www.googleapis.com/auth/drive.file` | Non-Sensitive | App-created/opened files only |
| `drive_read` | `https://www.googleapis.com/auth/drive.readonly` | **Restricted** | Restricted scope; alternative is `drive.file` |
| `docs_rw` | `https://www.googleapis.com/auth/documents` | Sensitive | Export review/project snapshots |
| `sheets_rw` | `https://www.googleapis.com/auth/spreadsheets` | Sensitive | Append approved tracker rows |
| `tasks_rw` | `https://www.googleapis.com/auth/tasks` | Sensitive | Google Tasks bi-directional sync |
