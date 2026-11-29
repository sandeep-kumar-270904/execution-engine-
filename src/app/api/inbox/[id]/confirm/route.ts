import { z } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import { newId } from "@/server/http/crud-handlers";
import { AppError, created, handleApiError } from "@/server/http/response";
import { scheduleRemindersForTask } from "@/server/modules/workflow/workflow-engine";
import { ItemTypeSchema, PrioritySchema } from "@/server/validation/schemas";

const ConfirmInboxSchema = z.object({
  candidates: z
    .array(
      z.object({
        title: z.string().min(1).max(240),
        itemType: ItemTypeSchema,
        lifeAreaId: z.string().default("area-personal"),
        dueDate: z.string().optional(),
        plannedDate: z.string().optional(),
        estimatedMinutes: z.number().int().min(5).max(480).default(25),
        priority: PrioritySchema.default("medium"),
        firstMove: z.string().optional(),
        selected: z.boolean().default(true),
      })
    )
    .min(1),
});

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAuthSession(req);
    const { id } = await context.params;
    const repo = getBackendRepository();
    const capture = await repo.inbox.getById(session.userId, id);
    if (!capture) throw new AppError(404, "NOT_FOUND", "Inbox capture not found.");

    const body = ConfirmInboxSchema.parse(await req.json());
    const chosen = body.candidates.filter((c) => c.selected);
    const now = new Date().toISOString();

    const createdTasks = [];
    const createdMemories = [];
    const createdLoops = [];
    const createdOpportunities = [];

    for (const c of chosen) {
      if (c.itemType === "note" || c.itemType === "idea") {
        const mem = await repo.memory.create(session.userId, {
          id: newId(),
          kind: "note",
          title: c.title,
          content: c.firstMove || c.title,
          sourceLabel: "Inbox Confirmation",
          lifeAreaId: c.lifeAreaId,
          tags: ["inbox-confirmed"],
          createdAt: now,
          updatedAt: now,
        });
        createdMemories.push(mem);
      } else {
        const task = await repo.tasks.create(session.userId, {
          id: newId(),
          title: c.title,
          itemType: c.itemType,
          status: "planned",
          priority: c.priority,
          dueDate: c.dueDate,
          plannedDate: c.plannedDate ?? now.slice(0, 10),
          estimatedMinutes: c.estimatedMinutes,
          energy: "medium",
          lifeAreaId: c.lifeAreaId,
          tags: ["inbox-confirmed"],
          firstMove: c.firstMove,
          reminderOffsets: c.dueDate ? ["-1d", "-2h"] : [],
          subtasks: [],
          postponeCount: 0,
          provenance: {
            title: "extracted",
            dueDate: c.dueDate ? "extracted" : undefined,
            plannedDate: "ai_estimate",
            estimatedMinutes: "ai_estimate",
          },
          history: [{ id: newId(), timestamp: now, actor: "user", summary: "Confirmed from Inbox" }],
          createdAt: now,
          updatedAt: now,
        });
        await scheduleRemindersForTask(session.userId, task);
        createdTasks.push(task);

        if (c.itemType === "follow_up" || c.itemType === "waiting_on" || c.itemType === "promise") {
          const loop = await repo.openLoops.create(session.userId, {
            id: newId(),
            kind: c.itemType === "waiting_on" ? "waiting_on" : c.itemType === "promise" ? "promise_owed" : "follow_up",
            title: c.title,
            personOrOrg: "Contact TBD",
            context: "Confirmed from Brain Inbox",
            expectedDate: c.plannedDate,
            nextAction: c.firstMove || "Follow up",
            status: "open",
            createdAt: now,
          });
          createdLoops.push(loop);
        }

        if (c.itemType === "opportunity") {
          const opp = await repo.opportunities.create(session.userId, {
            id: newId(),
            category: "internship",
            organization: "TBD",
            roleTitle: c.title,
            location: "TBD",
            capturedAt: now,
            deadlineDate: c.dueDate ?? now.slice(0, 10),
            stage: "saved",
            eligibilityNotes: [{ text: "Verify eligibility from official posting", verifiedByUser: false }],
            requiredDocs: [{ name: "Resume", ready: false }],
            nextStep: c.firstMove || "Review posting details",
          });
          createdOpportunities.push(opp);
        }
      }
    }

    await repo.inbox.update(session.userId, id, { triageStatus: "triaged" });

    return created({
      captureId: id,
      triageStatus: "triaged",
      createdTasks,
      createdMemories,
      createdLoops,
      createdOpportunities,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
