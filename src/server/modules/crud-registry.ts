import { getBackendRepository } from "@/server/db";
import { createResourceHandlers, newId } from "@/server/http/crud-handlers";
import { assertNoTaskDependencyCycle } from "@/server/modules/planning/dependency-graph";
import { scheduleRemindersForTask } from "@/server/modules/workflow/workflow-engine";
import {
  CalendarBlockCreateSchema,
  CalendarBlockUpdateSchema,
  GoalCreateSchema,
  GoalUpdateSchema,
  InboxCreateSchema,
  LifeAdminCreateSchema,
  LifeAdminUpdateSchema,
  LifeAreaCreateSchema,
  LifeAreaUpdateSchema,
  MemoryCreateSchema,
  MemoryUpdateSchema,
  OpenLoopCreateSchema,
  OpenLoopUpdateSchema,
  OpportunityCreateSchema,
  OpportunityUpdateSchema,
  PersonalRuleCreateSchema,
  PersonalRuleUpdateSchema,
  ProjectCreateSchema,
  ProjectUpdateSchema,
  RoutineCreateSchema,
  RoutineUpdateSchema,
  SkillCreateSchema,
  SkillUpdateSchema,
  TaskCreateSchema,
  TaskUpdateSchema,
} from "@/server/validation/schemas";
import { z } from "zod";

export const lifeAreaHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().lifeAreas,
  createSchema: LifeAreaCreateSchema,
  updateSchema: LifeAreaUpdateSchema,
  targetType: "life_area",
  buildEntity: (input, now) => ({
    id: newId(),
    ...input,
    createdAt: now,
    updatedAt: now,
  }),
});

export const inboxHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().inbox,
  createSchema: InboxCreateSchema,
  updateSchema: z.object({
    rawText: z.string().min(1).max(8000).optional(),
    triageStatus: z.enum(["unprocessed", "draft_ready", "triaged", "archived"]).optional(),
    candidates: z.array(z.any()).optional(),
  }),
  targetType: "inbox_capture",
  buildEntity: (input, now) => ({
    id: newId(),
    rawText: input.rawText.trim(),
    sourceType: input.sourceType,
    attachmentLabel: input.attachmentLabel,
    createdAt: now,
    triageStatus: "unprocessed" as const,
    candidates: [],
  }),
});

export const taskHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().tasks,
  createSchema: TaskCreateSchema,
  updateSchema: TaskUpdateSchema,
  targetType: "task",
  buildEntity: (input, now) => ({
    id: newId(),
    ...input,
    postponeCount: 0,
    provenance: {
      title: "user_entered" as const,
      dueDate: input.dueDate ? ("user_entered" as const) : undefined,
      plannedDate: input.plannedDate ? ("user_entered" as const) : undefined,
      estimatedMinutes: "user_entered" as const,
    },
    history: [{ id: newId(), timestamp: now, actor: "user" as const, summary: "Created via API" }],
    createdAt: now,
    updatedAt: now,
  }),
  beforeCreate: async (ownerId, task) => {
    const existing = await getBackendRepository().tasks.list(ownerId, { includeArchived: true });
    assertNoTaskDependencyCycle(existing, task.id, task.dependsOnIds);
  },
  beforeUpdate: async (ownerId, id, patch) => {
    if (patch.dependsOnIds) {
      const existing = await getBackendRepository().tasks.list(ownerId, { includeArchived: true });
      assertNoTaskDependencyCycle(existing, id, patch.dependsOnIds);
    }
  },
  afterCreate: async (ownerId, task) => {
    const repo = getBackendRepository();
    if (task.tags.length > 0) {
      for (const tag of task.tags) await repo.addTag(ownerId, tag);
    }
    await scheduleRemindersForTask(ownerId, task);
    await repo.enqueueOutboxEvent({
      ownerId,
      eventType: "task.created",
      aggregateType: "task",
      aggregateId: task.id,
      idempotencyKey: `outbox:task.created:${task.id}:${task.createdAt}`,
      payload: { title: task.title, dueDate: task.dueDate ?? null, priority: task.priority },
    });
  },
  afterUpdate: async (ownerId, task) => {
    await scheduleRemindersForTask(ownerId, task);
    await getBackendRepository().enqueueOutboxEvent({
      ownerId,
      eventType: "task.updated",
      aggregateType: "task",
      aggregateId: task.id,
      idempotencyKey: `outbox:task.updated:${task.id}:${task.updatedAt}`,
      payload: { status: task.status, plannedDate: task.plannedDate ?? null },
    });
  },
  afterRemove: async (ownerId, id) => {
    const repo = getBackendRepository();
    await repo.cancelJobsForSource(ownerId, "task", id);
    await repo.enqueueOutboxEvent({
      ownerId,
      eventType: "task.deleted",
      aggregateType: "task",
      aggregateId: id,
      idempotencyKey: `outbox:task.deleted:${id}:${Date.now()}`,
      payload: {},
    });
  },
});

