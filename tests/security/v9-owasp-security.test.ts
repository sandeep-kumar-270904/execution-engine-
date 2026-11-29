import crypto from "crypto";
import fs from "fs";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import nextConfig from "../../next.config";
import { resetBackendRepositoryForTests } from "@/server/db";
import { resetRateLimiterForTests } from "@/server/security/rate-limit";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { GET as tasksListRoute, POST as createTaskRoute } from "@/app/api/tasks/route";
import { GET as getTaskRoute, PATCH as patchTaskRoute, DELETE as deleteTaskRoute } from "@/app/api/tasks/[id]/route";
import { GET as projectsListRoute, POST as createProjectRoute } from "@/app/api/projects/route";
import { GET as getProjectRoute, PATCH as patchProjectRoute } from "@/app/api/projects/[id]/route";
import { GET as memoryListRoute, POST as createMemoryRoute } from "@/app/api/memory/route";
import { GET as getMemoryRoute, PATCH as patchMemoryRoute } from "@/app/api/memory/[id]/route";
import { GET as notificationsListRoute, POST as createReminderRoute } from "@/app/api/notifications/route";
import { PATCH as patchNotificationRoute } from "@/app/api/notifications/[id]/route";
import { GET as workflowRunsRoute } from "@/app/api/workflows/runs/route";
import { GET as diagnosticsRoute } from "@/app/api/workflows/diagnostics/route";
import { GET as aiToolsListRoute, POST as aiToolsExecRoute } from "@/app/api/ai/tools/execute/route";
import { POST as urlExtractRoute } from "@/app/api/ai/url-extract/route";
import { GET as googleStatusRoute } from "@/app/api/integrations/google/status/route";
import { GET as auditRoute } from "@/app/api/security/audit/route";
import { GET as exportRoute } from "@/app/api/export/route";
import { POST as whatsappWebhookRoute } from "@/app/api/webhooks/whatsapp/route";

