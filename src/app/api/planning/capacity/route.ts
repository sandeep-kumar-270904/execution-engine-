import { computeDailyCapacity, findWindowFittingTasks } from "@/domain/capacity";
import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { handleApiError, ok } from "@/server/http/response";
import { bootstrapNewUserWorkspace } from "@/server/modules/auth/auth-service";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date") || new Date().toISOString().slice(0, 10);
    const windowMinutes = Number(searchParams.get("windowMinutes") || "25");

    const repo = getBackendRepository();
    let profile = await repo.getProfile(session.userId);
    if (!profile) {
      profile = await bootstrapNewUserWorkspace(session.userId, session.email, session.displayName, "Asia/Kolkata");
    }

    const [blocks, tasks] = await Promise.all([
      repo.calendar.list(session.userId),
      repo.tasks.list(session.userId),
    ]);

    const capacity = computeDailyCapacity(date, profile, blocks, tasks);
    const fittingTasks = findWindowFittingTasks(tasks, windowMinutes).slice(0, 8);

    return ok({ capacity, fittingTasks });
  } catch (err) {
    return handleApiError(err);
  }
}
