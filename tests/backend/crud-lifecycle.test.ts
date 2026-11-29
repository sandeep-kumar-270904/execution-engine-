import { beforeEach, describe, expect, it } from "vitest";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { GET as tasksList, POST as tasksCreate } from "@/app/api/tasks/route";
import { DELETE as taskDelete, PATCH as taskPatch } from "@/app/api/tasks/[id]/route";
import { POST as taskLifecycle } from "@/app/api/tasks/[id]/lifecycle/route";
import { POST as tasksBulk } from "@/app/api/tasks/bulk/route";
import { GET as projList, POST as projCreate } from "@/app/api/projects/route";
import { PATCH as projPatch } from "@/app/api/projects/[id]/route";
import { GET as calList, POST as calCreate } from "@/app/api/calendar/route";
import { PATCH as calPatch } from "@/app/api/calendar/[id]/route";
import { GET as oppList, POST as oppCreate } from "@/app/api/opportunities/route";
import { GET as lifeAdminList, POST as lifeAdminCreate } from "@/app/api/life-admin/route";
import { GET as commitmentsList, POST as commitmentsCreate } from "@/app/api/commitments/route";
import { POST as goalCreate } from "@/app/api/development/goals/route";
import { POST as focusCreate } from "@/app/api/focus/route";
import { GET as inboxList } from "@/app/api/inbox/route";
import { GET as capacityGet } from "@/app/api/planning/capacity/route";
import { POST as aiOrganize } from "@/app/api/ai/organize/route";
import { GET as memoryRecall } from "@/app/api/memory-engine/recall/route";
import { POST as rulesEvaluate } from "@/app/api/rules/evaluate/route";
import { POST as recoveryApply } from "@/app/api/adaptive/recovery/route";
import { resetBackendRepositoryForTests } from "@/server/db";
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

