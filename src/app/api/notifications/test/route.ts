import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { handleApiError, ok } from "@/server/http/response";
import { processDueJobsTick } from "@/server/modules/workflow/workflow-engine";
import { ChannelIdSchema } from "@/server/validation/schemas";
import { z } from "zod";

const TestSendSchema = z.object({
  channel: ChannelIdSchema,
});

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const { channel } = TestSendSchema.parse(await req.json());
    const repo = getBackendRepository();
    const now = new Date().toISOString();

    const job = await repo.createNotificationJob({
      ownerId: session.userId,
      sourceKind: "daily_summary",
      sourceId: session.userId,
      channel,
      notifType: "daily_plan",
      title: `ANCHOR Test Reminder (${channel})`,
      body: "Verifying your reminder channel configuration and delivery log.",
      reason: "User-triggered test notification",
      idempotencyKey: `test:${session.userId}:${channel}:${Date.now()}`,
      scheduledFor: now,
      status: "scheduled",
      attemptCount: 0,
      maxAttempts: 1,
    });

    const tick = await processDueJobsTick(now);
    const attempts = await repo.listNotificationAttempts(session.userId);
    const latestAttempt = attempts.find((a) => a.jobId === job.id) ?? null;

    return ok({ job, attempt: latestAttempt, tick });
  } catch (err) {
    return handleApiError(err);
  }
}
