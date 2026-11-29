import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { handleApiError, ok } from "@/server/http/response";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const events = await getBackendRepository().listAuditEvents(session.userId);
    return ok({ items: events, total: events.length });
  } catch (err) {
    return handleApiError(err);
  }
}
