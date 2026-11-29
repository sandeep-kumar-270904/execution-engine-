import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { handleApiError, ok } from "@/server/http/response";
import { recallPersonalContext } from "@/server/modules/ai/ai-agent-service";
import { sanitizeUntrustedContent } from "@/server/security/prompt-guard";
import { AIAssistRequestSchema } from "@/server/validation/schemas";

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req);
    const body = AIAssistRequestSchema.parse(await req.json());
    const sanitized = sanitizeUntrustedContent(body.question, 1000);
    const q = sanitized.sanitizedText.toLowerCase();
    const repo = getBackendRepository();

    const [tasks, projects, openLoops] = await Promise.all([
      repo.tasks.list(session.userId),
      repo.projects.list(session.userId),
      repo.openLoops.list(session.userId),
    ]);

    const recall = await recallPersonalContext(session.userId, q);
    const activeTasks = tasks.filter((t) => t.status !== "completed" && t.status !== "archived");

    let answer = "";
    let proposedAction: { requiresConfirmation: boolean; safetyTier: string; summary: string } | null = null;

    if (/forgetting|overdue|unresolved|waiting/i.test(q)) {
      const openLoopCount = openLoops.filter((l) => l.status === "open").length;
      const upcoming = activeTasks.filter((t) => Boolean(t.dueDate)).slice(0, 3);
      answer = `You have ${openLoopCount} open commitment(s) and ${upcoming.length} active item(s) with hard deadlines.`;
    } else if (/next|20 minutes|what can i do/i.test(q)) {
      const quick = activeTasks.filter((t) => t.estimatedMinutes <= 25).slice(0, 3);
      answer = quick.length
        ? `Quick wins fitting a short window: ${quick.map((t) => t.title).join(", ")}.`
        : "Pick the next smallest First Move from your top priority task.";
    } else if (/where did i stop|project/i.test(q)) {
      const activeProj = projects.find((p) => p.status === "active" || p.status === "stalled");
      answer = activeProj
        ? `${activeProj.title} stopped at: "${activeProj.checkpoint.whereStopped}". Exact next action: "${activeProj.checkpoint.exactNextAction}".`
        : "No active project checkpoints found yet.";
    } else if (/move|reschedule/i.test(q)) {
      answer = "I prepared a reschedule preview. Hard deadlines are preserved until you explicitly confirm.";
      proposedAction = {
        requiresConfirmation: true,
        safetyTier: "confirm_important",
        summary: "Reschedule soft planned dates while keeping hard due dates locked.",
      };
    } else {
      answer = `Found ${recall.totalMatches} relevant record(s) across your workspace.`;
    }

    return ok({
      answer,
      citations: recall.citations,
      proposedAction,
      flaggedInjectionPatterns: sanitized.flaggedInjectionPatterns,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
