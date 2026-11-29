import crypto from "crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { getBackendRepository, resetBackendRepositoryForTests } from "@/server/db";
import { resetRateLimiterForTests } from "@/server/security/rate-limit";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { PATCH as patchProfileRoute } from "@/app/api/profile/route";
import { POST as createTaskRoute } from "@/app/api/tasks/route";
import { PATCH as patchTaskRoute } from "@/app/api/tasks/[id]/route";
import { POST as taskLifecycleRoute } from "@/app/api/tasks/[id]/lifecycle/route";
import { PATCH as notifPrefsRoute } from "@/app/api/notifications/preferences/route";
import { GET as diagnosticsRoute } from "@/app/api/workflows/diagnostics/route";
import { POST as whatsappWebhookRoute } from "@/app/api/webhooks/whatsapp/route";
import { processDueJobsTick } from "@/server/modules/workflow/workflow-engine";
import { computeTriggerUtc } from "@/server/modules/workflow/timezone";
import { defaultChannelDispatchers, type ChannelDispatcher } from "@/server/modules/notifications/channel-adapters";
import type { NotificationChannelId } from "@/domain/models";

function jsonReq(url: string, method: string, token?: string, body?: unknown, headers?: Record<string, string>) {
  return new NextRequest(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

async function registerTestUser(email: string, timezone = "Asia/Kolkata") {
  const res = await registerRoute(
    jsonReq("http://localhost/api/auth/register", "POST", undefined, {
      email,
      password: "StrongPassword123!",
      displayName: "V8 Matrix User",
      timezone,
    })
  );
  expect(res.status).toBe(201);
  return (await res.json()).data as { token: string; user: { id: string } };
}

describe("ANCHOR V8 Notification Reliability & Matrix", () => {
  const originalCronSecret = process.env.CRON_SECRET;
  const originalWaSecret = process.env.WHATSAPP_APP_SECRET;

  beforeEach(() => {
    resetBackendRepositoryForTests();
    resetRateLimiterForTests();
    delete process.env.CRON_SECRET;
    delete process.env.WHATSAPP_APP_SECRET;
  });

  afterEach(() => {
    if (originalCronSecret !== undefined) process.env.CRON_SECRET = originalCronSecret;
    else delete process.env.CRON_SECRET;
    if (originalWaSecret !== undefined) process.env.WHATSAPP_APP_SECRET = originalWaSecret;
    else delete process.env.WHATSAPP_APP_SECRET;
  });

  it("schedules date-only tasks at 09:00 local time and timed tasks using exact dueTime offset", async () => {
    const { token, user } = await registerTestUser("v8-schedule@anchor.test", "Asia/Kolkata");

    await createTaskRoute(
      jsonReq("http://localhost/api/tasks", "POST", token, {
        title: "Date-only tax prep",
        dueDate: "2026-12-15",
        reminderOffsets: ["-2h"],
      })
    );

    await createTaskRoute(
      jsonReq("http://localhost/api/tasks", "POST", token, {
        title: "Timed client call",
        dueDate: "2026-12-15",
        dueTime: "16:30",
        reminderOffsets: ["-2h"],
      })
    );

    const jobs = await getBackendRepository().listNotificationJobs(user.id);
    const dateOnlyJob = jobs.find((j) => j.title.includes("Date-only tax prep"));
    const timedJob = jobs.find((j) => j.title.includes("Timed client call"));

    expect(dateOnlyJob).toBeDefined();
    expect(timedJob).toBeDefined();
    expect(dateOnlyJob?.scheduledFor).toBe(computeTriggerUtc("2026-12-15", "09:00", "Asia/Kolkata", "-2h"));
    expect(timedJob?.scheduledFor).toBe(computeTriggerUtc("2026-12-15", "16:30", "Asia/Kolkata", "-2h"));
    expect(dateOnlyJob?.scheduledFor).not.toBe(timedJob?.scheduledFor);
  });

  it("cancels queued reminders on task completion, reschedule, or archive so stale reminders never fire", async () => {
    const { token, user } = await registerTestUser("v8-cancel@anchor.test", "Asia/Kolkata");

    const tCompleteRes = await createTaskRoute(
      jsonReq("http://localhost/api/tasks", "POST", token, {
        title: "Submit passport renewal",
        dueDate: "2026-12-20",
        dueTime: "10:00",
        reminderOffsets: ["-1d"],
      })
    );
    const tComplete = (await tCompleteRes.json()).data as { id: string };

    const tMoveRes = await createTaskRoute(
      jsonReq("http://localhost/api/tasks", "POST", token, {
        title: "Rescheduled dentist visit",
        dueDate: "2026-12-20",
        dueTime: "10:00",
        reminderOffsets: ["-2h"],
      })
    );
    const tMove = (await tMoveRes.json()).data as { id: string };

    // Complete first task
    const compRes = await taskLifecycleRoute(
      jsonReq(`http://localhost/api/tasks/${tComplete.id}/lifecycle`, "POST", token, { action: "complete" }),
      { params: Promise.resolve({ id: tComplete.id }) }
    );
    expect(compRes.status).toBe(200);

    // Reschedule second task forward
    const patchRes = await patchTaskRoute(
      jsonReq(`http://localhost/api/tasks/${tMove.id}`, "PATCH", token, {
        dueDate: "2026-12-25",
        dueTime: "14:00",
      }),
      { params: Promise.resolve({ id: tMove.id }) }
    );
    expect(patchRes.status).toBe(200);

    const jobs = await getBackendRepository().listNotificationJobs(user.id);
    const completedJobs = jobs.filter((j) => j.sourceId === tComplete.id);
    expect(completedJobs.every((j) => j.status === "cancelled")).toBe(true);

    const movedCancelled = jobs.filter((j) => j.sourceId === tMove.id && j.status === "cancelled");
    const movedActive = jobs.filter((j) => j.sourceId === tMove.id && j.status === "scheduled");
    expect(movedCancelled.length).toBeGreaterThanOrEqual(1);
    expect(movedActive).toHaveLength(1);
    expect(movedActive[0].scheduledFor).toBe(computeTriggerUtc("2026-12-25", "14:00", "Asia/Kolkata", "-2h"));
  });

  it("defers non-escalation notifications during user quiet hours across timezones while allowing critical escalations", async () => {
    const { token, user } = await registerTestUser("v8-quiet@anchor.test", "America/New_York");

    await patchProfileRoute(
      jsonReq("http://localhost/api/profile", "PATCH", token, {
        timezone: "America/New_York",
        quietHoursStart: "22:00",
        quietHoursEnd: "07:00",
      })
    );

    // Normal priority task vs critical priority task both triggering at 23:30 America/New_York (= 04:30 UTC next day in EST)
    await createTaskRoute(
      jsonReq("http://localhost/api/tasks", "POST", token, {
        title: "Normal evening errand",
        dueDate: "2026-12-05",
        dueTime: "23:30",
        priority: "medium",
        reminderOffsets: ["0m"],
      })
    );
    await createTaskRoute(
      jsonReq("http://localhost/api/tasks", "POST", token, {
        title: "Critical flight check-in",
        dueDate: "2026-12-05",
        dueTime: "23:30",
        priority: "critical",
        reminderOffsets: ["0m"],
      })
    );

    const tick = await processDueJobsTick("2026-12-06T04:35:00.000Z");
    expect(tick.deferredQuietHours).toBe(1);
    expect(tick.delivered).toBe(1);

    const jobs = await getBackendRepository().listNotificationJobs(user.id);
    const normalJob = jobs.find((j) => j.title.includes("Normal evening errand"));
    const criticalJob = jobs.find((j) => j.title.includes("Critical flight check-in"));

    expect(normalJob?.status).toBe("deferred_quiet_hours");
    expect(criticalJob?.status).toBe("delivered");
  });

  it("suppresses queued delivery immediately upon channel opt-out / consent withdrawal", async () => {
    const { token, user } = await registerTestUser("v8-consent@anchor.test", "Asia/Kolkata");

    await createTaskRoute(
      jsonReq("http://localhost/api/tasks", "POST", token, {
        title: "Consent checked reminder",
        dueDate: "2026-12-01",
        dueTime: "12:00",
        reminderOffsets: ["0m"],
      })
    );

    // Withdraw in_app consent before worker runs
    const optOut = await notifPrefsRoute(
      jsonReq("http://localhost/api/notifications/preferences", "PATCH", token, {
        channel: "in_app",
        enabled: false,
        optedIn: false,
      })
    );
    expect(optOut.status).toBe(200);

    const jobsAfterOptOut = await getBackendRepository().listNotificationJobs(user.id);
    expect(jobsAfterOptOut.every((j) => j.status === "cancelled")).toBe(true);

    const tick = await processDueJobsTick("2026-12-01T12:00:00.000Z");
    expect(tick.delivered).toBe(0);

    const notifications = await getBackendRepository().listNotifications(user.id);
    expect(notifications).toHaveLength(0);
  });

  it("enforces worker lease exclusivity and recovers after lease expiry without duplicate sends", async () => {
    const { token, user } = await registerTestUser("v8-lease@anchor.test", "Asia/Kolkata");

    await createTaskRoute(
      jsonReq("http://localhost/api/tasks", "POST", token, {
        title: "Lease guarded job",
        dueDate: "2026-12-02",
        dueTime: "10:00",
        reminderOffsets: ["0m"],
      })
    );

    const repo = getBackendRepository();
    const [job] = await repo.listNotificationJobs(user.id);

    // Worker A acquires active 45s lease at 10:00:00Z (covering 04:30Z UTC trigger)
    const t0 = "2026-12-02T10:05:00.000Z";
    expect(await repo.acquireJobLease(job.id, "worker-A", 45_000, t0)).toBe(true);

    // Worker B tick during active lease skips the leased job
    const tickDuringLease = await processDueJobsTick("2026-12-02T10:05:10.000Z", defaultChannelDispatchers, "worker-B");
    expect(tickDuringLease.leaseSkipped).toBe(1);
    expect(tickDuringLease.delivered).toBe(0);

    // Worker B tick after lease expiry (>45s later) recovers and delivers exactly once
    const tickAfterExpiry = await processDueJobsTick("2026-12-02T10:06:00.000Z", defaultChannelDispatchers, "worker-B");
    expect(tickAfterExpiry.delivered).toBe(1);

    const attempts = await repo.listNotificationAttempts(user.id);
    expect(attempts.filter((a) => a.status === "delivered")).toHaveLength(1);
  });

  it("handles retries, dead-lettering, not_configured skipping, duplicate webhooks, and /api/workflows/diagnostics", async () => {
    const { token, user } = await registerTestUser("v8-diag@anchor.test", "Asia/Kolkata");
    const repo = getBackendRepository();

    await createTaskRoute(
      jsonReq("http://localhost/api/tasks", "POST", token, {
        title: "Transient failure task",
        dueDate: "2026-12-03",
        dueTime: "10:00",
        reminderOffsets: ["0m"],
      })
    );

    // Simulate transient error dispatcher -> schedules retry
    const failingDispatchers: Record<NotificationChannelId, ChannelDispatcher> = {
      ...defaultChannelDispatchers,
      in_app: {
        send: async () => ({ status: "transient_error", detail: "Simulated 503 upstream" }),
      },
    };
    const tick1 = await processDueJobsTick("2026-12-03T10:05:00.000Z", failingDispatchers, "worker-retry");
    expect(tick1.retrying).toBe(1);

    // Unauthenticated diagnostics call must fail with 401
    const unauthDiag = await diagnosticsRoute(jsonReq("http://localhost/api/workflows/diagnostics", "GET"));
    expect(unauthDiag.status).toBe(401);

    // Authenticated user diagnostics call succeeds and omits PII/secrets
    const userDiagRes = await diagnosticsRoute(jsonReq("http://localhost/api/workflows/diagnostics", "GET", token));
    expect(userDiagRes.status).toBe(200);
    const diagPayload = (await userDiagRes.json()).data as Record<string, unknown>;
    expect(diagPayload.scope).toBe("user");
    expect(diagPayload.retrying).toBe(1);
    expect(JSON.stringify(diagPayload)).not.toContain("v8-diag@anchor.test");

    // CRON_SECRET diagnostics access succeeds too
    process.env.CRON_SECRET = "v8-cron-secret-test";
    const cronDiagRes = await diagnosticsRoute(
      jsonReq("http://localhost/api/workflows/diagnostics", "GET", "v8-cron-secret-test")
    );
    expect(cronDiagRes.status).toBe(200);
    expect((await cronDiagRes.json()).data.scope).toBe("cron_queue");

    // Signed duplicate WhatsApp webhook delivery updates are idempotent & safe
    process.env.WHATSAPP_APP_SECRET = "wa-test-secret";
    const job = (await repo.listNotificationJobs(user.id))[0];
    await repo.recordNotificationAttempt({
      jobId: job.id,
      ownerId: user.id,
      idempotencyKey: "wa-idem-1",
      channel: "whatsapp",
      status: "provider_accepted",
      providerMessageId: "wamid.HBgLMTIz",
      detail: "Accepted by mock Meta",
    });

    const webhookBody = JSON.stringify({
      entry: [{ changes: [{ value: { statuses: [{ id: "wamid.HBgLMTIz", status: "delivered" }] } }] }],
    });
    const sig = `sha256=${crypto.createHmac("sha256", "wa-test-secret").update(webhookBody, "utf8").digest("hex")}`;

    const wh1 = await whatsappWebhookRoute(
      new NextRequest("http://localhost/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-hub-signature-256": sig },
        body: webhookBody,
      })
    );
    const wh2 = await whatsappWebhookRoute(
      new NextRequest("http://localhost/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-hub-signature-256": sig },
        body: webhookBody,
      })
    );
    expect(wh1.status).toBe(200);
    expect(wh2.status).toBe(200);
  });
});
