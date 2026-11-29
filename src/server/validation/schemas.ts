import { z } from "zod";

export const AdaptiveModeSchema = z.enum(["normal", "focus", "low_energy", "overload", "recovery"]);
export const ItemTypeSchema = z.enum([
  "task",
  "subtask",
  "event",
  "deadline",
  "recurring",
  "routine",
  "habit",
  "note",
  "idea",
  "promise",
  "follow_up",
  "waiting_on",
  "opportunity",
]);
export const TaskStatusSchema = z.enum([
  "inbox",
  "planned",
  "in_progress",
  "waiting",
  "completed",
  "cancelled",
  "archived",
]);
export const PrioritySchema = z.enum(["low", "medium", "high", "critical"]);
export const EnergySchema = z.enum(["low", "medium", "high"]);
export const SlipReasonSchema = z.enum([
  "forgot",
  "not_enough_time",
  "did_not_know_how_to_start",
  "too_large",
  "waiting_on_someone",
  "higher_priority_came_up",
  "no_longer_needed",
  "other",
]);
export const ChannelIdSchema = z.enum(["in_app", "web_push", "email", "whatsapp", "sms"]);

export const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  displayName: z.string().min(1).max(80),
  timezone: z.string().min(1).max(64).default("Asia/Kolkata"),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(128),
});

export const RecoverPasswordSchema = z.object({
  email: z.string().email(),
});

export const ProfileUpdateSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  timezone: z.string().min(1).max(64).optional(),
  phone: z.string().max(32).optional(),
  workStartHour: z.number().int().min(0).max(23).optional(),
  workEndHour: z.number().int().min(0).max(23).optional(),
  bufferMinutesPerDay: z.number().int().min(0).max(480).optional(),
  dailyPriorityCap: z.number().int().min(1).max(10).optional(),
  quietHoursStart: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  quietHoursEnd: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  maxDailyNotifications: z.number().int().min(1).max(50).optional(),
  notificationsPaused: z.boolean().optional(),
  adaptiveMode: AdaptiveModeSchema.optional(),
  aiAssistanceEnabled: z.boolean().optional(),
  analyticsEnabled: z.boolean().optional(),
  onboardingCompleted: z.boolean().optional(),
});

export const LifeAreaCreateSchema = z.object({
  name: z.string().min(1).max(60),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#1B6B82"),
  description: z.string().max(240).default(""),
});

export const LifeAreaUpdateSchema = LifeAreaCreateSchema.partial();

export const CustomTagCreateSchema = z.object({
  name: z.string().min(1).max(40),
});

export const InboxCreateSchema = z.object({
  rawText: z.string().min(1).max(8000),
  sourceType: z.enum(["text", "voice", "url", "distraction"]).default("text"),
  attachmentLabel: z.string().max(200).optional(),
});

export const SubtaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  completed: z.boolean().default(false),
  estimatedMinutes: z.number().int().min(1).max(480).optional(),
});

export const TaskCreateSchema = z.object({
  title: z.string().min(1).max(240),
  description: z.string().max(4000).optional(),
  itemType: ItemTypeSchema.default("task"),
  status: TaskStatusSchema.default("planned"),
  priority: PrioritySchema.default("medium"),
  isTopPriority: z.boolean().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dueTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  plannedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  plannedTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  estimatedMinutes: z.number().int().min(1).max(1440).default(25),
  actualMinutes: z.number().int().min(0).max(1440).optional(),
  energy: EnergySchema.default("medium"),
  lifeAreaId: z.string().min(1).default("area-personal"),
  projectId: z.string().optional(),
  tags: z.array(z.string().max(40)).default([]),
  firstMove: z.string().max(300).optional(),
  recurrenceLabel: z.string().max(80).optional(),
  reminderOffsets: z.array(z.string().max(16)).default([]),
  subtasks: z.array(SubtaskSchema).default([]),
  dependsOnIds: z.array(z.string()).default([]),
});

export const TaskUpdateSchema = z.object({
  title: z.string().min(1).max(240).optional(),
  description: z.string().max(4000).optional(),
  itemType: ItemTypeSchema.optional(),
  status: TaskStatusSchema.optional(),
  priority: PrioritySchema.optional(),
  isTopPriority: z.boolean().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dueTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  plannedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  plannedTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  estimatedMinutes: z.number().int().min(1).max(1440).optional(),
  actualMinutes: z.number().int().min(0).max(1440).optional(),
  energy: EnergySchema.optional(),
  lifeAreaId: z.string().min(1).optional(),
  projectId: z.string().optional(),
  tags: z.array(z.string().max(40)).optional(),
  firstMove: z.string().max(300).optional(),
  recurrenceLabel: z.string().max(80).optional(),
  reminderOffsets: z.array(z.string().max(16)).optional(),
  subtasks: z.array(SubtaskSchema).optional(),
  dependsOnIds: z.array(z.string()).optional(),
});

