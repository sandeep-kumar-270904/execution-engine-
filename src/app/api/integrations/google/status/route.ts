import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { getGoogleIntegrationStatus } from "@/server/integrations/google/oauth";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const status = await getGoogleIntegrationStatus(session.userId);
    return ok(status);
  } catch (err) {
    return handleApiError(err);
  }
}
