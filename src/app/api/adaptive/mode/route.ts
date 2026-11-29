import { ADAPTIVE_MODE_META, filterTasksForAdaptiveMode } from "@/domain/adaptive-mode";
import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { handleApiError, ok } from "@/server/http/response";
import { bootstrapNewUserWorkspace } from "@/server/modules/auth/auth-service";
import { AdaptiveModeSchema } from "@/server/validation/schemas";
import { z } from "zod";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const repo = getBackendRepository();
    let profile = await repo.getProfile(session.userId);
    if (!profile) {
      profile = await bootstrapNewUserWorkspace(session.userId, session.email, session.displayName, "Asia/Kolkata");
    }
    const todayDate = new Date().toISOString().slice(0, 10);
    const tasks = await repo.tasks.list(session.userId);
    const adaptedTasks = filterTasksForAdaptiveMode(tasks, profile.adaptiveMode, todayDate);

    return ok({
      mode: profile.adaptiveMode,
      guidance: ADAPTIVE_MODE_META[profile.adaptiveMode],
      adaptedTasks,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const { mode } = z.object({ mode: AdaptiveModeSchema }).parse(await req.json());
    const repo = getBackendRepository();
    let profile = await repo.getProfile(session.userId);
    if (!profile) {
      profile = await bootstrapNewUserWorkspace(session.userId, session.email, session.displayName, "Asia/Kolkata");
    }
    const updated = await repo.upsertProfile(session.userId, { ...profile, adaptiveMode: mode });
    return ok({ mode: updated.adaptiveMode, guidance: ADAPTIVE_MODE_META[updated.adaptiveMode] });
  } catch (err) {
    return handleApiError(err);
  }
}
