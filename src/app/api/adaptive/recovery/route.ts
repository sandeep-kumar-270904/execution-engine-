import { buildMinimumViableDay } from "@/domain/adaptive-mode";
import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { newId } from "@/server/http/crud-handlers";
import { handleApiError, ok } from "@/server/http/response";
import { z } from "zod";

const RecoveryApplySchema = z.object({
  todayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  keepIds: z.array(z.string()),
  moveToDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const { searchParams } = new URL(req.url);
    const todayDate = searchParams.get("date") || new Date().toISOString().slice(0, 10);
    const tasks = await getBackendRepository().tasks.list(session.userId);
    return ok(buildMinimumViableDay(tasks, todayDate));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = RecoveryApplySchema.parse(await req.json());
    const repo = getBackendRepository();
    const keepSet = new Set(body.keepIds);
    const tasks = await repo.tasks.list(session.userId);
    const now = new Date().toISOString();

    let movedCount = 0;
    for (const t of tasks) {
      if (
        t.plannedDate === body.todayDate &&
        t.status !== "completed" &&
        t.status !== "cancelled" &&
        !keepSet.has(t.id)
      ) {
        await repo.tasks.update(session.userId, t.id, {
          plannedDate: body.moveToDate,
          updatedAt: now,
          history: [
            ...t.history,
            {
              id: newId(),
              timestamp: now,
              actor: "user",
              summary: `Moved to ${body.moveToDate} via Minimum Viable Day recovery`,
            },
          ],
        });
        movedCount += 1;
      }
    }

    const profile = await repo.getProfile(session.userId);
    if (profile) {
      await repo.upsertProfile(session.userId, { ...profile, adaptiveMode: "recovery" });
    }

    return ok({ mode: "recovery", movedCount, moveToDate: body.moveToDate });
  } catch (err) {
    return handleApiError(err);
  }
}
