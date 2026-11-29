import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { disconnectGoogleIntegration } from "@/server/integrations/google/oauth";

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const res = await disconnectGoogleIntegration(session.userId);
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}
