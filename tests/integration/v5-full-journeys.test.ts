import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { resetBackendRepositoryForTests } from "@/server/db";
import { resetRateLimiterForTests } from "@/server/security/rate-limit";
import { GET as healthRoute } from "@/app/api/health/route";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { POST as createTaskRoute, GET as listTasksRoute } from "@/app/api/tasks/route";
import { PATCH as patchTaskRoute, DELETE as deleteTaskRoute } from "@/app/api/tasks/[id]/route";
import { POST as taskLifecycleRoute } from "@/app/api/tasks/[id]/lifecycle/route";
import { POST as createProjectRoute } from "@/app/api/projects/route";
import { POST as projectLifecycleRoute } from "@/app/api/projects/[id]/lifecycle/route";
import { POST as createCalendarRoute } from "@/app/api/calendar/route";
import { POST as schedulePlanRoute } from "@/app/api/planning/schedule/route";
import { POST as focusRoute } from "@/app/api/focus/route";
import { GET as inboxListRoute } from "@/app/api/inbox/route";
import { POST as recoveryRoute } from "@/app/api/adaptive/recovery/route";
import { POST as createMemoryRoute } from "@/app/api/memory/route";
import { GET as memoryRecallRoute } from "@/app/api/memory-engine/recall/route";
import { POST as createReviewRoute, GET as listReviewsRoute } from "@/app/api/reviews/route";
import { GET as exportRoute } from "@/app/api/export/route";

