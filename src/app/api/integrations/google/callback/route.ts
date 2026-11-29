import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { completeGoogleOAuthCallback } from "@/server/integrations/google/oauth";

const CallbackQuerySchema = z.object({
  code: z.string().min(1),
  state: z.string().min(1),
});

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const { searchParams } = new URL(req.url);
    const parsed = CallbackQuerySchema.parse({
      code: searchParams.get("code") ?? "",
      state: searchParams.get("state") ?? "",
    });
    const res = await completeGoogleOAuthCallback({
      ownerId: session.userId,
      code: parsed.code,
      state: parsed.state,
    });
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}
