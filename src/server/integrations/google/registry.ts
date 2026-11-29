export interface GoogleServiceRegistryEntry {
  id:
    | "calendar"
    | "gmail"
    | "drive"
    | "docs"
    | "sheets"
    | "tasks"
    | "people"
    | "chat"
    | "slides"
    | "maps"
    | "youtube"
    | "meet"
    | "forms";
  name: string;
  implementationState: "implemented" | "deferred";
  apiVersion: string;
  scopes: string[];
  readCapabilities: string[];
  writeCapabilities: string[];
  syncStrategy: string;
  sourceDocUrl: string;
  lastVerifiedDate: string;
}

export const GOOGLE_SERVICE_REGISTRY: GoogleServiceRegistryEntry[] = [
  {
    id: "calendar",
    name: "Google Calendar",
    implementationState: "implemented",
    apiVersion: "v3",
    scopes: [
      "https://www.googleapis.com/auth/calendar.readonly",
      "https://www.googleapis.com/auth/calendar.events",
    ],
    readCapabilities: ["list_events", "conflict_check"],
    writeCapabilities: ["create_event_confirmed"],
    syncStrategy: "Cursor timestamp (`google_sync_cursors`) + explicit user confirmation on writes",
    sourceDocUrl: "https://developers.google.com/workspace/calendar/api/guides/overview",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "gmail",
    name: "Gmail",
    implementationState: "implemented",
    apiVersion: "v1",
    scopes: [
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/gmail.compose",
      "https://www.googleapis.com/auth/gmail.send",
    ],
    readCapabilities: ["search_messages", "extract_task_drafts"],
    writeCapabilities: ["create_draft_confirmed", "send_message_confirmed"],
    syncStrategy: "User-initiated narrow search + prompt-injection sanitizer + strict confirmation gate",
    sourceDocUrl: "https://developers.google.com/workspace/gmail/api",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "drive",
    name: "Google Drive",
    implementationState: "implemented",
    apiVersion: "v3",
    scopes: [
      "https://www.googleapis.com/auth/drive.readonly",
      "https://www.googleapis.com/auth/drive.file",
    ],
    readCapabilities: ["search_files", "read_file_metadata"],
    writeCapabilities: [],
    syncStrategy: "Narrow search query + metadata link preservation (no background full-drive scan)",
    sourceDocUrl: "https://developers.google.com/workspace/drive/api/guides/about-sdk",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "docs",
    name: "Google Docs",
    implementationState: "implemented",
    apiVersion: "v1",
    scopes: ["https://www.googleapis.com/auth/documents"],
    readCapabilities: [],
    writeCapabilities: ["export_snapshot_confirmed"],
    syncStrategy: "Create-new document + preview before batchUpdate insert",
    sourceDocUrl: "https://developers.google.com/workspace/docs/api",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "sheets",
    name: "Google Sheets",
    implementationState: "implemented",
    apiVersion: "v4",
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    readCapabilities: [],
    writeCapabilities: ["append_rows_confirmed"],
    syncStrategy: "Preview range + append confirmed rows only",
    sourceDocUrl: "https://developers.google.com/workspace/sheets/api",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "tasks",
    name: "Google Tasks",
    implementationState: "implemented",
    apiVersion: "v1",
    scopes: ["https://www.googleapis.com/auth/tasks"],
    readCapabilities: ["list_default_tasks"],
    writeCapabilities: ["push_task_confirmed"],
    syncStrategy: "On-demand explicit pull/push sync cursor",
    sourceDocUrl: "https://developers.google.com/workspace/tasks",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "people",
    name: "Google People / Contacts",
    implementationState: "deferred",
    apiVersion: "v1",
    scopes: ["https://www.googleapis.com/auth/contacts.readonly"],
    readCapabilities: [],
    writeCapabilities: [],
    syncStrategy: "Deferred to post-launch; Open Loops store user-entered contacts without full contact sync",
    sourceDocUrl: "https://developers.google.com/people",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "chat",
    name: "Google Chat",
    implementationState: "deferred",
    apiVersion: "v1",
    scopes: ["https://www.googleapis.com/auth/chat.messages.readonly"],
    readCapabilities: [],
    writeCapabilities: [],
    syncStrategy: "Deferred (Workspace domain policy dependent)",
    sourceDocUrl: "https://developers.google.com/workspace/chat",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "slides",
    name: "Google Slides",
    implementationState: "deferred",
    apiVersion: "v1",
    scopes: ["https://www.googleapis.com/auth/presentations"],
    readCapabilities: [],
    writeCapabilities: [],
    syncStrategy: "Deferred; reviews export via Markdown/Docs first",
    sourceDocUrl: "https://developers.google.com/workspace/slides/api",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "maps",
    name: "Google Maps Platform",
    implementationState: "deferred",
    apiVersion: "Places/Routes",
    scopes: [],
    readCapabilities: [],
    writeCapabilities: [],
    syncStrategy: "Deferred (requires separate billing key and explicit location UX)",
    sourceDocUrl: "https://developers.google.com/maps",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "youtube",
    name: "YouTube Data API",
    implementationState: "deferred",
    apiVersion: "v3",
    scopes: ["https://www.googleapis.com/auth/youtube.readonly"],
    readCapabilities: [],
    writeCapabilities: [],
    syncStrategy: "Deferred; learning links stored cleanly inside /learning & /memory",
    sourceDocUrl: "https://developers.google.com/youtube/v3",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "meet",
    name: "Google Meet",
    implementationState: "deferred",
    apiVersion: "v2",
    scopes: [],
    readCapabilities: [],
    writeCapabilities: [],
    syncStrategy: "Deferred",
    sourceDocUrl: "https://developers.google.com/meet",
    lastVerifiedDate: "2026-11-29",
  },
  {
    id: "forms",
    name: "Google Forms",
    implementationState: "deferred",
    apiVersion: "v1",
    scopes: [],
    readCapabilities: [],
    writeCapabilities: [],
    syncStrategy: "Deferred",
    sourceDocUrl: "https://developers.google.com/forms",
    lastVerifiedDate: "2026-11-29",
  },
];
