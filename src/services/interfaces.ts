import type {
  AdaptiveMode,
  CalendarBlock,
  CustomReminder,
  DeliveryAttempt,
  ExtractedCandidate,
  FocusSession,
  Goal,
  InboxCapture,
  ItemType,
  LifeAdminItem,
  LifeArea,
  MemoryRecord,
  NotificationChannelConfig,
  NotificationChannelId,
  NotificationItem,
  OpenLoop,
  Opportunity,
  PersonalRule,
  Project,
  ReviewEntry,
  RoutineItem,
  SkillItem,
  SlipReason,
  SystemPreviewMode,
  Task,
  UserProfile,
} from "@/domain/models";

export interface AnchorStateSnapshot {
  todayDate: string;
  profile: UserProfile;
  lifeAreas: LifeArea[];
  customTags: string[];
  inbox: InboxCapture[];
  tasks: Task[];
  projects: Project[];
  calendarBlocks: CalendarBlock[];
  openLoops: OpenLoop[];
  memories: MemoryRecord[];
  opportunities: Opportunity[];
  goals: Goal[];
  skills: SkillItem[];
  routines: RoutineItem[];
  lifeAdmin: LifeAdminItem[];
  customReminders: CustomReminder[];
  rules: PersonalRule[];
  channels: NotificationChannelConfig[];
  notifications: NotificationItem[];
  deliveryAttempts: DeliveryAttempt[];
  focusSessions: FocusSession[];
  reviews: ReviewEntry[];
  previewMode: SystemPreviewMode;
}

export interface IAnchorStoreActions {
  setPreviewMode: (mode: SystemPreviewMode) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  setAdaptiveMode: (mode: AdaptiveMode) => void;

  // Custom Life Areas & Tags
  addLifeArea: (area: Omit<LifeArea, "id">) => LifeArea;
  updateLifeArea: (areaId: string, patch: Partial<Omit<LifeArea, "id">>) => void;
  deleteLifeArea: (areaId: string) => void;
  addCustomTag: (tag: string) => void;
  removeCustomTag: (tag: string) => void;

  // Capture & Inbox Triage
  captureThought: (rawText: string, sourceType?: InboxCapture["sourceType"], attachmentLabel?: string) => InboxCapture;
  runMockAIParse: (captureId: string) => void;
  confirmExtractedCandidates: (captureId: string, candidates: ExtractedCandidate[]) => void;
  archiveInboxCapture: (captureId: string) => void;

  // Tasks & Execution
  addTask: (task: Omit<Task, "id" | "createdAt" | "updatedAt" | "history" | "postponeCount">) => Task;
  batchAddTasks: (items: { title: string; itemType: ItemType; lifeAreaId: string; estimatedMinutes?: number; plannedDate?: string }[]) => Task[];
  updateTask: (taskId: string, patch: Partial<Task>, summary?: string) => void;
  duplicateTask: (taskId: string) => Task | null;
  archiveTask: (taskId: string) => void;
  restoreTask: (taskId: string) => void;
  toggleTaskComplete: (taskId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  postponeTask: (taskId: string, newPlannedDate: string, reason: SlipReason, note?: string) => void;
  splitTaskIntoSubtasks: (taskId: string, titles: string[]) => void;
  deleteTask: (taskId: string) => void;

  // Projects & Checkpoints
  addProject: (project: Omit<Project, "id">) => Project;
  updateProject: (projectId: string, patch: Partial<Project>) => void;
  addProjectMilestone: (projectId: string, title: string, targetDate?: string) => void;
  addProjectBlocker: (projectId: string, blocker: string) => void;
  removeProjectBlocker: (projectId: string, idx: number) => void;
  archiveProject: (projectId: string) => void;
  restoreProject: (projectId: string) => void;
  deleteProject: (projectId: string) => void;
  updateProjectCheckpoint: (projectId: string, checkpoint: Partial<Project["checkpoint"]>) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;
  reviveProject: (projectId: string, nextActionTitle: string) => void;

  // Focus & First Move
  logFocusSession: (session: Omit<FocusSession, "id">) => void;

  // Calendar
  addCalendarBlock: (block: Omit<CalendarBlock, "id">) => CalendarBlock;
  updateCalendarBlock: (blockId: string, patch: Partial<CalendarBlock>) => void;
  duplicateCalendarBlock: (blockId: string) => void;
  deleteCalendarBlock: (blockId: string) => void;

  // Open Loops
  addOpenLoop: (loop: Omit<OpenLoop, "id" | "createdAt">) => OpenLoop;
  updateOpenLoop: (loopId: string, patch: Partial<OpenLoop>) => void;
  updateOpenLoopStatus: (loopId: string, status: OpenLoop["status"]) => void;
  deleteOpenLoop: (loopId: string) => void;

  // Memory Vault
  addMemoryRecord: (record: Omit<MemoryRecord, "id" | "createdAt" | "updatedAt">) => MemoryRecord;
  updateMemoryRecord: (recordId: string, patch: Partial<MemoryRecord>) => void;
  duplicateMemoryRecord: (recordId: string) => void;
  deleteMemoryRecord: (recordId: string) => void;

  // Opportunities
  addOpportunity: (opp: Omit<Opportunity, "id" | "capturedAt">) => Opportunity;
  updateOpportunity: (oppId: string, patch: Partial<Opportunity>) => void;
  updateOpportunityStage: (oppId: string, stage: Opportunity["stage"]) => void;
  addOpportunityEligibility: (oppId: string, text: string) => void;
  addOpportunityDoc: (oppId: string, name: string) => void;
  toggleOpportunityEligibility: (oppId: string, idx: number) => void;
  toggleOpportunityDoc: (oppId: string, idx: number) => void;
  deleteOpportunity: (oppId: string) => void;

  // Goals, Skills, Routines, Life Admin
  addGoal: (goal: Omit<Goal, "id">) => Goal;
  updateGoal: (goalId: string, patch: Partial<Goal>) => void;
  deleteGoal: (goalId: string) => void;
  addRoutine: (routine: Omit<RoutineItem, "id">) => RoutineItem;
  updateRoutine: (routineId: string, patch: Partial<RoutineItem>) => void;
  deleteRoutine: (routineId: string) => void;
  toggleRoutineToday: (routineId: string) => void;
  addSkill: (skill: Omit<SkillItem, "id">) => void;
  toggleLifeAdminDone: (itemId: string) => void;
  addLifeAdminItem: (item: Omit<LifeAdminItem, "id">) => LifeAdminItem;
  updateLifeAdminItem: (itemId: string, patch: Partial<LifeAdminItem>) => void;
  deleteLifeAdminItem: (itemId: string) => void;

  // Custom Reminders & Notifications
  addCustomReminder: (reminder: Omit<CustomReminder, "id" | "createdAt">) => CustomReminder;
  updateCustomReminder: (reminderId: string, patch: Partial<CustomReminder>) => void;
  deleteCustomReminder: (reminderId: string) => void;

  // Reviews & Rules
  addReview: (review: Omit<ReviewEntry, "id">) => void;
  toggleRule: (ruleId: string) => void;
  updateRuleThreshold: (ruleId: string, threshold: number) => void;

  // Notifications (Phase 1 Mock)
  toggleChannelOptIn: (channelId: NotificationChannelId, optIn: boolean) => void;
  sendMockTestNotification: (channelId: NotificationChannelId) => void;
  markNotificationRead: (notificationId: string) => void;
  snoozeNotification: (notificationId: string) => void;

  // Recovery & System
  applyMinimumViableDay: (keepIds: string[], moveToDate: string) => void;
  resetDemoState: () => void;
}
