# Google Service Capability Matrix — ANCHOR

Generated from `src/server/integrations/google/registry.ts` (`2026-11-29`).

| Service | State | API Version | Implemented Read/Write Endpoints | External Setup Required |
| :--- | :--- | :--- | :--- | :--- |
| **Google Calendar** | `implemented` (awaiting test OAuth app) | `v3` | `GET /api/integrations/google/calendar`, `POST /api/integrations/google/calendar` (`confirm: true`) | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` |
| **Gmail** | `implemented` (awaiting test OAuth app) | `v1` | `GET /api/integrations/google/gmail`, `POST /api/integrations/google/gmail` (`mode: draft/send`, `confirm: true`) | Same + Restricted scope review for non-test users |
| **Google Drive** | `implemented` | `v3` | `GET /api/integrations/google/drive` | Same |
| **Google Docs** | `implemented` | `v1` | `POST /api/integrations/google/docs` (`confirm: true`) | Same |
| **Google Sheets** | `implemented` | `v4` | `POST /api/integrations/google/sheets` (`confirm: true`) | Same |
| **Google Tasks** | `implemented` | `v1` | `GET/POST /api/integrations/google/tasks` | Same |
| **People / Chat / Slides / Maps / YouTube / Meet / Forms** | `deferred` | — | Not exposed as active controls per V4 Sec 23.4 & V6 Sec 4.16 | Deferred cleanly to post-launch milestones |
