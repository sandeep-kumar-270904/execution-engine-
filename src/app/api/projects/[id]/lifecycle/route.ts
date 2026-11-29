import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { newId } from "@/server/http/crud-handlers";
import { AppError, handleApiError, ok } from "@/server/http/response";

const ProjectLifecycleSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("checkpoint"),
    whatWasDone: z.string().optional(),
    whereStopped: z.string().optional(),
    whatRemains: z.string().optional(),
    exactNextAction: z.string().optional(),
  }),
  z.object({
    action: z.literal("toggle_milestone"),
    milestoneId: z.string().min(1),
  }),
  z.object({
    action: z.literal("revive"),
    nextActionTitle: z.string().min(1).max(200),
  }),
]);

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAuthSession(req);
    const { id } = await context.params;
    const repo = getBackendRepository();
    const project = await repo.projects.getById(session.userId, id);
    if (!project) throw new AppError(404, "NOT_FOUND", "Project not found.");

    const body = ProjectLifecycleSchema.parse(await req.json());
    const now = new Date().toISOString();

    if (body.action === "checkpoint") {
      const updated = await repo.projects.update(session.userId, id, {
        lastWorkedAt: now,
        checkpoint: {
          ...project.checkpoint,
          ...(body.whatWasDone !== undefined ? { whatWasDone: body.whatWasDone } : {}),
          ...(body.whereStopped !== undefined ? { whereStopped: body.whereStopped } : {}),
          ...(body.whatRemains !== undefined ? { whatRemains: body.whatRemains } : {}),
          ...(body.exactNextAction !== undefined ? { exactNextAction: body.exactNextAction } : {}),
          updatedAt: now,
        },
      });
      return ok(updated);
    }

    if (body.action === "toggle_milestone") {
      const updated = await repo.projects.update(session.userId, id, {
        milestones: project.milestones.map((m) =>
          m.id === body.milestoneId ? { ...m, completed: !m.completed } : m
        ),
      });
      return ok(updated);
    }

    // Revive stalled project by creating a concrete 20m next action task
    const nextTask = await repo.tasks.create(session.userId, {
      id: newId(),
      title: body.nextActionTitle.trim(),
      itemType: "task",
      status: "planned",
      priority: "high",
      plannedDate: now.slice(0, 10),
      estimatedMinutes: 20,
      energy: "medium",
      lifeAreaId: project.lifeAreaId,
      projectId: project.id,
      tags: ["revived"],
      firstMove: body.nextActionTitle.trim(),
      reminderOffsets: [],
      subtasks: [],
      postponeCount: 0,
      provenance: { title: "user_entered", plannedDate: "user_entered" },
      history: [{ id: newId(), timestamp: now, actor: "user", summary: "Created via Project Revival API" }],
      createdAt: now,
      updatedAt: now,
    });

    const updatedProject = await repo.projects.update(session.userId, id, {
      status: "active",
      nextActionTaskId: nextTask.id,
      lastWorkedAt: now,
      checkpoint: {
        ...project.checkpoint,
        exactNextAction: body.nextActionTitle.trim(),
        updatedAt: now,
      },
    });

    return ok({ project: updatedProject, nextActionTask: nextTask });
  } catch (err) {
    return handleApiError(err);
  }
}
