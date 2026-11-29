import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { AppError, handleApiError, ok } from "@/server/http/response";
import { executeAllowlistedTool, listAllowlistedTools } from "@/server/modules/ai/tool-registry";
import { checkRateLimit } from "@/server/security/rate-limit";

const ExecuteToolSchema = z.object({
  toolName: z.string().min(1).max(80),
  args: z.record(z.string(), z.unknown()).default({}),
  confirm: z.boolean().default(false),
});

export async function GET(req: Request) {
  try {
    await requireAuthSession(req);
    return ok({ tools: listAllowlistedTools() });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    if (!checkRateLimit(`ai:tool:${session.userId}`, 30, 60_000).allowed) {
      throw new AppError(429, "RATE_LIMITED", "Rate limit exceeded for AI tool execution.");
    }
    const body = ExecuteToolSchema.parse(await req.json());
    const out = await executeAllowlistedTool({
      ownerId: session.userId,
      toolName: body.toolName,
      args: body.args,
      confirm: body.confirm,
    });
    return ok(out);
  } catch (err) {
    return handleApiError(err);
  }
}