function req(url: string, method: string, token?: string, body?: unknown) {
  return new NextRequest(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

async function createUser(email: string) {
  const res = await registerRoute(
    req("http://localhost/api/auth/register", "POST", undefined, {
      email,
      password: "StrongPassword123!",
      displayName: email.split("@")[0],
      timezone: "Asia/Kolkata",
    })
  );
  expect(res.status).toBe(201);
  return (await res.json()).data as { token: string; user: { id: string } };
}

describe("ANCHOR V9 OWASP ASVS & Security Verification", () => {
  const origWaSecret = process.env.WHATSAPP_APP_SECRET;

  beforeEach(() => {
    resetBackendRepositoryForTests();
    resetRateLimiterForTests();
    delete process.env.WHATSAPP_APP_SECRET;
  });

  afterEach(() => {
    if (origWaSecret !== undefined) process.env.WHATSAPP_APP_SECRET = origWaSecret;
    else delete process.env.WHATSAPP_APP_SECRET;
  });

  it("configures mandatory HTTP security headers in next.config.ts and isolates /api/* in public/sw.js", async () => {
    expect(typeof nextConfig.headers).toBe("function");
    const rules = await nextConfig.headers!();
    const globalRule = rules.find((r) => r.source === "/(.*)");
    expect(globalRule).toBeDefined();

    const byKey = Object.fromEntries((globalRule?.headers ?? []).map((h) => [h.key, h.value]));
    expect(byKey["X-Frame-Options"]).toBe("DENY");
    expect(byKey["X-Content-Type-Options"]).toBe("nosniff");
    expect(byKey["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(byKey["Permissions-Policy"]).toContain("camera=()");
    expect(byKey["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(byKey["Content-Security-Policy"]).toContain("object-src 'none'");

    const swContent = fs.readFileSync(path.join(process.cwd(), "public", "sw.js"), "utf8");
    expect(swContent).toContain('url.pathname.startsWith("/api/")');
    expect(swContent).toContain('addEventListener("push"');
    expect(swContent).toContain('addEventListener("notificationclick"');
  });

  it("denies unauthenticated access across all protected V5–V8 endpoints", async () => {
    const checks = [
      tasksListRoute(req("http://localhost/api/tasks", "GET")),
      projectsListRoute(req("http://localhost/api/projects", "GET")),
      memoryListRoute(req("http://localhost/api/memory", "GET")),
      notificationsListRoute(req("http://localhost/api/notifications", "GET")),
      workflowRunsRoute(req("http://localhost/api/workflows/runs", "GET")),
      diagnosticsRoute(req("http://localhost/api/workflows/diagnostics", "GET")),
      aiToolsListRoute(req("http://localhost/api/ai/tools/execute", "GET")),
      aiToolsExecRoute(req("http://localhost/api/ai/tools/execute", "POST", undefined, { toolName: "list_tasks" })),
      googleStatusRoute(req("http://localhost/api/integrations/google/status", "GET")),
      auditRoute(req("http://localhost/api/security/audit", "GET")),
      exportRoute(req("http://localhost/api/export", "GET")),
    ];

    const responses = await Promise.all(checks);
    for (const res of responses) {
      expect(res.status).toBe(401);
    }
  });

  it("prevents cross-user IDOR across tasks, projects, memory, and notifications", async () => {
    const alice = await createUser("alice-v9@anchor.test");
    const bob = await createUser("bob-v9@anchor.test");

    const taskRes = await createTaskRoute(
      req("http://localhost/api/tasks", "POST", alice.token, {
        title: "Alice Confidential Legal Filing",
        priority: "high",
      })
    );
    const aliceTaskId = ((await taskRes.json()).data as { id: string }).id;

    const projRes = await createProjectRoute(
      req("http://localhost/api/projects", "POST", alice.token, {
        title: "Alice Secret Project",
      })
    );
    const aliceProjectId = ((await projRes.json()).data as { id: string }).id;

    const memRes = await createMemoryRoute(
      req("http://localhost/api/memory", "POST", alice.token, {
        title: "Alice Private Diary Entry",
        content: "Private financial account reference SECRET-PIN-9941",
        kind: "note",
      })
    );
    const aliceMemId = ((await memRes.json()).data as { id: string }).id;

    const remRes = await createReminderRoute(
      req("http://localhost/api/notifications", "POST", alice.token, {
        title: "Alice Private Medication Alarm",
        dueDate: "2026-12-10",
        dueTime: "08:00",
        channel: "in_app",
      })
    );
    const aliceReminderId = ((await remRes.json()).data as { reminder: { id: string } }).reminder.id;

    // Create a delivered in-app notification item owned by Alice
    const { processDueJobsTick } = await import("@/server/modules/workflow/workflow-engine");
    await processDueJobsTick("2026-12-10T08:05:00.000Z");
    const aliceNotifsRes = await notificationsListRoute(req("http://localhost/api/notifications", "GET", alice.token));
    const aliceNotifId = (((await aliceNotifsRes.json()).data as { notifications: { id: string }[] }).notifications[0]).id;

    // Bob cannot read, modify, or delete any of Alice's resources
    expect((await getTaskRoute(req(`http://localhost/api/tasks/${aliceTaskId}`, "GET", bob.token), { params: Promise.resolve({ id: aliceTaskId }) })).status).toBe(404);
    expect((await patchTaskRoute(req(`http://localhost/api/tasks/${aliceTaskId}`, "PATCH", bob.token, { title: "Hijacked" }), { params: Promise.resolve({ id: aliceTaskId }) })).status).toBe(404);
    expect((await deleteTaskRoute(req(`http://localhost/api/tasks/${aliceTaskId}`, "DELETE", bob.token), { params: Promise.resolve({ id: aliceTaskId }) })).status).toBe(404);

    expect((await getProjectRoute(req(`http://localhost/api/projects/${aliceProjectId}`, "GET", bob.token), { params: Promise.resolve({ id: aliceProjectId }) })).status).toBe(404);
    expect((await patchProjectRoute(req(`http://localhost/api/projects/${aliceProjectId}`, "PATCH", bob.token, { title: "Hijacked" }), { params: Promise.resolve({ id: aliceProjectId }) })).status).toBe(404);

    expect((await getMemoryRoute(req(`http://localhost/api/memory/${aliceMemId}`, "GET", bob.token), { params: Promise.resolve({ id: aliceMemId }) })).status).toBe(404);
    expect((await patchMemoryRoute(req(`http://localhost/api/memory/${aliceMemId}`, "PATCH", bob.token, { content: "Tampered" }), { params: Promise.resolve({ id: aliceMemId }) })).status).toBe(404);

    expect((await patchNotificationRoute(req(`http://localhost/api/notifications/${aliceReminderId}`, "PATCH", bob.token, { title: "Hijacked" }), { params: Promise.resolve({ id: aliceReminderId }) })).status).toBe(404);
    expect((await patchNotificationRoute(req(`http://localhost/api/notifications/${aliceNotifId}`, "PATCH", bob.token, { kind: "notification", read: true }), { params: Promise.resolve({ id: aliceNotifId }) })).status).toBe(404);
  });

  it("blocks SSRF internal/metadata URLs on /api/ai/url-extract", async () => {
    const user = await createUser("ssrf-v9@anchor.test");
    const ssrfTargets = [
      "http://127.0.0.1:8080/admin",
      "http://169.254.169.254/latest/meta-data/",
      "http://10.0.0.5/internal",
      "http://localhost:3000/api/health",
      "file:///etc/passwd",
    ];

    for (const url of ssrfTargets) {
      const res = await urlExtractRoute(req("http://localhost/api/ai/url-extract", "POST", user.token, { url }));
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    }
  });

  it("rejects forged or body-tampered WhatsApp webhook HMAC signatures", async () => {
    process.env.WHATSAPP_APP_SECRET = "super-secret-wa-key";
    const originalBody = JSON.stringify({ entry: [] });
    const validSig = `sha256=${crypto.createHmac("sha256", "super-secret-wa-key").update(originalBody, "utf8").digest("hex")}`;

    // Forged signature
    const forged = await whatsappWebhookRoute(
      new NextRequest("http://localhost/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-hub-signature-256": "sha256=deadbeef" },
        body: originalBody,
      })
    );
    expect(forged.status).toBe(401);

    // Tampered body with valid signature for originalBody
    const tampered = await whatsappWebhookRoute(
      new NextRequest("http://localhost/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-hub-signature-256": validSig },
        body: JSON.stringify({ entry: [{ changes: [] }] }),
      })
    );
    expect(tampered.status).toBe(401);
  });

  it("ensures security audit logs contain metadata only and exclude private record contents or tokens", async () => {
    const user = await createUser("audit-v9@anchor.test");
    const sensitiveSecret = "PRIVATE-HEALTH-NOTE-TOKEN-XYZ-987654";

    await createMemoryRoute(
      req("http://localhost/api/memory", "POST", user.token, {
        title: "Medical Note",
        content: sensitiveSecret,
        kind: "note",
      })
    );

    await aiToolsExecRoute(
      req("http://localhost/api/ai/tools/execute", "POST", user.token, {
        toolName: "create_task_draft",
        args: { title: `Secret Task ${sensitiveSecret}` },
        confirm: true,
      })
    );

    const auditRes = await auditRoute(req("http://localhost/api/security/audit", "GET", user.token));
    expect(auditRes.status).toBe(200);
    const bodyText = JSON.stringify(await auditRes.json());
    expect(bodyText).not.toContain(sensitiveSecret);
    expect(bodyText).not.toContain(user.token);
  });
});
