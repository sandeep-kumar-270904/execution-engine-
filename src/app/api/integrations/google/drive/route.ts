import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { searchGoogleDriveFiles } from "@/server/integrations/google/adapters";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const q = new URL(req.url).searchParams.get("q") ?? "";
    const res = await searchGoogleDriveFiles({
      ownerId: session.userId,
      query: q,
    });
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}
