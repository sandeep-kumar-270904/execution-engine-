import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { AppError, handleApiError, ok } from "@/server/http/response";
import { runGeminiResearch } from "@/server/integrations/gemini/provider";
import { checkRateLimit } from "@/server/security/rate-limit";

const ResearchSchema = z.object({
  query: z.string().min(1).max(4000),
  useSearchGrounding: z.boolean().default(true),
  conversationId: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    if (!checkRateLimit(`ai:research:${session.userId}`, 25, 60_000).allowed) {
      throw new AppError(429, "RATE_LIMITED", "Rate limit exceeded for AI research.");
    }
    const body = ResearchSchema.parse(await req.json());
    const result = await runGeminiResearch({
      ownerId: session.userId,
      query: body.query,
      useSearchGrounding: body.useSearchGrounding,
      conversationId: body.conversationId,
    });
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
