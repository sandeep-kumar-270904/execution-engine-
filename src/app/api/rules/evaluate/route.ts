import { evaluatePersonalRules } from "@/domain/rules-engine";
import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { handleApiError, ok } from "@/server/http/response";
import { bootstrapNewUserWorkspace } from "@/server/modules/auth/auth-service";

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = (await req.json().catch(() => ({}))) as { todayDate?: string };
    const todayDate = body.todayDate || new Date().toISOString().slice(0, 10);

    const repo = getBackendRepository();
    let profile = await repo.getProfile(session.userId);
    if (!profile) {
      profile = await bootstrapNewUserWorkspace(session.userId, session.email, session.displayName, "Asia/Kolkata");
    }

    const [rules, tasks, projects] = await Promise.all([
      repo.rules.list(session.userId),
      repo.tasks.list(session.userId),
      repo.projects.list(session.userId),
    ]);

    const findings = evaluatePersonalRules(rules, tasks, projects, profile, todayDate);
    return ok({ evaluatedAt: new Date().toISOString(), findings });
  } catch (err) {
    return handleApiError(err);
  }
}
