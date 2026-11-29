import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { AppError, handleApiError, ok } from "@/server/http/response";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const repo = getBackendRepository();
    const [runs, jobs] = await Promise.all([
      repo.listWorkflowRuns(session.userId),
      repo.listNotificationJobs(session.userId),
    ]);
    const metrics = {
      totalJobs: jobs.length,
      scheduled: jobs.filter((j) => j.status === "scheduled").length,
      delivered: jobs.filter((j) => j.status === "delivered").length,
      providerAccepted: jobs.filter((j) => j.status === "provider_accepted").length,
      deferredQuietHours: jobs.filter((j) => j.status === "deferred_quiet_hours").length,
      retrying: jobs.filter((j) => j.status === "failed_retrying").length,
      deadLetter: jobs.filter((j) => j.status === "dead_letter").length,
      cancelled: jobs.filter((j) => j.status === "cancelled").length,
    };
    return ok({ runs, jobs, metrics });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = (await req.json()) as { jobId?: string };
    if (!body.jobId) throw new AppError(400, "MISSING_JOB_ID", "jobId is required for manual retry.");

    const repo = getBackendRepository();
    const jobs = await repo.listNotificationJobs(session.userId);
    const target = jobs.find((j) => j.id === body.jobId);
    if (!target) throw new AppError(404, "NOT_FOUND", "Workflow job not found.");

    const updated = await repo.updateNotificationJob(target.id, {
      status: "scheduled",
      scheduledFor: new Date().toISOString(),
      nextRetryAt: undefined,
      lastError: undefined,
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