export const TaskLifecycleActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("complete") }),
  z.object({ action: z.literal("reopen") }),
  z.object({ action: z.literal("archive") }),
  z.object({ action: z.literal("restore") }),
  z.object({ action: z.literal("duplicate") }),
  z.object({
    action: z.literal("postpone"),
    newPlannedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    reason: SlipReasonSchema,
    note: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal("split"),
    subtaskTitles: z.array(z.string().min(1).max(200)).min(1).max(12),
  }),
]);

export const BulkIdsActionSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(100),
  action: z.enum(["complete", "archive", "restore", "delete", "reschedule"]),
  plannedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const ProjectCreateSchema = z.object({
  title: z.string().min(1).max(180),
  purpose: z.string().max(1000).default(""),
  desiredOutcome: z.string().max(1000).default(""),
  status: z.enum(["active", "stalled", "paused", "completed", "archived"]).default("active"),
  lifeAreaId: z.string().default("area-personal"),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  nextActionTaskId: z.string().optional(),
  blockers: z.array(z.string().max(240)).default([]),
  milestones: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().min(1).max(200),
        targetDate: z.string().optional(),
        completed: z.boolean().default(false),
      })
    )
    .default([]),
  links: z.array(z.object({ label: z.string().min(1), url: z.string().min(1) })).default([]),
  checkpoint: z
    .object({
      whatWasDone: z.string().default(""),
      whereStopped: z.string().default(""),
      whatRemains: z.string().default(""),
      exactNextAction: z.string().default(""),
      updatedAt: z.string().default(() => new Date().toISOString()),
    })
    .optional(),
});

export const ProjectUpdateSchema = ProjectCreateSchema.partial();

