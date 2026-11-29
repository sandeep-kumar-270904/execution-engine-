import { AppError } from "@/server/http/response";
import type { GoogleConnectionEntity } from "@/server/db/types";

export type GoogleCapabilityKey =
  | "identity_email"
  | "calendar_read"
  | "calendar_write"
  | "gmail_read"
  | "gmail_compose"
  | "gmail_send"
  | "drive_file"
  | "drive_read"
  | "docs_rw"
  | "sheets_rw"
  | "tasks_rw";

export interface GoogleCapabilityDefinition {
  key: GoogleCapabilityKey;
  scope: string;
  accessTier: "identity" | "non_sensitive" | "sensitive" | "restricted";
  description: string;
  requiresConfirmationForWrites: boolean;
}

export const GOOGLE_CAPABILITY_MATRIX: Record<GoogleCapabilityKey, GoogleCapabilityDefinition> = {
  identity_email: {
    key: "identity_email",
    scope: "openid email profile",
    accessTier: "identity",
    description: "Display connected Google account email and status.",
    requiresConfirmationForWrites: false,
  },
  calendar_read: {
    key: "calendar_read",
    scope: "https://www.googleapis.com/auth/calendar.readonly",
    accessTier: "sensitive",
    description: "Read Google Calendar events and check scheduling conflicts.",
    requiresConfirmationForWrites: false,
  },
  calendar_write: {
    key: "calendar_write",
    scope: "https://www.googleapis.com/auth/calendar.events",
    accessTier: "sensitive",
    description: "Create or modify confirmed focus/task calendar events.",
    requiresConfirmationForWrites: true,
  },
  gmail_read: {
    key: "gmail_read",
    scope: "https://www.googleapis.com/auth/gmail.readonly",
    accessTier: "restricted",
    description: "Search emails and convert threads into ANCHOR task drafts.",
    requiresConfirmationForWrites: false,
  },
  gmail_compose: {
    key: "gmail_compose",
    scope: "https://www.googleapis.com/auth/gmail.compose",
    accessTier: "restricted",
    description: "Save draft replies in Gmail without auto-sending.",
    requiresConfirmationForWrites: true,
  },
  gmail_send: {
    key: "gmail_send",
    scope: "https://www.googleapis.com/auth/gmail.send",
    accessTier: "restricted",
    description: "Send user-confirmed follow-up emails via Gmail.",
    requiresConfirmationForWrites: true,
  },
  drive_file: {
    key: "drive_file",
    scope: "https://www.googleapis.com/auth/drive.file",
    accessTier: "non_sensitive",
    description: "Access Drive files created or explicitly opened by ANCHOR.",
    requiresConfirmationForWrites: true,
  },
  drive_read: {
    key: "drive_read",
    scope: "https://www.googleapis.com/auth/drive.readonly",
    accessTier: "restricted",
    description: "Search Drive project documents and study PDFs.",
    requiresConfirmationForWrites: false,
  },
  docs_rw: {
    key: "docs_rw",
    scope: "https://www.googleapis.com/auth/documents",
    accessTier: "sensitive",
    description: "Export reviews or project checkpoints to Google Docs.",
    requiresConfirmationForWrites: true,
  },
  sheets_rw: {
    key: "sheets_rw",
    scope: "https://www.googleapis.com/auth/spreadsheets",
    accessTier: "sensitive",
    description: "Sync structured tables (bills, skill logs) with Google Sheets.",
    requiresConfirmationForWrites: true,
  },
  tasks_rw: {
    key: "tasks_rw",
    scope: "https://www.googleapis.com/auth/tasks",
    accessTier: "sensitive",
    description: "Synchronize tasks and completion status with Google Tasks.",
    requiresConfirmationForWrites: true,
  },
};

export function resolveScopesForCapabilities(capabilities: GoogleCapabilityKey[]): string[] {
  const uniqueScopes = new Set<string>();
  for (const cap of ["identity_email" as GoogleCapabilityKey, ...capabilities]) {
    const def = GOOGLE_CAPABILITY_MATRIX[cap];
    if (!def) continue;
    for (const token of def.scope.split(/\s+/)) {
      if (token) uniqueScopes.add(token);
    }
  }
  return Array.from(uniqueScopes);
}

export function assertHasGoogleCapability(
  connection: GoogleConnectionEntity | null,
  capability: GoogleCapabilityKey
): GoogleConnectionEntity {
  if (!connection || connection.status !== "connected") {
    throw new AppError(
      403,
      "PERMISSION_NEEDED",
      "Google Workspace is not connected for this user. Call /api/integrations/google/connect first.",
      { requiredCapability: capability, requiredScope: GOOGLE_CAPABILITY_MATRIX[capability].scope }
    );
  }
  const requiredTokens = GOOGLE_CAPABILITY_MATRIX[capability].scope.split(/\s+/).filter(Boolean);
  const missing = requiredTokens.filter((s) => !connection.grantedScopes.includes(s));
  if (missing.length > 0) {
    throw new AppError(
      403,
      "PERMISSION_NEEDED",
      `Missing Google OAuth scope(s) for ${capability}: ${missing.join(", ")}`,
      { requiredCapability: capability, missingScopes: missing }
    );
  }
  return connection;
}
