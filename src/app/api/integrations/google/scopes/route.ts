import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { GOOGLE_CAPABILITY_MATRIX } from "@/server/integrations/google/scopes";

export async function GET(req: Request) {
  try {
    await requireAuthSession(req);
    return ok({ scopes: Object.values(GOOGLE_CAPABILITY_MATRIX) });
  } catch (err) {
    return handleApiError(err);
  }
}
