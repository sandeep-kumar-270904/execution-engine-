import { getServerEnv } from "@/server/config/env";
import { resolveOptionalAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { AppError, handleApiError, ok } from "@/server/http/response";

export async function GET(req: Request) {
  try {
    const env = getServerEnv();
    const session = await resolveOptionalAuthSession(req);
    const authHeader = req.headers.get("authorization");
    const isCronAuthorized = Boolean(env.CRON_SECRET && authHeader === `Bearer ${env.CRON_SECRET}`);

    if (!session && !isCronAuthorized) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication or valid CRON_SECRET is required.");
    }

    const repo = getBackendRepository();

    if (session) {
      const [jobs, attempts, outbox] = await Promise.all([
        repo.listNotificationJobs(session.userId),
        repo.listNotificationAttempts(session.userId),
        repo.listOutboxEvents(session.userId),
      ]);

      return ok({
        scope: "user",
        timestamp: new Date().toISOString(),
        scheduled: jobs.filter((j) => j.status === "scheduled" || j.status === "deferred_quiet_hours").length,
        retrying: jobs.filter((j) => j.status === "failed_retrying").length,
        dead_letter: jobs.filter((j) => j.status === "dead_letter").length,
        delivered: jobs.filter((j) => j.status === "delivered").length,
        provider_accepted: jobs.filter((j) => j.status === "provider_accepted").length,
        cancelled: jobs.filter((j) => j.status === "cancelled").length,
        not_configured_skipped: attempts.filter((a) => a.status === "not_configured_skipped").length,
        outboxPending: outbox.filter((e) => e.status === "pending" || e.status === "processing").length,
        outboxFailed: outbox.filter((e) => e.status === "failed").length,
      });
    }

    const horizonIso = new Date(Date.now() + 365 * 86_400_000).toISOString();
    const [dueQueue, pendingOutbox] = await Promise.all([
      repo.listDueNotificationJobs(horizonIso),
      repo.listPendingOutboxEvents(horizonIso),
    ]);

    return ok({
      scope: "cron_queue",
      timestamp: new Date().toISOString(),
      scheduled: dueQueue.filter((j) => j.status === "scheduled" || j.status === "deferred_quiet_hours").length,
      retrying: dueQueue.filter((j) => j.status === "failed_retrying").length,
      dead_letter: 0,
      delivered: 0,
      provider_accepted: 0,
      cancelled: 0,
      not_configured_skipped: 0,
      outboxPending: pendingOutbox.filter((e) => e.status === "pending" || e.status === "processing").length,
      outboxFailed: pendingOutbox.filter((e) => e.status === "failed").length,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
