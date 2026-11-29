import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { AppError, handleApiError, ok } from "@/server/http/response";
import { runGeminiUrlExtract } from "@/server/integrations/gemini/provider";
import { checkRateLimit } from "@/server/security/rate-limit";

const UrlExtractSchema = z.object({
  url: z.string().min(1).max(2048),
  objective: z.string().max(1000).optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    if (!checkRateLimit(`ai:url:${session.userId}`, 20, 60_000).allowed) {
      throw new AppError(429, "RATE_LIMITED", "Rate limit exceeded for URL extraction.");
    }
    const body = UrlExtractSchema.parse(await req.json());
    const result = await runGeminiUrlExtract({
      ownerId: session.userId,
      url: body.url,
      objective: body.objective,
    });
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
