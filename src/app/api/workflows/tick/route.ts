import { requireWorkerCronAuth } from "@/server/auth/context";
import { handleApiError, ok } from "@/server/http/response";
import { processDueJobsTick } from "@/server/modules/workflow/workflow-engine";

export async function POST(req: Request) {
  try {
    requireWorkerCronAuth(req);
    const body = (await req.json().catch(() => ({}))) as { nowIso?: string };
    const summary = await processDueJobsTick(body.nowIso || new Date().toISOString());
    return ok(summary);
  } catch (err) {
    return handleApiError(err);
  }
}
