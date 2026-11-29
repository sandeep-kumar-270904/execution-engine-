import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { newId } from "@/server/http/crud-handlers";
import { AppError, handleApiError, ok } from "@/server/http/response";
import { sanitizeUntrustedContent } from "@/server/security/prompt-guard";

const BreakdownSchema = z.object({
  taskId: z.string().min(1),
  confirmApply: z.boolean().default(false),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = BreakdownSchema.parse(await req.json());
    const repo = getBackendRepository();
    const task = await repo.tasks.getById(session.userId, body.taskId);
    if (!task) throw new AppError(404, "NOT_FOUND", "Task not found.");

    const safeTitle = sanitizeUntrustedContent(task.title, 200).sanitizedText;
    const proposedSubtasks = [
      `Open workspace and gather inputs for "${safeTitle}" (5m starter)`,
      `Complete core draft / primary step (20m)`,
      `Review output and save Future Me checkpoint (10m)`,
    ];
    const proposedFirstMove = `Spend 5 minutes setting up "${safeTitle}" without aiming for perfection.`;

    if (!body.confirmApply) {
      return ok({
        applied: false,
        requiresConfirmation: true,
        safetyTier: "confirm_important",
        proposedFirstMove,
        proposedSubtasks,
      });
    }

    const now = new Date().toISOString();
    const updated = await repo.tasks.update(session.userId, task.id, {
      firstMove: proposedFirstMove,
      subtasks: [
        ...task.subtasks,
        ...proposedSubtasks.map((title) => ({
          id: newId(),
          title,
          completed: false,
          estimatedMinutes: 15,
        })),
      ],
      updatedAt: now,
      history: [
        ...task.history,
        { id: newId(), timestamp: now, actor: "mock_ai", summary: "Applied user-confirmed First-Move breakdown" },
      ],
    });

    return ok({ applied: true, task: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
