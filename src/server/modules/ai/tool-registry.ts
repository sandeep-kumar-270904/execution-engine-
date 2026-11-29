import { z } from "zod";
import { computeDailyCapacity } from "@/domain/capacity";
import { getBackendRepository } from "@/server/db";
import { newId } from "@/server/http/crud-handlers";
import { AppError } from "@/server/http/response";
import { recallPersonalContext } from "@/server/modules/ai/ai-agent-service";

export type ToolSafetyTier = "read" | "write_confirm_required";
export type ToolRiskTier =
  | "tier_0_read"
  | "tier_1_draft"
  | "tier_2_reversible"
  | "tier_3_external"
  | "tier_4_destructive";

export interface RegisteredToolSpec<TArgs extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  safetyTier: ToolSafetyTier;
  riskTier: ToolRiskTier;
  schema: TArgs;
  execute: (ownerId: string, args: z.infer<TArgs>, confirm: boolean) => Promise<unknown>;
}

const ListTasksArgs = z.object({
  status: z.string().optional(),
  search: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(15),
});

const CapacityArgs = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const RecallArgs = z.object({
  query: z.string().min(1).max(300),
});

const CreateTaskDraftArgs = z.object({
  title: z.string().min(1).max(200),
  estimatedMinutes: z.number().int().min(5).max(480).default(25),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  plannedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  firstMove: z.string().max(240).optional(),
});

const CompleteTaskArgs = z.object({
  taskId: z.string().min(1),
});

export const ANCHOR_AI_TOOLS: Record<string, RegisteredToolSpec> = {
  list_tasks: {
    name: "list_tasks",
    description: "List tasks owned by the authenticated user (optionally filtered by status or search).",
    safetyTier: "read",
    riskTier: "tier_0_read",
    schema: ListTasksArgs,
    execute: async (ownerId, rawArgs) => {
      const args = ListTasksArgs.parse(rawArgs);
      const tasks = await getBackendRepository().tasks.list(ownerId, {
        status: args.status,
        search: args.search,
      });
      return { tasks: tasks.slice(0, args.limit), total: tasks.length };
    },
  },
  get_daily_capacity: {
    name: "get_daily_capacity",
    description: "Compute realistic capacity and window-fitting tasks for YYYY-MM-DD.",
    safetyTier: "read",
    riskTier: "tier_0_read",
    schema: CapacityArgs,
    execute: async (ownerId, rawArgs) => {
      const args = CapacityArgs.parse(rawArgs);
      const repo = getBackendRepository();
      const [profile, tasks, blocks] = await Promise.all([
        repo.getProfile(ownerId),
        repo.tasks.list(ownerId),
        repo.calendar.list(ownerId),
      ]);
      if (!profile) throw new AppError(404, "NOT_FOUND", "Profile not found.");
      return computeDailyCapacity(args.date, profile, blocks, tasks);
    },
  },
  recall_memory: {
    name: "recall_memory",
    description: "Search the authenticated user's personal memory, tasks, and open loops.",
    safetyTier: "read",
    riskTier: "tier_0_read",
    schema: RecallArgs,
    execute: async (ownerId, rawArgs) => {
      const args = RecallArgs.parse(rawArgs);
      return recallPersonalContext(ownerId, args.query);
    },
  },
  create_task_draft: {
    name: "create_task_draft",
    description: "Preview or confirm creating a new task for the authenticated user.",
    safetyTier: "write_confirm_required",
    riskTier: "tier_2_reversible",
    schema: CreateTaskDraftArgs,
    execute: async (ownerId, rawArgs, confirm) => {
      const args = CreateTaskDraftArgs.parse(rawArgs);
      if (!confirm) {
        return {
          status: "confirmation_required",
          proposedAction: "create_task",
          preview: args,
        };
      }
      const now = new Date().toISOString();
      const created = await getBackendRepository().tasks.create(ownerId, {
        id: newId(),
        title: args.title,
        itemType: "task",
        status: "planned",
        priority: args.priority,
        plannedDate: args.plannedDate,
        dueDate: args.dueDate,
        estimatedMinutes: args.estimatedMinutes,
        energy: "medium",
        lifeAreaId: "area-personal",
        tags: [],
        firstMove: args.firstMove ?? "Open and take a 5-minute first step.",
        postponeCount: 0,
        reminderOffsets: [],
        subtasks: [],
        dependsOnIds: [],
        provenance: {
          title: "ai_estimate",
          estimatedMinutes: "ai_estimate",
        },
        history: [{ id: newId(), timestamp: now, actor: "mock_ai", summary: "Confirmed AI tool task creation" }],
        createdAt: now,
        updatedAt: now,
      });
      return { status: "executed", task: created };
    },
  },
  complete_task: {
    name: "complete_task",
    description: "Mark an owned task complete (requires explicit confirm: true).",
    safetyTier: "write_confirm_required",
    riskTier: "tier_2_reversible",
    schema: CompleteTaskArgs,
    execute: async (ownerId, rawArgs, confirm) => {
      const args = CompleteTaskArgs.parse(rawArgs);
      const repo = getBackendRepository();
      const existing = await repo.tasks.getById(ownerId, args.taskId);
      if (!existing) throw new AppError(404, "NOT_FOUND", "Task not found.");
      if (!confirm) {
        return {
          status: "confirmation_required",
          proposedAction: "complete_task",
          preview: { id: existing.id, title: existing.title },
        };
      }
      const now = new Date().toISOString();
      const updated = await repo.tasks.update(ownerId, args.taskId, {
        status: "completed",
        updatedAt: now,
        history: [...existing.history, { id: newId(), timestamp: now, actor: "mock_ai", summary: "Completed via confirmed tool" }],
      });
      return { status: "executed", task: updated };
    },
  },
};

export function listAllowlistedTools() {
  return Object.values(ANCHOR_AI_TOOLS).map((tool) => ({
    name: tool.name,
    description: tool.description,
    safetyTier: tool.safetyTier,
    riskTier: tool.riskTier,
  }));
}

export async function executeAllowlistedTool(opts: {
  ownerId: string;
  toolName: string;
  args: Record<string, unknown>;
  confirm: boolean;
}) {
  const spec = ANCHOR_AI_TOOLS[opts.toolName];
  if (!spec) {
    await getBackendRepository().recordAuditEvent({
      ownerId: opts.ownerId,
      actor: "ai_confirmed",
      safetyTier: "confirm_important",
      actionName: `ai.tool.${opts.toolName}`,
      targetType: "ai_tool",
      outcome: "denied",
    });
    throw new AppError(403, "TOOL_NOT_ALLOWLISTED", `Tool '${opts.toolName}' is not in ANCHOR's allowlist.`);
  }

  // Strip any spoofed ownerId supplied by untrusted prompts/clients
  const cleanArgs = { ...opts.args };
  delete cleanArgs.ownerId;
  delete cleanArgs.owner_id;

  const result = await spec.execute(opts.ownerId, cleanArgs, opts.confirm);

  await getBackendRepository().recordAuditEvent({
    ownerId: opts.ownerId,
    actor: "ai_confirmed",
    safetyTier: spec.safetyTier === "read" ? "read" : "confirm_important",
    actionName: `ai.tool.${spec.name}`,
    targetType: "ai_tool",
    outcome: spec.safetyTier === "write_confirm_required" && !opts.confirm ? "allowed" : "completed",
  });

  return {
    toolName: spec.name,
    safetyTier: spec.safetyTier,
    riskTier: spec.riskTier,
    result,
  };
}
