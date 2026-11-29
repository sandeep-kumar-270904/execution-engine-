import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { newId } from "@/server/http/crud-handlers";
import { created, handleApiError, ok } from "@/server/http/response";
import { scheduleJobForCustomReminder } from "@/server/modules/workflow/workflow-engine";
import { CustomReminderCreateSchema } from "@/server/validation/schemas";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const repo = getBackendRepository();
    const [notifications, customReminders] = await Promise.all([
      repo.listNotifications(session.userId),
      repo.customReminders.list(session.userId),
    ]);
    return ok({ notifications, customReminders });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = CustomReminderCreateSchema.parse(await req.json());
    const repo = getBackendRepository();
    const reminder = await repo.customReminders.create(session.userId, {
      id: newId(),
      ...body,
      createdAt: new Date().toISOString(),
    });
    const job = await scheduleJobForCustomReminder(session.userId, reminder);
    return created({ reminder, scheduledJob: job });
  } catch (err) {
    return handleApiError(err);
  }
}
