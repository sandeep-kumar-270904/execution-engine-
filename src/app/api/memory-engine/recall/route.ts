import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { recallPersonalContext } from "@/server/modules/ai/ai-agent-service";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "";
    const result = await recallPersonalContext(session.userId, q);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