export const CalendarBlockCreateSchema = z.object({
  title: z.string().min(1).max(200),
  kind: z.enum(["event", "hard_deadline", "work_session", "buffer", "commute"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  lifeAreaId: z.string().optional(),
  linkedTaskId: z.string().optional(),
  linkedProjectId: z.string().optional(),
  location: z.string().max(200).optional(),
  isFixed: z.boolean().default(false),
});

export const CalendarBlockUpdateSchema = CalendarBlockCreateSchema.partial();

export const MemoryCreateSchema = z.object({
  kind: z.enum(["note", "decision", "link", "reference"]),
  title: z.string().min(1).max(200),
  content: z.string().min(1).max(10000),
  rationale: z.string().max(2000).optional(),
  sourceLabel: z.string().max(160).default("Manual Entry"),
  sourceUrl: z.string().url().optional(),
  projectId: z.string().optional(),
  lifeAreaId: z.string().optional(),
  tags: z.array(z.string().max(40)).default([]),
});

export const MemoryUpdateSchema = MemoryCreateSchema.partial();

export const OpenLoopCreateSchema = z.object({
  kind: z.enum(["promise_owed", "reply_owed", "follow_up", "waiting_on", "occasion"]),
  title: z.string().min(1).max(200),
  personOrOrg: z.string().min(1).max(160),
  context: z.string().max(1000).default(""),
  expectedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  nextAction: z.string().max(300).default(""),
  status: z.enum(["open", "nudged", "resolved", "archived"]).default("open"),
});

export const OpenLoopUpdateSchema = OpenLoopCreateSchema.partial();

export const OpportunityCreateSchema = z.object({
  category: z.enum(["internship", "job", "placement", "scholarship", "competition", "event"]),
  organization: z.string().min(1).max(160),
  roleTitle: z.string().min(1).max(200),
  location: z.string().max(120).default("TBD"),
  sourceUrl: z.string().url().optional(),
  deadlineDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  stage: z.enum(["saved", "preparing", "applied", "interviewing", "offer", "closed"]).default("saved"),
  eligibilityNotes: z.array(z.object({ text: z.string(), verifiedByUser: z.boolean() })).default([]),
  requiredDocs: z.array(z.object({ name: z.string(), ready: z.boolean() })).default([]),
  nextStep: z.string().max(300).default(""),
  interviewDate: z.string().optional(),
  notes: z.string().max(2000).optional(),
});

export const OpportunityUpdateSchema = OpportunityCreateSchema.partial();

export const LifeAdminCreateSchema = z.object({
  category: z.enum(["errand", "bill", "purchase", "subscription", "document_expiry", "appointment", "maintenance", "travel"]),
  title: z.string().min(1).max(200),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  amountLabel: z.string().max(80).optional(),
  isManualEstimate: z.boolean().optional(),
  status: z.enum(["upcoming", "done"]).default("upcoming"),
  notes: z.string().max(1000).optional(),
});

export const LifeAdminUpdateSchema = LifeAdminCreateSchema.partial();

export const GoalCreateSchema = z.object({
  title: z.string().min(1).max(200),
  horizon: z.enum(["quarter", "year", "long_term"]).default("quarter"),
  lifeAreaId: z.string().default("area-personal"),
  whyItMatters: z.string().max(500).default(""),
  linkedProjectIds: z.array(z.string()).default([]),
  progressPercent: z.number().int().min(0).max(100).default(0),
});

export const GoalUpdateSchema = GoalCreateSchema.partial();

export const RoutineCreateSchema = z.object({
  title: z.string().min(1).max(160),
  anchorCue: z.string().min(1).max(240),
  cadence: z.string().max(60).default("Daily"),
  estimatedMinutes: z.number().int().min(1).max(240).default(15),
  completedToday: z.boolean().default(false),
  lifeAreaId: z.string().default("area-personal"),
});

export const RoutineUpdateSchema = RoutineCreateSchema.partial();

export const SkillCreateSchema = z.object({
  name: z.string().min(1).max(160),
  goalId: z.string().optional(),
  currentFocus: z.string().max(300).default(""),
  practiceMinutesThisWeek: z.number().int().min(0).max(10080).default(0),
  resourceLabel: z.string().max(200).default(""),
});

export const SkillUpdateSchema = SkillCreateSchema.partial();

export const CustomReminderCreateSchema = z.object({
  title: z.string().min(1).max(240),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dueTime: z.string().regex(/^\d{2}:\d{2}$/).default("09:00"),
  channel: ChannelIdSchema.default("in_app"),
  linkedTaskId: z.string().optional(),
  notes: z.string().max(500).optional(),
  status: z.enum(["scheduled", "completed", "archived"]).default("scheduled"),
});

export const CustomReminderUpdateSchema = CustomReminderCreateSchema.partial();

export const FocusSessionCreateSchema = z.object({
  taskId: z.string().optional(),
  taskTitle: z.string().min(1).max(240),
  intention: z.string().max(400).default(""),
  plannedMinutes: z.number().int().min(1).max(240),
  elapsedSeconds: z.number().int().min(0).max(86400).default(0),
  startedAt: z.string(),
  endedAt: z.string().optional(),
  completionNote: z.string().max(1000).optional(),
  parkedDistractions: z.array(z.string().max(500)).default([]),
});

export const ReviewCreateSchema = z.object({
  kind: z.enum(["daily", "weekly"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  wins: z.array(z.string().max(240)).default([]),
  unfinishedSummary: z.string().max(1000).default(""),
  adjustmentNote: z.string().max(1000).default(""),
  energyRating: z.number().int().min(1).max(5).default(3),
});

export const PersonalRuleCreateSchema = z.object({
  name: z.string().min(1).max(160),
  description: z.string().max(400).default(""),
  conditionSummary: z.string().min(1).max(240),
  actionSummary: z.string().min(1).max(240),
  enabled: z.boolean().default(true),
  approvalPolicy: z.enum(["automatic_notice", "ask_before_changing", "hard_guardrail"]).default("automatic_notice"),
  thresholdValue: z.number().int().min(1).max(100).optional(),
});

export const PersonalRuleUpdateSchema = PersonalRuleCreateSchema.partial();

export const ChannelPreferencePatchSchema = z.object({
  channel: ChannelIdSchema,
  optedIn: z.boolean(),
  enabled: z.boolean().optional(),
  destinationHint: z.string().max(160).optional(),
  allowedTypes: z.array(z.string()).optional(),
  isPrimary: z.boolean().optional(),
  isFallback: z.boolean().optional(),
});

export const PushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export const AIOrganizeRequestSchema = z.object({
  rawText: z.string().min(1).max(8000),
  referenceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  captureId: z.string().optional(),
});

export const AIAssistRequestSchema = z.object({
  question: z.string().min(1).max(1000),
  confirmedActionId: z.string().optional(),
});