export const projectHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().projects,
  createSchema: ProjectCreateSchema,
  updateSchema: ProjectUpdateSchema,
  targetType: "project",
  buildEntity: (input, now) => ({
    id: newId(),
    ...input,
    lastWorkedAt: now,
    checkpoint: input.checkpoint ?? {
      whatWasDone: "Project initialized.",
      whereStopped: "Ready to plan first milestone.",
      whatRemains: "Define next concrete action.",
      exactNextAction: "Outline key deliverables.",
      updatedAt: now,
    },
  }),
});

export const calendarHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().calendar,
  createSchema: CalendarBlockCreateSchema,
  updateSchema: CalendarBlockUpdateSchema,
  targetType: "calendar_block",
  buildEntity: (input) => ({
    id: newId(),
    ...input,
  }),
});

export const memoryHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().memory,
  createSchema: MemoryCreateSchema,
  updateSchema: MemoryUpdateSchema,
  targetType: "memory_record",
  buildEntity: (input, now) => ({
    id: newId(),
    ...input,
    createdAt: now,
    updatedAt: now,
  }),
});

export const commitmentHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().openLoops,
  createSchema: OpenLoopCreateSchema,
  updateSchema: OpenLoopUpdateSchema,
  targetType: "open_loop",
  buildEntity: (input, now) => ({
    id: newId(),
    ...input,
    createdAt: now,
  }),
});

export const lifeAdminHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().lifeAdmin,
  createSchema: LifeAdminCreateSchema,
  updateSchema: LifeAdminUpdateSchema,
  targetType: "life_admin",
  buildEntity: (input) => ({
    id: newId(),
    ...input,
  }),
});

export const opportunityHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().opportunities,
  createSchema: OpportunityCreateSchema,
  updateSchema: OpportunityUpdateSchema,
  targetType: "opportunity",
  buildEntity: (input, now) => ({
    id: newId(),
    ...input,
    capturedAt: now,
  }),
});

export const goalHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().goals,
  createSchema: GoalCreateSchema,
  updateSchema: GoalUpdateSchema,
  targetType: "goal",
  buildEntity: (input) => ({
    id: newId(),
    ...input,
  }),
});

export const routineHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().routines,
  createSchema: RoutineCreateSchema,
  updateSchema: RoutineUpdateSchema,
  targetType: "routine",
  buildEntity: (input) => ({
    id: newId(),
    ...input,
  }),
});

export const skillHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().skills,
  createSchema: SkillCreateSchema,
  updateSchema: SkillUpdateSchema,
  targetType: "skill",
  buildEntity: (input) => ({
    id: newId(),
    ...input,
  }),
});

export const ruleHandlers = createResourceHandlers({
  getStore: () => getBackendRepository().rules,
  createSchema: PersonalRuleCreateSchema,
  updateSchema: PersonalRuleUpdateSchema,
  targetType: "personal_rule",
  buildEntity: (input) => ({
    id: newId(),
    ...input,
  }),
});
