import { beforeEach, describe, expect, it } from "vitest";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { POST as tasksCreate } from "@/app/api/tasks/route";
import { POST as taskLifecycle } from "@/app/api/tasks/[id]/lifecycle/route";
import { PATCH as channelPrefsPatch } from "@/app/api/notifications/preferences/route";
import { POST as notifTestRoute } from "@/app/api/notifications/test/route";
import { getBackendRepository, resetBackendRepositoryForTests } from "@/server/db";
import { defaultChannelDispatchers, type ChannelDispatcher } from "@/server/modules/notifications/channel-adapters";
import { isWithinQuietHours } from "@/server/modules/workflow/timezone";
import { processDueJobsTick } from "@/server/modules/workflow/workflow-engine";
import { resetRateLimiterForTests } from "@/server/security/rate-limit";

function req(url: string, method: string, body?: unknown, token?: string) {
  return new Request(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("Durable Workflow & Notification Engine", () => {
  let token = "";
  let userId = "";

  beforeEach(async () => {
    resetBackendRepositoryForTests();
    resetRateLimiterForTests();
    const res = await registerRoute(
      req("http://localhost/api/auth/register", "POST", {
        email: "worker-test@example.edu",
        password: "Password123!",
        displayName: "Worker Tester",
        timezone: "Asia/Kolkata",
      })
    );
    const data = (await res.json()).data;
    token = data.token;
    userId = data.user.id;
  });

  it("evaluates overnight quiet hours accurately in user timezone", () => {
    // 23:00 IST = 17:30 UTC -> inside 22:30-07:00 quiet hours
    expect(isWithinQuietHours("2026-11-29T17:30:00.000Z", "Asia/Kolkata", "22:30", "07:00")).toBe(true);
    // 11:00 IST = 05:30 UTC -> outside quiet hours
    expect(isWithinQuietHours("2026-11-29T05:30:00.000Z", "Asia/Kolkata", "22:30", "07:00")).toBe(false);
  });

  it("prevents duplicate jobs via idempotency keys and cancels pending reminders when task completes", async () => {
    const repo = getBackendRepository();
    const taskRes = await tasksCreate(
      req(
        "http://localhost/api/tasks",
        "POST",
        {
          title: "Submit scholarship form",
          dueDate: "2026-12-01",
          dueTime: "17:00",
          reminderOffsets: ["-1d", "-2h"],
        },
        token
      )
    );
    const task = (await taskRes.json()).data;

    const jobsBefore = await repo.listNotificationJobs(userId);
    expect(jobsBefore).toHaveLength(2);

    // Duplicate job creation with identical idempotencyKey returns existing job
    const dup = await repo.createNotificationJob({
      ownerId: userId,
      sourceKind: "task",
      sourceId: task.id,
      channel: "in_app",
      notifType: "deadline",
      title: "Dup",
      body: "Dup",
      reason: "Dup",
      idempotencyKey: jobsBefore[0].idempotencyKey,
      scheduledFor: jobsBefore[0].scheduledFor,
      status: "scheduled",
      attemptCount: 0,
      maxAttempts: 4,
    });
    expect(dup.id).toBe(jobsBefore[0].id);
    expect(await repo.listNotificationJobs(userId)).toHaveLength(2);

    // Completing task cancels pending jobs automatically
    await taskLifecycle(
      req(`http://localhost/api/tasks/${task.id}/lifecycle`, "POST", { action: "complete" }, token),
      { params: Promise.resolve({ id: task.id }) }
    );
    const jobsAfter = await repo.listNotificationJobs(userId);
    expect(jobsAfter.every((j) => j.status === "cancelled")).toBe(true);
  });

  it("defers non-critical jobs during quiet hours and dispatches during active hours", async () => {
    const repo = getBackendRepository();
    await repo.createNotificationJob({
      ownerId: userId,
      sourceKind: "daily_summary",
      sourceId: userId,
      channel: "in_app",
      notifType: "daily_plan",
      title: "Evening Check",
      body: "Check open loops",
      reason: "Scheduled check",
      idempotencyKey: "quiet-test-1",
      scheduledFor: "2026-11-29T17:30:00.000Z", // 23:00 IST
      status: "scheduled",
      attemptCount: 0,
      maxAttempts: 3,
    });

    const tickQuiet = await processDueJobsTick("2026-11-29T17:30:00.000Z");
    expect(tickQuiet.deferredQuietHours).toBe(1);
    expect(tickQuiet.delivered).toBe(0);

    const jobs = await repo.listNotificationJobs(userId);
    expect(jobs[0].status).toBe("deferred_quiet_hours");

    // Next morning 08:00 IST = 02:30 UTC
    const tickMorning = await processDueJobsTick("2026-11-30T02:30:00.000Z");
    expect(tickMorning.delivered).toBe(1);
    const notifs = await repo.listNotifications(userId);
    expect(notifs).toHaveLength(1);
  });

  it("handles transient provider failures with exponential backoff and dead-lettering, and honors channel opt-out", async () => {
    const repo = getBackendRepository();

    // Opt-in to WhatsApp then test transient failures with mock dispatcher
    await channelPrefsPatch(
      req(
        "http://localhost/api/notifications/preferences",
        "PATCH",
        { channel: "whatsapp", optedIn: true, destinationHint: "+919800000000" },
        token
      )
    );

    const job = await repo.createNotificationJob({
      ownerId: userId,
      sourceKind: "daily_summary",
      sourceId: userId,
      channel: "whatsapp",
      notifType: "deadline",
      title: "Test Backoff",
      body: "Retry test",
      reason: "Test",
      idempotencyKey: "retry-backoff-1",
      scheduledFor: "2026-11-29T05:30:00.000Z",
      status: "scheduled",
      attemptCount: 0,
      maxAttempts: 2,
    });

    const failingWaDispatcher: ChannelDispatcher = {
      async send() {
        return { status: "transient_error", detail: "Mock 429 rate limited" };
      },
    };

    const tick1 = await processDueJobsTick("2026-11-29T05:30:00.000Z", {
      ...defaultChannelDispatchers,
      whatsapp: failingWaDispatcher,
    });
    expect(tick1.retrying).toBe(1);

    const jobAfter1 = (await repo.listNotificationJobs(userId)).find((j) => j.id === job.id)!;
    expect(jobAfter1.status).toBe("failed_retrying");
    expect(jobAfter1.nextRetryAt).toBeDefined();

    // Second failure hits maxAttempts=2 -> dead_letter
    const tick2 = await processDueJobsTick(jobAfter1.nextRetryAt!, {
      ...defaultChannelDispatchers,
      whatsapp: failingWaDispatcher,
    });
    expect(tick2.deadLettered).toBe(1);
    const jobAfter2 = (await repo.listNotificationJobs(userId)).find((j) => j.id === job.id)!;
    expect(jobAfter2.status).toBe("dead_letter");

    // Truthful unconfigured check via /api/notifications/test
    const testWa = await notifTestRoute(
      req("http://localhost/api/notifications/test", "POST", { channel: "whatsapp" }, token)
    );
    const attempt = (await testWa.json()).data.attempt;
    expect(attempt.status).toBe("not_configured_skipped");

    // Opting out immediately cancels any pending jobs
    const pendingJob = await repo.createNotificationJob({
      ownerId: userId,
      sourceKind: "daily_summary",
      sourceId: userId,
      channel: "whatsapp",
      notifType: "deadline",
      title: "Should cancel on opt-out",
      body: "Body",
      reason: "Test",
      idempotencyKey: "optout-cancel-1",
      scheduledFor: "2026-12-05T05:30:00.000Z",
      status: "scheduled",
      attemptCount: 0,
      maxAttempts: 3,
    });

    await channelPrefsPatch(
      req("http://localhost/api/notifications/preferences", "PATCH", { channel: "whatsapp", optedIn: false }, token)
    );
    const cancelledJob = (await repo.listNotificationJobs(userId)).find((j) => j.id === pendingJob.id)!;
    expect(cancelledJob.status).toBe("cancelled");
  });
});
