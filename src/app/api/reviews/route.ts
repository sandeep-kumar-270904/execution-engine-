import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { newId } from "@/server/http/crud-handlers";
import { created, handleApiError, ok } from "@/server/http/response";
import { ReviewCreateSchema } from "@/server/validation/schemas";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const repo = getBackendRepository();
    const [reviews, tasks, projects] = await Promise.all([
      repo.reviews.list(session.userId),
      repo.tasks.list(session.userId),
      repo.projects.list(session.userId),
    ]);

    const completedTasks = tasks.filter((t) => t.status === "completed");
    const repeatedlyPostponed = tasks.filter((t) => t.postponeCount >= 2 && t.status !== "completed");
    const stalledProjects = projects.filter((p) => p.status === "stalled");

    return ok({
      reviews,
      insights: {
        completedCount: completedTasks.length,
        completedTaskIds: completedTasks.map((t) => t.id),
        repeatedlyPostponedCount: repeatedlyPostponed.length,
        repeatedlyPostponedIds: repeatedlyPostponed.map((t) => t.id),
        stalledProjectIds: stalledProjects.map((p) => p.id),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = ReviewCreateSchema.parse(await req.json());
    const saved = await getBackendRepository().reviews.create(session.userId, {
      id: newId(),
      ...body,
      energyRating: body.energyRating as 1 | 2 | 3 | 4 | 5,
    });
    return created(saved);
  } catch (err) {
    return handleApiError(err);
  }
}
