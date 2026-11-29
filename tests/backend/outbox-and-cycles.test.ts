import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { getBackendRepository, resetBackendRepositoryForTests } from "@/server/db";
import { resetRateLimiterForTests } from "@/server/security/rate-limit";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { GET as listTasksRoute, POST as createTaskRoute } from "@/app/api/tasks/route";
import { PATCH as updateTaskRoute } from "@/app/api/tasks/[id]/route";
import { GET as capacityRoute } from "@/app/api/planning/capacity/route";
import { GET as exportRoute } from "@/app/api/export/route";
import { DELETE as deleteProfileRoute } from "@/app/api/profile/route";
import { processDueJobsTick } from "@/server/modules/workflow/workflow-engine";

function authReq(url: string, token: string, method = "GET", body?: unknown): NextRequest {
  return new NextRequest(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe("ANCHOR Dependency Cycles, Transactional Outbox, Job Leases & Zero-AI Core Completion", () => {
  beforeEach(() => {
    resetBackendRepositoryForTests();
    resetRateLimiterForTests();
  });

  it("rejects self-dependencies and multi-hop circular task dependencies (400 DEPENDENCY_CYCLE_DETECTED)", async () => {
    const reg = await registerRoute(
      new NextRequest("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "cycles@anchor.test",
          password: "StrongPassword123!",
          displayName: "Cycles User",
        }),
      })
    );
    const { token } = (await reg.json()).data as { token: string };

    const t1Res = await createTaskRoute(
      authReq("http://localhost/api/tasks", token, "POST", { title: "Task A", plannedDate: "2026-12-01" })
    );
    expect(t1Res.status).toBe(201);
    const t1 = (await t1Res.json()).data;

    const t2Res = await createTaskRoute(
      authReq("http://localhost/api/tasks", token, "POST", {
        title: "Task B",
        plannedDate: "2026-12-01",
        dependsOnIds: [t1.id],
      })
    );
    expect(t2Res.status).toBe(201);
    const t2 = (await t2Res.json()).data;

    // Self-dependency rejected
    const selfCycle = await updateTaskRoute(
      authReq(`http://localhost/api/tasks/${t1.id}`, token, "PATCH", { dependsOnIds: [t1.id] }),
      { params: Promise.resolve({ id: t1.id }) }
    );
    expect(selfCycle.status).toBe(400);

    // Circular A -> B -> A rejected
    const twoHopCycle = await updateTaskRoute(
      authReq(`http://localhost/api/tasks/${t1.id}`, token, "PATCH", { dependsOnIds: [t2.id] }),
      { params: Promise.resolve({ id: t1.id }) }
    );
    expect(twoHopCycle.status).toBe(400);
    const cycleErr = await twoHopCycle.json();
    expect(cycleErr.error.code).toBe("DEPENDENCY_CYCLE_DETECTED");
  });

  it("emits transactional outbox events, processes them on worker tick, and prevents double-lease on jobs", async () => {
    const reg = await registerRoute(
      new NextRequest("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "outbox@anchor.test",
          password: "StrongPassword123!",
          displayName: "Outbox User",
        }),
      })
    );
    const { token, user } = (await reg.json()).data as { token: string; user: { id: string } };

    const created = await createTaskRoute(
      authReq("http://localhost/api/tasks", token, "POST", {
        title: "Pay electricity bill",
        dueDate: "2026-12-01",
        dueTime: "10:00",
        reminderOffsets: ["-15m"],
      })
    );
    expect(created.status).toBe(201);

    const repo = getBackendRepository();
    const outboxBefore = await repo.listOutboxEvents(user.id);
    expect(outboxBefore.length).toBeGreaterThanOrEqual(1);
    expect(outboxBefore[0].status).toBe("pending");

    // Pre-acquire lease by another worker to simulate contention
    const jobs = await repo.listNotificationJobs(user.id);
    expect(jobs.length).toBeGreaterThanOrEqual(1);
    const tickAt = new Date(Date.parse(jobs[0].scheduledFor) + 60_000).toISOString();
    const leasedByOther = await repo.acquireJobLease(
      jobs[0].id,
      "other-worker-99",
      120_000,
      tickAt
    );
    expect(leasedByOther).toBe(true);

    const tick1 = await processDueJobsTick(tickAt, undefined, "worker-A");
    expect(tick1.outboxProcessed).toBeGreaterThanOrEqual(1);
    expect(tick1.leaseSkipped).toBe(1);

    // Same worker ("other-worker-99") can process after lease holder ticks
    const tick2 = await processDueJobsTick(tickAt, undefined, "other-worker-99");
    expect(tick2.delivered).toBeGreaterThanOrEqual(1);

    const outboxAfter = await repo.listOutboxEvents(user.id);
    expect(outboxAfter.every((e) => e.status === "processed")).toBe(true);
  });

  it("Section 50.3: runs complete core execution workflow with zero AI key and zero Google credentials", async () => {
    const reg = await registerRoute(
      new NextRequest("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "zero-ai@anchor.test",
          password: "StrongPassword123!",
          displayName: "Offline Core User",
        }),
      })
    );
    expect(reg.status).toBe(201);
    const { token } = (await reg.json()).data as { token: string };

    const createRes = await createTaskRoute(
      authReq("http://localhost/api/tasks", token, "POST", {
        title: "Offline Deterministic Task",
        plannedDate: "2026-12-02",
        estimatedMinutes: 30,
      })
    );
    expect(createRes.status).toBe(201);

    const listRes = await listTasksRoute(authReq("http://localhost/api/tasks", token, "GET"));
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()).data;
    expect(listJson.total).toBe(1);

    const capRes = await capacityRoute(authReq("http://localhost/api/planning/capacity?date=2026-12-02", token, "GET"));
    expect(capRes.status).toBe(200);

    const expRes = await exportRoute(authReq("http://localhost/api/export", token, "GET"));
    expect(expRes.status).toBe(200);

    const delRes = await deleteProfileRoute(
      authReq("http://localhost/api/profile", token, "DELETE", { confirmDelete: true })
    );
    expect(delRes.status).toBe(200);
  });
});