function req(url: string, method: string, token?: string, body?: unknown): NextRequest {
  return new NextRequest(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("ANCHOR V5 Fullstack Integration & End-to-End Journeys", () => {
  beforeEach(() => {
    resetBackendRepositoryForTests();
    resetRateLimiterForTests();
  });

  it("verifies /api/health returns canonical providers readiness shape consumed by AnchorProvider", async () => {
    const res = await healthRoute();
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; data: { providers: Record<string, boolean>; status: string } };
    expect(json.ok).toBe(true);
    expect(json.data.status).toBe("healthy");
    expect(typeof json.data.providers.gemini).toBe("boolean");
    expect(typeof json.data.providers.googleOAuth).toBe("boolean");
    expect(typeof json.data.providers.email).toBe("boolean");
  });

  it("executes full V5 user journey: register -> task + hard due vs planned -> project + Future-Me checkpoint -> focus + distraction parking -> calendar conflict -> recovery -> review -> export", async () => {
    const reg = await registerRoute(
      req("http://localhost/api/auth/register", "POST", undefined, {
        email: "v5journey@anchor.test",
        password: "StrongPassword123!",
        displayName: "V5 Journey User",
        timezone: "Asia/Kolkata",
      })
    );
    expect(reg.status).toBe(201);
    const { token } = (await reg.json()).data as { token: string };

    // 1. Manual task creation with distinct hard dueDate & plannedDate
    const t1Res = await createTaskRoute(
      req("http://localhost/api/tasks", "POST", token, {
        title: "Write thesis literature chapter",
        dueDate: "2026-12-10",
        plannedDate: "2026-12-01",
        estimatedMinutes: 60,
        priority: "high",
      })
    );
    expect(t1Res.status).toBe(201);
    const t1 = (await t1Res.json()).data;

    const t2Res = await createTaskRoute(
      req("http://localhost/api/tasks", "POST", token, {
        title: "Buy train ticket",
        plannedDate: "2026-12-01",
        estimatedMinutes: 15,
        priority: "low",
      })
    );
    expect(t2Res.status).toBe(201);
    const t2 = (await t2Res.json()).data;

    // 2. Postpone plannedDate ONLY — hard dueDate must stay intact!
    const postRes = await taskLifecycleRoute(
      req(`http://localhost/api/tasks/${t1.id}/lifecycle`, "POST", token, {
        action: "postpone",
        newPlannedDate: "2026-12-02",
        reason: "not_enough_time",
      }),
      { params: Promise.resolve({ id: t1.id }) }
    );
    expect(postRes.status).toBe(200);
    const updatedT1 = (await postRes.json()).data;
    expect(updatedT1.plannedDate).toBe("2026-12-02");
    expect(updatedT1.dueDate).toBe("2026-12-10");

    // 3. Project + Future-Me Checkpoint persistence
    const projRes = await createProjectRoute(
      req("http://localhost/api/projects", "POST", token, {
        title: "Thesis Submission",
        desiredOutcome: "Submit final PDF before deadline",
      })
    );
    expect(projRes.status).toBe(201);
    const proj = (await projRes.json()).data;

    const cpRes = await projectLifecycleRoute(
      req(`http://localhost/api/projects/${proj.id}/lifecycle`, "POST", token, {
        action: "checkpoint",
        whatWasDone: "Outlined section 1",
        whereStopped: "Halfway through section 2 citations",
        whatRemains: "Complete section 2 and proofread",
        exactNextAction: "Verify Smith 2024 BibTeX entry",
      }),
      { params: Promise.resolve({ id: proj.id }) }
    );
    expect(cpRes.status).toBe(200);
    const cpProj = (await cpRes.json()).data;
    expect(cpProj.checkpoint.exactNextAction).toBe("Verify Smith 2024 BibTeX entry");

    // 4. Focus session automatically routes parked distractions to Brain Inbox
    const focusRes = await focusRoute(
      req("http://localhost/api/focus", "POST", token, {
        taskId: t1.id,
        taskTitle: t1.title,
        plannedMinutes: 25,
        elapsedSeconds: 1200,
        startedAt: "2026-12-01T10:00:00.000Z",
        parkedDistractions: ["Renew library card tomorrow"],
      })
    );
    expect(focusRes.status).toBe(201);

    const inboxAfterFocus = await inboxListRoute(req("http://localhost/api/inbox", "GET", token));
    const inboxData = (await inboxAfterFocus.json()).data;
    expect(inboxData.items.some((c: { rawText: string; sourceType: string }) => c.rawText === "Renew library card tomorrow" && c.sourceType === "distraction")).toBe(true);

    // 5. Calendar overlapping blocks trigger deterministic conflict detection
    await createCalendarRoute(
      req("http://localhost/api/calendar", "POST", token, {
        title: "Seminar",
        kind: "event",
        date: "2026-12-01",
        startTime: "10:00",
        endTime: "11:30",
        isFixed: true,
      })
    );
    await createCalendarRoute(
      req("http://localhost/api/calendar", "POST", token, {
        title: "Lab Sync",
        kind: "event",
        date: "2026-12-01",
        startTime: "11:00",
        endTime: "12:00",
        isFixed: true,
      })
    );
    const planRes = await schedulePlanRoute(
      req("http://localhost/api/planning/schedule", "POST", token, { date: "2026-12-01" })
    );
    expect(planRes.status).toBe(200);
    const planJson = (await planRes.json()).data;
    expect(planJson.conflicts.length).toBeGreaterThanOrEqual(1);

    // 6. Recovery mode defers unkept tasks without corrupting hard deadlines
    const recRes = await recoveryRoute(
      req("http://localhost/api/adaptive/recovery", "POST", token, {
        todayDate: "2026-12-01",
        keepIds: [t1.id],
        moveToDate: "2026-12-05",
      })
    );
    expect(recRes.status).toBe(200);
    const tasksAfterRecovery = (await (await listTasksRoute(req("http://localhost/api/tasks", "GET", token))).json()).data.items;
    const t2Updated = tasksAfterRecovery.find((x: { id: string }) => x.id === t2.id);
    expect(t2Updated.plannedDate).toBe("2026-12-05");

    // 7. Memory recall & Review submission & full Workspace export
    await createMemoryRoute(
      req("http://localhost/api/memory", "POST", token, {
        kind: "decision",
        title: "Use local BibTeX file",
        content: "Keep bibliography inside /refs.bib",
      })
    );
    const recallRes = await memoryRecallRoute(req("http://localhost/api/memory-engine/recall?q=BibTeX", "GET", token));
    expect(recallRes.status).toBe(200);
    const recallJson = (await recallRes.json()).data;
    expect(recallJson.totalMatches).toBeGreaterThanOrEqual(1);
    expect(recallJson.citations.length).toBeGreaterThanOrEqual(1);

    const revRes = await createReviewRoute(
      req("http://localhost/api/reviews", "POST", token, {
        kind: "daily",
        date: "2026-12-01",
        wins: ["Outlined thesis"],
        energyRating: 4,
      })
    );
    expect(revRes.status).toBe(201);
    const revList = (await (await listReviewsRoute(req("http://localhost/api/reviews", "GET", token))).json()).data;
    expect(revList.reviews).toHaveLength(1);

    const expRes = await exportRoute(req("http://localhost/api/export", "GET", token));
    expect(expRes.status).toBe(200);
    const expData = (await expRes.json()).data;
    expect(expData.tasks.length).toBeGreaterThanOrEqual(2);
    expect(expData.projects).toHaveLength(1);

    // 8. Delete & edit task check
    await patchTaskRoute(req(`http://localhost/api/tasks/${t2.id}`, "PATCH", token, { title: "Buy express train ticket" }), {
      params: Promise.resolve({ id: t2.id }),
    });
    const delRes = await deleteTaskRoute(req(`http://localhost/api/tasks/${t2.id}`, "DELETE", token), {
      params: Promise.resolve({ id: t2.id }),
    });
    expect(delRes.status).toBe(200);
  });
});
