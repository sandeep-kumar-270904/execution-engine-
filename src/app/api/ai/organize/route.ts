import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { AppError, handleApiError, ok } from "@/server/http/response";
import { organizeBrainDumpWithAI } from "@/server/modules/ai/ai-agent-service";
import { checkRateLimit } from "@/server/security/rate-limit";
import { AIOrganizeRequestSchema } from "@/server/validation/schemas";

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const limit = checkRateLimit(`ai-org:${session.userId}`, 20, 60_000);
    if (!limit.allowed) {
      throw new AppError(429, "AI_RATE_LIMITED", "AI rate limit reached. You can still use manual entry anytime.");
    }

    const body = AIOrganizeRequestSchema.parse(await req.json());
    const referenceDate = body.referenceDate || new Date().toISOString().slice(0, 10);
    const result = await organizeBrainDumpWithAI(session.userId, body.rawText, referenceDate);

    const repo = getBackendRepository();
    if (body.captureId) {
      await repo.inbox.update(session.userId, body.captureId, {
        triageStatus: "draft_ready",
        candidates: result.candidates,
      });
    }

    await repo.recordAuditEvent({
      ownerId: session.userId,
      actor: "ai_confirmed",
      safetyTier: "read",
      actionName: "ai.organize_brain_dump",
      targetType: "inbox_capture",
      targetId: body.captureId,
      outcome: "completed",
    });

    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
