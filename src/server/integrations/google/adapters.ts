import { getBackendRepository } from "@/server/db";
import { AppError } from "@/server/http/response";
import { sanitizeUntrustedContent } from "@/server/security/prompt-guard";
import { resolveGoogleAccessContext } from "./oauth";

export type GoogleHttpTransport = (opts: {
  url: string;
  method: "GET" | "POST" | "PATCH";
  accessToken: string;
  body?: unknown;
}) => Promise<Record<string, unknown>>;

async function defaultGoogleHttpTransport(opts: {
  url: string;
  method: "GET" | "POST" | "PATCH";
  accessToken: string;
  body?: unknown;
}): Promise<Record<string, unknown>> {
  const resp = await fetch(opts.url, {
    method: opts.method,
    headers: {
      Authorization: `Bearer ${opts.accessToken}`,
      "Content-Type": "application/json",
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const json = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok) {
    throw new AppError(
      resp.status === 401 ? 401 : 502,
      "GOOGLE_API_ERROR",
      String((json.error as { message?: string } | undefined)?.message ?? `Google API status ${resp.status}`)
    );
  }
  return json;
}

export async function listGoogleCalendarEvents(opts: {
  ownerId: string;
  timeMin?: string;
  timeMax?: string;
  transport?: GoogleHttpTransport;
}) {
  const { accessToken } = await resolveGoogleAccessContext({
    ownerId: opts.ownerId,
    requiredCapability: "calendar_read",
    tokenRefresher: opts.transport ? async () => ({ accessToken: "test-access-token", expiresInSeconds: 3600 }) : undefined,
  });

  const url = new URL("https://www.googleapis.com/calendar/v3/calendars/primary/events");
  url.searchParams.set("singleEvents", "true");
  url.searchParams.set("orderBy", "startTime");
  if (opts.timeMin) url.searchParams.set("timeMin", opts.timeMin);
  if (opts.timeMax) url.searchParams.set("timeMax", opts.timeMax);

  const transport = opts.transport ?? defaultGoogleHttpTransport;
  const payload = await transport({ url: url.toString(), method: "GET", accessToken });
  const events = Array.isArray(payload.items) ? (payload.items as Array<Record<string, unknown>>) : [];

  await getBackendRepository().upsertSyncCursor(opts.ownerId, "calendar", new Date().toISOString());

  return {
    events: events.map((ev) => ({
      id: String(ev.id ?? ""),
      summary: String(ev.summary ?? "Untitled event"),
      start: ev.start ?? null,
      end: ev.end ?? null,
    })),
  };
}

export async function createGoogleCalendarEvent(opts: {
  ownerId: string;
  summary: string;
  startIso: string;
  endIso: string;
  description?: string;
  confirm: boolean;
  transport?: GoogleHttpTransport;
}) {
  const { accessToken } = await resolveGoogleAccessContext({
    ownerId: opts.ownerId,
    requiredCapability: "calendar_write",
    tokenRefresher: opts.transport ? async () => ({ accessToken: "test-access-token", expiresInSeconds: 3600 }) : undefined,
  });

  if (!opts.confirm) {
    return {
      status: "confirmation_required" as const,
      preview: {
        calendarId: "primary",
        summary: opts.summary,
        startIso: opts.startIso,
        endIso: opts.endIso,
      },
    };
  }

  const transport = opts.transport ?? defaultGoogleHttpTransport;
  const created = await transport({
    url: "https://www.googleapis.com/calendar/v3/calendars/primary/events",
    method: "POST",
    accessToken,
    body: {
      summary: opts.summary,
      description: opts.description ?? "",
      start: { dateTime: opts.startIso },
      end: { dateTime: opts.endIso },
    },
  });

  await getBackendRepository().recordAuditEvent({
    ownerId: opts.ownerId,
    actor: "user",
    safetyTier: "confirm_external",
    actionName: "google.calendar.create_event",
    targetType: "google_calendar",
    targetId: String(created.id ?? ""),
    outcome: "completed",
  });

  return { status: "created" as const, event: created };
}

export async function searchGmailAndExtractDrafts(opts: {
  ownerId: string;
  query: string;
  maxResults?: number;
  transport?: GoogleHttpTransport;
}) {
  const { accessToken } = await resolveGoogleAccessContext({
    ownerId: opts.ownerId,
    requiredCapability: "gmail_read",
    tokenRefresher: opts.transport ? async () => ({ accessToken: "test-access-token", expiresInSeconds: 3600 }) : undefined,
  });

  const transport = opts.transport ?? defaultGoogleHttpTransport;
  const listUrl = new URL("https://gmail.googleapis.com/gmail/v1/users/me/messages");
  listUrl.searchParams.set("q", opts.query);
  listUrl.searchParams.set("maxResults", String(opts.maxResults ?? 10));

  const listRes = await transport({ url: listUrl.toString(), method: "GET", accessToken });
  const rawMessages = Array.isArray(listRes.messages) ? (listRes.messages as Array<{ id: string }>) : [];

  const drafts = [];
  for (const m of rawMessages.slice(0, 5)) {
    const msg = await transport({
      url: `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(m.id)}?format=metadata`,
      method: "GET",
      accessToken,
    });
    const snippet = sanitizeUntrustedContent(String(msg.snippet ?? ""), 500);
    drafts.push({
      messageId: m.id,
      snippet: snippet.sanitizedText,
      flaggedInjectionPatterns: snippet.flaggedInjectionPatterns,
      suggestedTaskTitle: snippet.sanitizedText.slice(0, 90) || `Follow up on email ${m.id}`,
      confirmationRequired: true,
    });
  }

  await getBackendRepository().upsertSyncCursor(opts.ownerId, "gmail", new Date().toISOString());
  return { count: rawMessages.length, taskDrafts: drafts };
}

export async function createOrSendGmailMessage(opts: {
  ownerId: string;
  mode: "draft" | "send";
  to: string;
  subject: string;
  bodyText: string;
  confirm: boolean;
  transport?: GoogleHttpTransport;
}) {
  const requiredCap = opts.mode === "send" ? "gmail_send" : "gmail_compose";
  const { accessToken } = await resolveGoogleAccessContext({
    ownerId: opts.ownerId,
    requiredCapability: requiredCap,
    tokenRefresher: opts.transport ? async () => ({ accessToken: "test-access-token", expiresInSeconds: 3600 }) : undefined,
  });

  if (!opts.confirm) {
    return {
      status: "confirmation_required" as const,
      mode: opts.mode,
      preview: { to: opts.to, subject: opts.subject, bodyPreview: opts.bodyText.slice(0, 200) },
    };
  }

  const rawRfc2822 = Buffer.from(
    `To: ${opts.to}\r\nSubject: ${opts.subject}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${opts.bodyText}`,
    "utf8"
  ).toString("base64url");

  const transport = opts.transport ?? defaultGoogleHttpTransport;
  const endpoint =
    opts.mode === "send"
      ? "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"
      : "https://gmail.googleapis.com/gmail/v1/users/me/drafts";
  const body = opts.mode === "send" ? { raw: rawRfc2822 } : { message: { raw: rawRfc2822 } };

  const result = await transport({ url: endpoint, method: "POST", accessToken, body });
  await getBackendRepository().recordAuditEvent({
    ownerId: opts.ownerId,
    actor: "user",
    safetyTier: "confirm_external",
    actionName: `google.gmail.${opts.mode}`,
    targetType: "gmail_message",
    targetId: String(result.id ?? ""),
    outcome: "completed",
  });
  return { status: opts.mode === "send" ? "sent" : "draft_saved", result };
}

export async function searchGoogleDriveFiles(opts: {
  ownerId: string;
  query: string;
  transport?: GoogleHttpTransport;
}) {
  const { accessToken } = await resolveGoogleAccessContext({
    ownerId: opts.ownerId,
    requiredCapability: "drive_read",
    tokenRefresher: opts.transport ? async () => ({ accessToken: "test-access-token", expiresInSeconds: 3600 }) : undefined,
  });
  const url = new URL("https://www.googleapis.com/drive/v3/files");
  if (opts.query) url.searchParams.set("q", opts.query);
  url.searchParams.set("fields", "files(id,name,mimeType,modifiedTime,webViewLink)");

  const transport = opts.transport ?? defaultGoogleHttpTransport;
  const payload = await transport({ url: url.toString(), method: "GET", accessToken });
  await getBackendRepository().upsertSyncCursor(opts.ownerId, "drive", new Date().toISOString());
  return { files: Array.isArray(payload.files) ? payload.files : [] };
}

export async function exportSnapshotToGoogleDoc(opts: {
  ownerId: string;
  title: string;
  content: string;
  confirm: boolean;
  transport?: GoogleHttpTransport;
}) {
  const { accessToken } = await resolveGoogleAccessContext({
    ownerId: opts.ownerId,
    requiredCapability: "docs_rw",
    tokenRefresher: opts.transport ? async () => ({ accessToken: "test-access-token", expiresInSeconds: 3600 }) : undefined,
  });
  if (!opts.confirm) {
    return {
      status: "confirmation_required" as const,
      preview: { title: opts.title, contentLength: opts.content.length },
    };
  }
  const transport = opts.transport ?? defaultGoogleHttpTransport;
  const doc = await transport({
    url: "https://docs.googleapis.com/v1/documents",
    method: "POST",
    accessToken,
    body: { title: opts.title },
  });
  if (doc.documentId && opts.content) {
    await transport({
      url: `https://docs.googleapis.com/v1/documents/${encodeURIComponent(String(doc.documentId))}:batchUpdate`,
      method: "POST",
      accessToken,
      body: {
        requests: [{ insertText: { location: { index: 1 }, text: opts.content } }],
      },
    });
  }
  return { status: "created" as const, document: doc };
}

export async function appendGoogleSheetRows(opts: {
  ownerId: string;
  spreadsheetId: string;
  range: string;
  rows: Array<Array<string | number | boolean>>;
  confirm: boolean;
  transport?: GoogleHttpTransport;
}) {
  const { accessToken } = await resolveGoogleAccessContext({
    ownerId: opts.ownerId,
    requiredCapability: "sheets_rw",
    tokenRefresher: opts.transport ? async () => ({ accessToken: "test-access-token", expiresInSeconds: 3600 }) : undefined,
  });
  if (!opts.confirm) {
    return {
      status: "confirmation_required" as const,
      preview: { spreadsheetId: opts.spreadsheetId, range: opts.range, rowCount: opts.rows.length },
    };
  }
  const transport = opts.transport ?? defaultGoogleHttpTransport;
  const result = await transport({
    url: `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(opts.spreadsheetId)}/values/${encodeURIComponent(opts.range)}:append?valueInputOption=USER_ENTERED`,
    method: "POST",
    accessToken,
    body: { values: opts.rows },
  });
  return { status: "appended" as const, result };
}

export async function listGoogleTasks(opts: { ownerId: string; transport?: GoogleHttpTransport }) {
  const { accessToken } = await resolveGoogleAccessContext({
    ownerId: opts.ownerId,
    requiredCapability: "tasks_rw",
    tokenRefresher: opts.transport ? async () => ({ accessToken: "test-access-token", expiresInSeconds: 3600 }) : undefined,
  });
  const transport = opts.transport ?? defaultGoogleHttpTransport;
  const payload = await transport({
    url: "https://tasks.googleapis.com/tasks/v1/lists/@default/tasks",
    method: "GET",
    accessToken,
  });
  await getBackendRepository().upsertSyncCursor(opts.ownerId, "tasks", new Date().toISOString());
  return { items: Array.isArray(payload.items) ? payload.items : [] };
}

export async function pushAnchorTaskToGoogleTasks(opts: {
  ownerId: string;
  title: string;
  notes?: string;
  dueIso?: string;
  confirm: boolean;
  transport?: GoogleHttpTransport;
}) {
  const { accessToken } = await resolveGoogleAccessContext({
    ownerId: opts.ownerId,
    requiredCapability: "tasks_rw",
    tokenRefresher: opts.transport ? async () => ({ accessToken: "test-access-token", expiresInSeconds: 3600 }) : undefined,
  });
  if (!opts.confirm) {
    return { status: "confirmation_required" as const, preview: { title: opts.title, dueIso: opts.dueIso } };
  }
  const transport = opts.transport ?? defaultGoogleHttpTransport;
  const created = await transport({
    url: "https://tasks.googleapis.com/tasks/v1/lists/@default/tasks",
    method: "POST",
    accessToken,
    body: { title: opts.title, notes: opts.notes, due: opts.dueIso },
  });
  await getBackendRepository().upsertSyncCursor(opts.ownerId, "tasks", new Date().toISOString());
  return { status: "created" as const, task: created };
}
