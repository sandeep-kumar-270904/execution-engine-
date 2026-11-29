import { beforeEach, describe, expect, it } from "vitest";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { POST as inboxCreate } from "@/app/api/inbox/route";
import { POST as inboxConfirm } from "@/app/api/inbox/[id]/confirm/route";
import { POST as tasksCreate } from "@/app/api/tasks/route";
import { POST as taskLifecycle } from "@/app/api/tasks/[id]/lifecycle/route";
import { POST as projCreate } from "@/app/api/projects/route";
import { POST as projLifecycle } from "@/app/api/projects/[id]/lifecycle/route";
import { POST as calCreate } from "@/app/api/calendar/route";
import { POST as schedulePost } from "@/app/api/planning/schedule/route";
import { POST as aiBreakdown } from "@/app/api/ai/breakdown/route";
import { GET as workflowRunsGet } from "@/app/api/workflows/runs/route";
import { getBackendRepository, resetBackendRepositoryForTests } from "@/server/db";
import {
  processDueJobsTick,
  scheduleDailySummaryAndEscalations,
} from "@/server/modules/workflow/workflow-engine";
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

describe("Extended Intelligence Engines, Recurring Tasks, Dependencies & Monitoring", () => {
  let token = "";
  let userId = "";

  beforeEach(async () => {
    resetBackendRepositoryForTests();
    resetRateLimiterForTests();
    const res = await registerRoute(
      req("http://localhost/api/auth/register", "POST", {
        email: "extended@example.edu",
        password: "Password123!",
        displayName: "Extended Tester",
      })
    );
    const data = (await res.json()).data;
    token = data.token;
    userId = data.user.id;
  });

  it("spawns next occurrence when completing a recurring task and validates confirmation gate on AI breakdown", async () => {
    const tRes = await tasksCreate(
      req(
        "http://localhost/api/tasks",
        "POST",
        {
          title: "Weekly Systems Reading",
          recurrenceLabel: "weekly",
          plannedDate: "2026-11-29",
          dueDate: "2026-11-29",
          priority: "high",
        },
        token
      )
    );
    const task = (await tRes.json()).data;

    // AI Breakdown without confirmApply returns preview only
    const previewRes = await aiBreakdown(
      req("http://localhost/api/ai/breakdown", "POST", { taskId: task.id, confirmApply: false }, token)
    );
    const preview = (await previewRes.json()).data;
    expect(preview.applied).toBe(false);
    expect(preview.requiresConfirmation).toBe(true);
    expect(preview.proposedSubtasks).toHaveLength(3);

    // Confirming breakdown mutates task
    const applyRes = await aiBreakdown(
      req("http://localhost/api/ai/breakdown", "POST", { taskId: task.id, confirmApply: true }, token)
    );
    expect((await applyRes.json()).data.task.subtasks).toHaveLength(3);

    // Completing recurring task spawns next week's occurrence
    const compRes = await taskLifecycle(
      req(`http://localhost/api/tasks/${task.id}/lifecycle`, "POST", { action: "complete" }, token),
      { params: Promise.resolve({ id: task.id }) }
    );
    const compData = (await compRes.json()).data;
    expect(compData.task.status).toBe("completed");
    expect(compData.nextOccurrence.plannedDate).toBe("2026-12-06");
  });

  it("confirms inbox brain dump into tasks/notes/loops and revives stalled projects", async () => {
    const capRes = await inboxCreate(
      req("http://localhost/api/inbox", "POST", { rawText: "Draft thesis and follow up with Prof" }, token)
    );
    const cap = (await capRes.json()).data;

    const confRes = await inboxConfirm(
      req(
        `http://localhost/api/inbox/${cap.id}/confirm`,
        "POST",
        {
          candidates: [
            { title: "Draft thesis", itemType: "task", selected: true },
            { title: "Follow up with Prof", itemType: "follow_up", selected: true },
            { title: "Thesis architecture note", itemType: "note", selected: true },
          ],
        },
        token
      ),
      { params: Promise.resolve({ id: cap.id }) }
    );
    expect(confRes.status).toBe(201);
    const confData = (await confRes.json()).data;
    expect(confData.createdTasks).toHaveLength(2);
    expect(confData.createdLoops).toHaveLength(1);
    expect(confData.createdMemories).toHaveLength(1);

    const pRes = await projCreate(
      req("http://localhost/api/projects", "POST", { title: "Thesis", status: "stalled" }, token)
    );
    const proj = (await pRes.json()).data;
    const revRes = await projLifecycle(
      req(
        `http://localhost/api/projects/${proj.id}/lifecycle`,
        "POST",
        { action: "revive", nextActionTitle: "Outline Chapter 2" },
        token
      ),
      { params: Promise.resolve({ id: proj.id }) }
    );
    const revData = (await revRes.json()).data;
    expect(revData.project.status).toBe("active");
    expect(revData.nextActionTask.title).toBe("Outline Chapter 2");
  });

  it("detects calendar conflicts, ranks priorities, enforces job dependencies, and schedules daily summaries + escalations", async () => {
    await calCreate(
      req(
        "http://localhost/api/calendar",
        "POST",
        { title: "Event A", kind: "event", date: "2026-11-29", startTime: "10:00", endTime: "11:00", isFixed: true },
        token
      )
    );
    await calCreate(
      req(
        "http://localhost/api/calendar",
        "POST",
        { title: "Event B", kind: "work_session", date: "2026-11-29", startTime: "10:30", endTime: "11:30", isFixed: false },
        token
      )
    );
    await tasksCreate(
      req(
        "http://localhost/api/tasks",
        "POST",
        { title: "Urgent Deadline", dueDate: "2026-11-29", plannedDate: "2026-11-29", priority: "critical", isTopPriority: true },
        token
      )
    );

    const schedRes = await schedulePost(
      req("http://localhost/api/planning/schedule", "POST", { date: "2026-11-29" }, token)
    );
    const sched = (await schedRes.json()).data;
    expect(sched.conflicts).toHaveLength(1);
    expect(sched.rankedPriorities[0].title).toBe("Urgent Deadline");

    // Job dependency DAG test
    const repo = getBackendRepository();
    const parentJob = await repo.createNotificationJob({
      ownerId: userId,
      sourceKind: "daily_summary",
      sourceId: userId,
      channel: "in_app",
      notifType: "daily_plan",
      title: "Parent Job",
      body: "Runs first",
      reason: "DAG parent",
      idempotencyKey: "dag-parent-1",
      scheduledFor: "2026-11-29T06:00:00.000Z", // 11:30 IST
      status: "scheduled",
      attemptCount: 0,
      maxAttempts: 2,
    });
    const childJob = await repo.createNotificationJob({
      ownerId: userId,
      sourceKind: "daily_summary",
      sourceId: userId,
      channel: "in_app",
      notifType: "daily_plan",
      title: "Child Job",
      body: "Runs only after parent",
      reason: "DAG child",
      idempotencyKey: "dag-child-1",
      dependsOnJobId: parentJob.id,
      scheduledFor: "2026-11-29T05:00:00.000Z", // Earlier timestamp, but blocked by parent!
      status: "scheduled",
      attemptCount: 0,
      maxAttempts: 2,
    });

    // At 10:45 IST (05:15 UTC): child is due, parent is NOT due yet -> child waits!
    const t1 = await processDueJobsTick("2026-11-29T05:15:00.000Z");
    expect(t1.waitingOnDependency).toBe(1);
    const childWhileWaiting = (await repo.listNotificationJobs(userId)).find((j) => j.id === childJob.id)!;
    expect(childWhileWaiting.status).toBe("scheduled");

    // At 12:00 IST (06:30 UTC): parent runs first, then second tick delivers child!
    const t2 = await processDueJobsTick("2026-11-29T06:30:00.000Z");
    expect(t2.delivered).toBeGreaterThanOrEqual(1);
    const t3 = await processDueJobsTick("2026-11-29T06:31:00.000Z");
    expect(t3.delivered).toBeGreaterThanOrEqual(0);
    const childFinal = (await repo.listNotificationJobs(userId)).find((j) => j.id === childJob.id)!;
    expect(childFinal.status).toBe("delivered");

    // Daily summary + deadline escalation generation & monitoring metrics
    const gen = await scheduleDailySummaryAndEscalations(userId, "2026-11-29");
    expect(gen.summaryJob).not.toBeNull();
    expect(gen.escalationJobs.length).toBeGreaterThanOrEqual(1);

    const runsRes = await workflowRunsGet(req("http://localhost/api/workflows/runs", "GET", undefined, token));
    const runsData = (await runsRes.json()).data;
    expect(runsData.metrics.totalJobs).toBeGreaterThanOrEqual(3);
  });

  it("returns clean validation error JSON without leaking stack traces", async () => {
    const badRes = await tasksCreate(
      req("http://localhost/api/tasks", "POST", { title: "" }, token)
    );
    expect(badRes.status).toBe(400);
    const errJson = await badRes.json();
    expect(errJson.ok).toBe(false);
    expect(errJson.error.code).toBe("VALIDATION_ERROR");
    expect(JSON.stringify(errJson)).not.toContain("node_modules");
  });
});
