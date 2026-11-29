import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { AppError, handleApiError, ok } from "@/server/http/response";
import { scheduleJobForCustomReminder } from "@/server/modules/workflow/workflow-engine";
import { CustomReminderUpdateSchema } from "@/server/validation/schemas";

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAuthSession(req);
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    const repo = getBackendRepository();

    if (body.kind === "notification") {
      const updated = await repo.updateNotification(session.userId, id, {
        read: typeof body.read === "boolean" ? body.read : true,
        reason: typeof body.snoozeReason === "string" ? body.snoozeReason : undefined,
      });
      if (!updated) throw new AppError(404, "NOT_FOUND", "Notification not found.");
      return ok(updated);
    }

    const parsed = CustomReminderUpdateSchema.parse(body);
    const updatedRem = await repo.customReminders.update(session.userId, id, parsed);
    if (!updatedRem) throw new AppError(404, "NOT_FOUND", "Reminder not found.");
    await scheduleJobForCustomReminder(session.userId, updatedRem);
    return ok(updatedRem);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAuthSession(req);
    const { id } = await context.params;
    const repo = getBackendRepository();
    const removed = await repo.customReminders.remove(session.userId, id);
    if (!removed) throw new AppError(404, "NOT_FOUND", "Reminder not found.");
    await repo.cancelJobsForSource(session.userId, "custom_reminder", id);
    return ok({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
