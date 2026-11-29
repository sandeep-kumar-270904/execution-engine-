import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { newId } from "@/server/http/crud-handlers";
import { AppError, created, handleApiError, ok } from "@/server/http/response";
import { scheduleRemindersForTask } from "@/server/modules/workflow/workflow-engine";
import { TaskLifecycleActionSchema } from "@/server/validation/schemas";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAuthSession(req);
    const { id } = await context.params;
    const repo = getBackendRepository();
    const existing = await repo.tasks.getById(session.userId, id);
    if (!existing) throw new AppError(404, "NOT_FOUND", "Task not found.");

    const body = TaskLifecycleActionSchema.parse(await req.json());
    const now = new Date().toISOString();

    if (body.action === "complete") {
      const updated = await repo.tasks.update(session.userId, id, {
        status: "completed",
        updatedAt: now,
        history: [...existing.history, { id: newId(), timestamp: now, actor: "user", summary: "Completed via API" }],
      });
      await repo.cancelJobsForSource(session.userId, "task", id);

      let nextOccurrence = null;
      if (existing.recurrenceLabel) {
        const shiftDays =
          /weekly/i.test(existing.recurrenceLabel)
            ? 7
            : /monthly/i.test(existing.recurrenceLabel)
            ? 30
            : 1;
        const shiftDate = (iso?: string) => {
          if (!iso) return undefined;
          const d = new Date(`${iso}T00:00:00Z`);
          d.setUTCDate(d.getUTCDate() + shiftDays);
          return d.toISOString().slice(0, 10);
        };
        nextOccurrence = await repo.tasks.create(session.userId, {
          ...existing,
          id: newId(),
          status: "planned",
          plannedDate: shiftDate(existing.plannedDate) ?? new Date(Date.now() + shiftDays * 86400_000).toISOString().slice(0, 10),
          dueDate: shiftDate(existing.dueDate),
          postponeCount: 0,
          subtasks: existing.subtasks.map((s) => ({ ...s, completed: false })),
          history: [
            {
              id: newId(),
              timestamp: now,
              actor: "rule",
              summary: `Spawned next ${existing.recurrenceLabel} occurrence`,
            },
          ],
          createdAt: now,
          updatedAt: now,
        });
        await scheduleRemindersForTask(session.userId, nextOccurrence);
      }

      return ok({ task: updated, nextOccurrence });
    }

    if (body.action === "reopen") {
      const updated = await repo.tasks.update(session.userId, id, {
        status: "planned",
        updatedAt: now,
        history: [...existing.history, { id: newId(), timestamp: now, actor: "user", summary: "Reopened via API" }],
      });
      if (updated) await scheduleRemindersForTask(session.userId, updated);
      return ok(updated);
    }

    if (body.action === "archive") {
      const archived = await repo.tasks.archive(session.userId, id);
      await repo.cancelJobsForSource(session.userId, "task", id);
      return ok(archived);
    }

    if (body.action === "restore") {
      const restored = await repo.tasks.restore(session.userId, id);
      if (restored) await scheduleRemindersForTask(session.userId, restored);
      return ok(restored);
    }

    if (body.action === "duplicate") {
      const copy = await repo.tasks.create(session.userId, {
        ...existing,
        id: newId(),
        title: `${existing.title} (Copy)`,
        status: "planned",
        postponeCount: 0,
        archivedAt: undefined,
        history: [{ id: newId(), timestamp: now, actor: "user", summary: `Duplicated from ${existing.id}` }],
        createdAt: now,
        updatedAt: now,
      });
      await scheduleRemindersForTask(session.userId, copy);
      return created(copy);
    }

    if (body.action === "postpone") {
      const nextStatus =
        body.reason === "waiting_on_someone"
          ? "waiting"
          : body.reason === "no_longer_needed"
          ? "archived"
          : "planned";
      const updated = await repo.tasks.update(session.userId, id, {
        plannedDate: body.newPlannedDate,
        status: nextStatus,
        postponeCount: existing.postponeCount + 1,
        lastSlipReason: body.reason,
        updatedAt: now,
        history: [
          ...existing.history,
          {
            id: newId(),
            timestamp: now,
            actor: "user",
            summary: `Postponed to ${body.newPlannedDate} (${body.reason}${body.note ? ` — ${body.note}` : ""})`,
          },
        ],
      });
      return ok(updated);
    }

    if (body.action === "split") {
      const addedSubs = body.subtaskTitles.map((title) => ({
        id: newId(),
        title: title.trim(),
        completed: false,
        estimatedMinutes: 15,
      }));
      const updated = await repo.tasks.update(session.userId, id, {
        subtasks: [...existing.subtasks, ...addedSubs],
        updatedAt: now,
        history: [
          ...existing.history,
          { id: newId(), timestamp: now, actor: "user", summary: `Split into ${addedSubs.length} subtasks` },
        ],
      });
      return ok(updated);
    }

    throw new AppError(400, "UNSUPPORTED_ACTION", "Unsupported lifecycle action.");
  } catch (err) {
    return handleApiError(err);
  }
}
