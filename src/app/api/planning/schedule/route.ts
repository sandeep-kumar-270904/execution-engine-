import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { handleApiError, ok } from "@/server/http/response";
import { bootstrapNewUserWorkspace } from "@/server/modules/auth/auth-service";
import { buildBackwardScheduleSuggestion } from "@/server/modules/planning/planning-engine";

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = (await req.json().catch(() => ({}))) as { date?: string };
    const date = body.date || new Date().toISOString().slice(0, 10);

    const repo = getBackendRepository();
    let profile = await repo.getProfile(session.userId);
    if (!profile) {
      profile = await bootstrapNewUserWorkspace(session.userId, session.email, session.displayName, "Asia/Kolkata");
    }

    const [blocks, tasks] = await Promise.all([
      repo.calendar.list(session.userId),
      repo.tasks.list(session.userId),
    ]);

    return ok(buildBackwardScheduleSuggestion(date, profile, blocks, tasks));
  } catch (err) {
    return handleApiError(err);
  }
}
