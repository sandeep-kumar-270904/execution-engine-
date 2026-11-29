import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { AppError, handleApiError, ok } from "@/server/http/response";
import { runGeminiMultimodalCapture } from "@/server/integrations/gemini/provider";
import { checkRateLimit } from "@/server/security/rate-limit";

const MultimodalSchema = z.object({
  fileName: z.string().min(1).max(240),
  mimeType: z.string().min(3).max(120),
  base64Data: z.string().min(1),
  instructions: z.string().max(1000).optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    if (!checkRateLimit(`ai:multimodal:${session.userId}`, 15, 60_000).allowed) {
      throw new AppError(429, "RATE_LIMITED", "Rate limit exceeded for multimodal capture.");
    }
    const body = MultimodalSchema.parse(await req.json());
    const result = await runGeminiMultimodalCapture({
      ownerId: session.userId,
      fileName: body.fileName,
      mimeType: body.mimeType,
      base64Data: body.base64Data,
      instructions: body.instructions,
    });
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
