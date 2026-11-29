import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { AppError, handleApiError, ok } from "@/server/http/response";
import { ChannelPreferencePatchSchema } from "@/server/validation/schemas";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const repo = getBackendRepository();
    const [channels, consents] = await Promise.all([
      repo.listChannels(session.userId),
      repo.listConsents(session.userId),
    ]);
    return ok({ channels, consents });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = ChannelPreferencePatchSchema.parse(await req.json());
    const repo = getBackendRepository();
    const channels = await repo.listChannels(session.userId);
    const existing = channels.find((c) => c.id === body.channel);
    if (!existing) throw new AppError(404, "CHANNEL_NOT_FOUND", "Notification channel not found.");

    const now = new Date().toISOString();
    const updated = await repo.upsertChannel(session.userId, {
      ...existing,
      optedIn: body.optedIn,
      enabled: body.enabled ?? body.optedIn,
      destinationHint: body.destinationHint ?? existing.destinationHint,
      allowedTypes: body.allowedTypes ?? existing.allowedTypes,
      isPrimary: body.isPrimary ?? existing.isPrimary,
      isFallback: body.isFallback ?? existing.isFallback,
      consentTimestamp: body.optedIn ? now : undefined,
      consentScope: body.optedIn ? "Explicit user channel opt-in" : undefined,
    });

    await repo.recordConsent({
      ownerId: session.userId,
      channel: body.channel,
      action: body.optedIn ? "opt_in" : "opt_out",
      scope: body.optedIn ? "reminders_and_alerts" : "revoked",
      source: "api_preferences",
      recordedAt: now,
    });

    // Immediately cancel pending scheduled jobs if user opts out
    if (!body.optedIn) {
      const jobs = await repo.listNotificationJobs(session.userId);
      for (const job of jobs) {
        if (job.channel === body.channel && (job.status === "scheduled" || job.status === "deferred_quiet_hours")) {
          await repo.updateNotificationJob(job.id, { status: "cancelled", lastError: "User opted out of channel." });
        }
      }
    }

    await repo.recordAuditEvent({
      ownerId: session.userId,
      actor: "user",
      safetyTier: "confirm_external",
      actionName: `notification.channel.${body.optedIn ? "opt_in" : "opt_out"}`,
      targetType: "notification_channel",
      targetId: body.channel,
      outcome: "completed",
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
