import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { getBackendRepository, resetBackendRepositoryForTests } from "@/server/db";
import { resetRateLimiterForTests } from "@/server/security/rate-limit";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { GET as statusRoute } from "@/app/api/integrations/google/status/route";
import { GET as scopesRoute } from "@/app/api/integrations/google/scopes/route";
import {
  decryptTokenSecret,
  encryptTokenSecret,
} from "@/server/security/token-crypto";
import {
  completeGoogleOAuthCallback,
  disconnectGoogleIntegration,
  initiateGoogleOAuthConnect,
} from "@/server/integrations/google/oauth";
import {
  appendGoogleSheetRows,
  createGoogleCalendarEvent,
  createOrSendGmailMessage,
  exportSnapshotToGoogleDoc,
  listGoogleCalendarEvents,
  listGoogleTasks,
  pushAnchorTaskToGoogleTasks,
  searchGmailAndExtractDrafts,
  searchGoogleDriveFiles,
} from "@/server/integrations/google/adapters";

function authReq(url: string, token: string, method = "GET"): NextRequest {
  return new NextRequest(url, {
    method,
    headers: { Authorization: `Bearer ${token}` },
  });
}

describe("ANCHOR Google OAuth PKCE, AES-GCM Encryption & Workspace Connectors", () => {
  beforeEach(() => {
    resetBackendRepositoryForTests();
    resetRateLimiterForTests();
  });

  it("encrypts and decrypts OAuth refresh tokens with AES-256-GCM and rejects tampered ciphertext", () => {
    const rawRefresh = "1//0gFakeRefreshTokenSecretValue";
    const encrypted = encryptTokenSecret(rawRefresh, "super-secret-encryption-key-32bytes");
    expect(encrypted).not.toContain(rawRefresh);
    expect(decryptTokenSecret(encrypted, "super-secret-encryption-key-32bytes")).toBe(rawRefresh);

    const tampered = `${encrypted.slice(0, -2)}xx`;
    expect(() => decryptTokenSecret(tampered, "super-secret-encryption-key-32bytes")).toThrow();
  });

  it("reports honest not_configured status when Google credentials are missing and rejects cross-user OAuth callback", async () => {
    const regA = await registerRoute(
      new NextRequest("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "google-a@anchor.test",
          password: "StrongPassword123!",
          displayName: "Google User A",
        }),
      })
    );
    const { token: tokenA, user: userA } = (await regA.json()).data as { token: string; user: { id: string } };

    const regB = await registerRoute(
      new NextRequest("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "google-b@anchor.test",
          password: "StrongPassword123!",
          displayName: "Google User B",
        }),
      })
    );
    const { user: userB } = (await regB.json()).data as { user: { id: string } };

    const statusRes = await statusRoute(authReq("http://localhost/api/integrations/google/status", tokenA));
    expect(statusRes.status).toBe(200);
    const statusJson = (await statusRes.json()).data;
    expect(statusJson.providerConfigured).toBe(false);
    expect(statusJson.status).toBe("not_configured");

    const scopesRes = await scopesRoute(authReq("http://localhost/api/integrations/google/scopes", tokenA));
    expect(scopesRes.status).toBe(200);

    // Initiate PKCE OAuth preview for User A
    const initiated = await initiateGoogleOAuthConnect({
      ownerId: userA.id,
      capabilities: ["calendar_read", "gmail_read"],
      allowUnconfiguredPreview: true,
    });
    expect(initiated.pkceChallengeMethod).toBe("S256");
    expect(initiated.authorizationUrl).toContain("code_challenge=");

    // Cross-user OAuth callback attempt (CSRF) fails cleanly
    await expect(
      completeGoogleOAuthCallback({
        ownerId: userB.id,
        code: "auth-code-123",
        state: initiated.state,
        tokenExchanger: async () => ({
          accessToken: "acc",
          refreshToken: "ref",
          expiresInSeconds: 3600,
          scope: "openid email profile",
        }),
      })
    ).rejects.toThrow(/state/i);
  });

  it("enforces granular OAuth scopes, executes mocked Workspace connectors, requires confirmation on writes, and disconnects cleanly", async () => {
    const reg = await registerRoute(
      new NextRequest("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "workspace@anchor.test",
          password: "StrongPassword123!",
          displayName: "Workspace User",
        }),
      })
    );
    const { user } = (await reg.json()).data as { user: { id: string } };

    // Connect initially with ONLY calendar_read + gmail_read
    const init = await initiateGoogleOAuthConnect({
      ownerId: user.id,
      capabilities: ["calendar_read", "gmail_read"],
      allowUnconfiguredPreview: true,
    });

    await completeGoogleOAuthCallback({
      ownerId: user.id,
      code: "code-1",
      state: init.state,
      tokenExchanger: async () => ({
        accessToken: "mock-acc-1",
        refreshToken: "mock-refresh-secret",
        expiresInSeconds: 3600,
        scope:
          "openid email profile https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/gmail.readonly",
        email: "workspace@gmail.com",
      }),
    });

    // Stored refresh token is encrypted, never plaintext
    const storedConn = await getBackendRepository().getGoogleConnection(user.id);
    expect(storedConn).not.toBeNull();
    expect(storedConn?.encryptedRefreshToken).toMatch(/^v1:/);
    expect(storedConn?.encryptedRefreshToken).not.toContain("mock-refresh-secret");

    // Trying Gmail Send without gmail_send scope fails with PERMISSION_NEEDED
    await expect(
      createOrSendGmailMessage({
        ownerId: user.id,
        mode: "send",
        to: "recipient@example.com",
        subject: "Hi",
        bodyText: "Test",
        confirm: true,
        transport: async () => ({}),
      })
    ).rejects.toThrow(/Missing Google OAuth scope/i);

    // Upgrade connection to include all Workspace scopes
    const initAll = await initiateGoogleOAuthConnect({
      ownerId: user.id,
      capabilities: [
        "calendar_read",
        "calendar_write",
        "gmail_read",
        "gmail_compose",
        "gmail_send",
        "drive_read",
        "docs_rw",
        "sheets_rw",
        "tasks_rw",
      ],
      allowUnconfiguredPreview: true,
    });
    await completeGoogleOAuthCallback({
      ownerId: user.id,
      code: "code-2",
      state: initAll.state,
      tokenExchanger: async () => ({
        accessToken: "mock-acc-2",
        expiresInSeconds: 3600,
        scope: [
          "https://www.googleapis.com/auth/calendar.events",
          "https://www.googleapis.com/auth/gmail.compose",
          "https://www.googleapis.com/auth/gmail.send",
          "https://www.googleapis.com/auth/drive.readonly",
          "https://www.googleapis.com/auth/documents",
          "https://www.googleapis.com/auth/spreadsheets",
          "https://www.googleapis.com/auth/tasks",
        ].join(" "),
      }),
    });

    const mockTransport = async (opts: { url: string; method: string }) => {
      if (opts.url.includes("/calendar/v3/") && opts.method === "GET") {
        return { items: [{ id: "ev-1", summary: "Sprint Sync", start: {}, end: {} }] };
      }
      if (opts.url.includes("/calendar/v3/") && opts.method === "POST") {
        return { id: "ev-created-1" };
      }
      if (opts.url.includes("/gmail/v1/users/me/messages?")) {
        return { messages: [{ id: "msg-1" }] };
      }
      if (opts.url.includes("/gmail/v1/users/me/messages/msg-1")) {
        return { snippet: "Please review Q4 numbers by Thursday." };
      }
      if (opts.url.includes("/drive/v3/files")) {
        return { files: [{ id: "file-1", name: "Roadmap.pdf" }] };
      }
      if (opts.url.includes("/v1/documents") && !opts.url.includes("batchUpdate")) {
        return { documentId: "doc-1" };
      }
      if (opts.url.includes("spreadsheets")) {
        return { updates: { updatedRows: 2 } };
      }
      if (opts.url.includes("tasks/v1/lists/@default/tasks") && opts.method === "GET") {
        return { items: [{ id: "gtask-1", title: "Buy adapter" }] };
      }
      if (opts.url.includes("tasks/v1/lists/@default/tasks") && opts.method === "POST") {
        return { id: "gtask-created-1" };
      }
      return { ok: true };
    };

    const events = await listGoogleCalendarEvents({ ownerId: user.id, transport: mockTransport });
    expect(events.events).toHaveLength(1);

    // Calendar write returns preview first when confirm: false
    const calPreview = await createGoogleCalendarEvent({
      ownerId: user.id,
      summary: "Deep Work",
      startIso: "2026-12-01T09:00:00Z",
      endIso: "2026-12-01T10:00:00Z",
      confirm: false,
      transport: mockTransport,
    });
    expect(calPreview.status).toBe("confirmation_required");

    const calCreated = await createGoogleCalendarEvent({
      ownerId: user.id,
      summary: "Deep Work",
      startIso: "2026-12-01T09:00:00Z",
      endIso: "2026-12-01T10:00:00Z",
      confirm: true,
      transport: mockTransport,
    });
    expect(calCreated.status).toBe("created");

    const gmailDrafts = await searchGmailAndExtractDrafts({ ownerId: user.id, query: "Q4", transport: mockTransport });
    expect(gmailDrafts.taskDrafts[0].confirmationRequired).toBe(true);

    const driveRes = await searchGoogleDriveFiles({ ownerId: user.id, query: "Roadmap", transport: mockTransport });
    expect(driveRes.files).toHaveLength(1);

    const docRes = await exportSnapshotToGoogleDoc({
      ownerId: user.id,
      title: "Weekly Review",
      content: "Completed core backend.",
      confirm: true,
      transport: mockTransport,
    });
    expect(docRes.status).toBe("created");

    const sheetRes = await appendGoogleSheetRows({
      ownerId: user.id,
      spreadsheetId: "sheet-1",
      range: "Bills!A1",
      rows: [["Internet", 999]],
      confirm: true,
      transport: mockTransport,
    });
    expect(sheetRes.status).toBe("appended");

    const gTasksList = await listGoogleTasks({ ownerId: user.id, transport: mockTransport });
    expect(gTasksList.items).toHaveLength(1);

    const gTaskPush = await pushAnchorTaskToGoogleTasks({
      ownerId: user.id,
      title: "ANCHOR Synced Task",
      confirm: true,
      transport: mockTransport,
    });
    expect(gTaskPush.status).toBe("created");

    // Disconnect calls revoker & purges connection
    let revokedToken = "";
    const disc = await disconnectGoogleIntegration(user.id, async (tok) => {
      revokedToken = tok;
    });
    expect(disc.disconnected).toBe(true);
    expect(revokedToken).toBe("mock-refresh-secret");
    expect(await getBackendRepository().getGoogleConnection(user.id)).toBeNull();
  });
});
