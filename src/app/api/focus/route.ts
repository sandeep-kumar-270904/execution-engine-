import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { newId } from "@/server/http/crud-handlers";
import { created, handleApiError, ok } from "@/server/http/response";
import { FocusSessionCreateSchema } from "@/server/validation/schemas";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const items = await getBackendRepository().focusSessions.list(session.userId);
    return ok({ items, total: items.length });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = FocusSessionCreateSchema.parse(await req.json());
    const repo = getBackendRepository();
    const record = await repo.focusSessions.create(session.userId, {
      id: newId(),
      ...body,
    });

    // Automatically route any parked distractions to Brain Inbox
    for (const parked of body.parkedDistractions) {
      if (!parked.trim()) continue;
      await repo.inbox.create(session.userId, {
        id: newId(),
        rawText: parked.trim(),
        sourceType: "distraction",
        attachmentLabel: `Parked during focus: ${body.taskTitle}`,
        createdAt: new Date().toISOString(),
        triageStatus: "unprocessed",
        candidates: [],
      });
    }

    return created(record);
  } catch (err) {
    return handleApiError(err);
  }
}
