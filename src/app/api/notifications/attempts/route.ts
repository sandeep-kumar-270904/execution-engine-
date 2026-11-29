import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { handleApiError, ok } from "@/server/http/response";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const attempts = await getBackendRepository().listNotificationAttempts(session.userId);
    return ok({ items: attempts, total: attempts.length });
  } catch (err) {
    return handleApiError(err);
  }
}
