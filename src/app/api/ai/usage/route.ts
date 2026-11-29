import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { handleApiError, ok } from "@/server/http/response";

export async function GET(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const events = await getBackendRepository().listAiUsageEvents(session.userId);
    const totals = events.reduce(
      (acc, e) => ({
        inputTokensEst: acc.inputTokensEst + e.inputTokensEst,
        outputTokensEst: acc.outputTokensEst + e.outputTokensEst,
        providerCalls: acc.providerCalls + (e.mode === "provider" ? 1 : 0),
        fallbackCalls: acc.fallbackCalls + (e.mode === "fallback" ? 1 : 0),
      }),
      { inputTokensEst: 0, outputTokensEst: 0, providerCalls: 0, fallbackCalls: 0 }
    );
    return ok({ events, totals });
  } catch (err) {
    return handleApiError(err);
  }
}
