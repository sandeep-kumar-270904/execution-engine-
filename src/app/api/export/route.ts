import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { handleApiError, ok } from "@/server/http/response";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const repo = getBackendRepository();

    const [
      profile,
      lifeAreas,
      tags,
      inbox,
      tasks,
      projects,
      calendar,
      memory,
      openLoops,
      opportunities,
      lifeAdmin,
      goals,
      routines,
      skills,
      focusSessions,
      reviews,
      rules,
      customReminders,
      channels,
      consents,
    ] = await Promise.all([
      repo.getProfile(session.userId),
      repo.lifeAreas.list(session.userId, { includeArchived: true }),
      repo.listTags(session.userId),
      repo.inbox.list(session.userId, { includeArchived: true }),
      repo.tasks.list(session.userId, { includeArchived: true }),
      repo.projects.list(session.userId, { includeArchived: true }),
      repo.calendar.list(session.userId, { includeArchived: true }),
      repo.memory.list(session.userId, { includeArchived: true }),
      repo.openLoops.list(session.userId, { includeArchived: true }),
      repo.opportunities.list(session.userId, { includeArchived: true }),
      repo.lifeAdmin.list(session.userId, { includeArchived: true }),
      repo.goals.list(session.userId, { includeArchived: true }),
      repo.routines.list(session.userId, { includeArchived: true }),
      repo.skills.list(session.userId, { includeArchived: true }),
      repo.focusSessions.list(session.userId),
      repo.reviews.list(session.userId),
      repo.rules.list(session.userId),
      repo.customReminders.list(session.userId, { includeArchived: true }),
      repo.listChannels(session.userId),
      repo.listConsents(session.userId),
    ]);

    await repo.recordAuditEvent({
      ownerId: session.userId,
      actor: "user",
      safetyTier: "confirm_external",
      actionName: "workspace.export",
      targetType: "user_workspace",
      targetId: session.userId,
      outcome: "completed",
    });

    return ok({
      exportedAt: new Date().toISOString(),
      profile,
      lifeAreas,
      tags,
      inbox,
      tasks,
      projects,
      calendar,
      memory,
      openLoops,
      opportunities,
      lifeAdmin,
      goals,
      routines,
      skills,
      focusSessions,
      reviews,
      rules,
      customReminders,
      channels,
      consents,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