describe("Backend Complete CRUD Lifecycle & Intelligence Engines", () => {
  let token = "";

  beforeEach(async () => {
    resetBackendRepositoryForTests();
    resetRateLimiterForTests();
    const res = await registerRoute(
      req("http://localhost/api/auth/register", "POST", {
        email: "aarav@example.edu",
        password: "StrongPassword99",
        displayName: "Aarav",
      })
    );
    token = (await res.json()).data.token;
  });

  it("executes full Task CRUD + postpone + split + duplicate + archive + restore + bulk + delete", async () => {
    const createRes = await tasksCreate(
      req(
        "http://localhost/api/tasks",
        "POST",
        {
          title: "Write distributed systems report",
          dueDate: "2026-12-01",
          plannedDate: "2026-11-29",
          estimatedMinutes: 60,
          tags: ["lab"],
        },
        token
      )
    );
    expect(createRes.status).toBe(201);
    const task = (await createRes.json()).data;

    // Edit
    const patchRes = await taskPatch(
      req(`http://localhost/api/tasks/${task.id}`, "PATCH", { title: "Write Lab 4 report" }, token),
      { params: Promise.resolve({ id: task.id }) }
    );
    expect((await patchRes.json()).data.title).toBe("Write Lab 4 report");

    // Postpone twice -> triggers rule evaluation
    await taskLifecycle(
      req(
        `http://localhost/api/tasks/${task.id}/lifecycle`,
        "POST",
        { action: "postpone", newPlannedDate: "2026-11-30", reason: "too_large" },
        token
      ),
      { params: Promise.resolve({ id: task.id }) }
    );
    const postpone2 = await taskLifecycle(
      req(
        `http://localhost/api/tasks/${task.id}/lifecycle`,
        "POST",
        { action: "postpone", newPlannedDate: "2026-12-01", reason: "did_not_know_how_to_start" },
        token
      ),
      { params: Promise.resolve({ id: task.id }) }
    );
    expect((await postpone2.json()).data.postponeCount).toBe(2);

    // Split & Duplicate
    const splitRes = await taskLifecycle(
      req(
        `http://localhost/api/tasks/${task.id}/lifecycle`,
        "POST",
        { action: "split", subtaskTitles: ["Open outline", "Draft Section 1"] },
        token
      ),
      { params: Promise.resolve({ id: task.id }) }
    );
    expect((await splitRes.json()).data.subtasks).toHaveLength(2);

    const dupRes = await taskLifecycle(
      req(`http://localhost/api/tasks/${task.id}/lifecycle`, "POST", { action: "duplicate" }, token),
      { params: Promise.resolve({ id: task.id }) }
    );
    const dupTask = (await dupRes.json()).data;
    expect(dupTask.title).toContain("(Copy)");

    // Archive & Restore
    await taskLifecycle(
      req(`http://localhost/api/tasks/${task.id}/lifecycle`, "POST", { action: "archive" }, token),
      { params: Promise.resolve({ id: task.id }) }
    );
    const activeList = await tasksList(req("http://localhost/api/tasks", "GET", undefined, token));
    expect((await activeList.json()).data.items.some((t: { id: string }) => t.id === task.id)).toBe(false);

    const archivedList = await tasksList(
      req("http://localhost/api/tasks?includeArchived=true", "GET", undefined, token)
    );
    expect((await archivedList.json()).data.items.some((t: { id: string }) => t.id === task.id)).toBe(true);

    await taskLifecycle(
      req(`http://localhost/api/tasks/${task.id}/lifecycle`, "POST", { action: "restore" }, token),
      { params: Promise.resolve({ id: task.id }) }
    );

    // Evaluate Personal Rules -> postpone rule fires
    const rulesRes = await rulesEvaluate(
      req("http://localhost/api/rules/evaluate", "POST", { todayDate: "2026-11-29" }, token)
    );
    const findings = (await rulesRes.json()).data.findings;
    expect(findings.find((f: { ruleId: string }) => f.ruleId === "rule-postpone-breakdown").triggered).toBe(true);

    // Bulk complete & Delete
    const bulkRes = await tasksBulk(
      req("http://localhost/api/tasks/bulk", "POST", { ids: [task.id, dupTask.id], action: "complete" }, token)
    );
    expect((await bulkRes.json()).data.affected).toBe(2);

    const delRes = await taskDelete(
      req(`http://localhost/api/tasks/${dupTask.id}`, "DELETE", undefined, token),
      { params: Promise.resolve({ id: dupTask.id }) }
    );
    expect(delRes.status).toBe(200);
  });

  it("supports CRUD across Projects, Calendar, Commitments, Life Admin, Opportunities, Goals, Focus, AI, Memory, Capacity & Recovery", async () => {
    const pRes = await projCreate(
      req("http://localhost/api/projects", "POST", { title: "Capstone", purpose: "Finish Raft" }, token)
    );
    const proj = (await pRes.json()).data;
    await projPatch(
      req(`http://localhost/api/projects/${proj.id}`, "PATCH", { status: "stalled" }, token),
      { params: Promise.resolve({ id: proj.id }) }
    );
    expect((await (await projList(req("http://localhost/api/projects", "GET", undefined, token))).json()).data.total).toBe(1);

    const cRes = await calCreate(
      req(
        "http://localhost/api/calendar",
        "POST",
        { title: "Prof Sync", kind: "event", date: "2026-11-29", startTime: "14:00", endTime: "14:45", isFixed: true },
        token
      )
    );
    const blk = (await cRes.json()).data;
    await calPatch(
      req(`http://localhost/api/calendar/${blk.id}`, "PATCH", { location: "Room 204" }, token),
      { params: Promise.resolve({ id: blk.id }) }
    );
    expect((await (await calList(req("http://localhost/api/calendar", "GET", undefined, token))).json()).data.total).toBe(1);

    await commitmentsCreate(
      req(
        "http://localhost/api/commitments",
        "POST",
        { kind: "waiting_on", title: "CSV benchmark", personOrOrg: "Kabir" },
        token
      )
    );
    expect((await (await commitmentsList(req("http://localhost/api/commitments", "GET", undefined, token))).json()).data.total).toBe(1);

    await lifeAdminCreate(
      req(
        "http://localhost/api/life-admin",
        "POST",
        { category: "purchase", title: "Buy USB-C cable", dueDate: "2026-12-03" },
        token
      )
    );
    expect((await (await lifeAdminList(req("http://localhost/api/life-admin", "GET", undefined, token))).json()).data.total).toBe(1);

    await oppCreate(
      req(
        "http://localhost/api/opportunities",
        "POST",
        { category: "internship", organization: "Zephyr", roleTitle: "SWE Intern", deadlineDate: "2026-12-03" },
        token
      )
    );
    expect((await (await oppList(req("http://localhost/api/opportunities", "GET", undefined, token))).json()).data.total).toBe(1);

    const gRes = await goalCreate(
      req("http://localhost/api/development/goals", "POST", { title: "Ship strong portfolio" }, token)
    );
    expect(gRes.status).toBe(201);

    // Focus logs session & routes parked distractions directly to Inbox
    await focusCreate(
      req(
        "http://localhost/api/focus",
        "POST",
        {
          taskTitle: "Capstone",
          plannedMinutes: 20,
          elapsedSeconds: 900,
          startedAt: "2026-11-29T10:00:00Z",
          parkedDistractions: ["Order notebook"],
        },
        token
      )
    );
    const inboxData = (await (await inboxList(req("http://localhost/api/inbox", "GET", undefined, token))).json()).data;
    expect(inboxData.items.some((i: { rawText: string }) => i.rawText === "Order notebook")).toBe(true);

    // Capacity, AI Organize (fallback without Gemini key), Memory Recall, & Recovery
    const capRes = await capacityGet(req("http://localhost/api/planning/capacity?date=2026-11-29", "GET", undefined, token));
    expect((await capRes.json()).data.capacity.fixedCommittedMinutes).toBe(45);

    const orgRes = await aiOrganize(
      req("http://localhost/api/ai/organize", "POST", { rawText: "Submit report tomorrow and call Priya" }, token)
    );
    expect((await orgRes.json()).data.candidates).toHaveLength(2);

    const recRes = await memoryRecall(req("http://localhost/api/memory-engine/recall?q=Capstone", "GET", undefined, token));
    expect((await recRes.json()).data.totalMatches).toBeGreaterThanOrEqual(1);

    const mvdRes = await recoveryApply(
      req(
        "http://localhost/api/adaptive/recovery",
        "POST",
        { todayDate: "2026-11-29", keepIds: [], moveToDate: "2026-11-30" },
        token
      )
    );
    expect((await mvdRes.json()).data.mode).toBe("recovery");
  });
});
