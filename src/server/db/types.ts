import type {
  CalendarBlock,
  CustomReminder,
  FocusSession,
  Goal,
  InboxCapture,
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
  Task,
  UserProfile,
} from "@/domain/models";

export interface OwnedMeta {
  ownerId: string;
  archivedAt?: string;
}

export type OwnedTask = Task & OwnedMeta;
export type OwnedProject = Project & OwnedMeta;
export type OwnedCalendarBlock = CalendarBlock & OwnedMeta;
export type OwnedMemoryRecord = MemoryRecord & OwnedMeta;
export type OwnedOpenLoop = OpenLoop & OwnedMeta;
export type OwnedOpportunity = Opportunity & OwnedMeta;
export type OwnedLifeAdminItem = LifeAdminItem & OwnedMeta;
export type OwnedGoal = Goal & OwnedMeta;
export type OwnedRoutine = RoutineItem & OwnedMeta;
export type OwnedSkill = SkillItem & OwnedMeta;
export type OwnedFocusSession = FocusSession & OwnedMeta;
export type OwnedReview = ReviewEntry & OwnedMeta;
export type OwnedPersonalRule = PersonalRule & OwnedMeta;
export type OwnedCustomReminder = CustomReminder & OwnedMeta;
export type OwnedInboxCapture = InboxCapture & OwnedMeta;
export type OwnedLifeArea = LifeArea & OwnedMeta & { createdAt: string; updatedAt: string };

export interface LocalAuthUser {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
}

export interface ConsentRecordEntity {
  id: string;
  ownerId: string;
  channel: NotificationChannelId;
  action: "opt_in" | "opt_out";
  scope: string;
  source: string;
  recordedAt: string;
}

export interface PushSubscriptionEntity {
  id: string;
  ownerId: string;
  endpoint: string;
  p256dh: string;
  authSecret: string;
  createdAt: string;
}

export type DurableJobStatus =
  | "scheduled"
  | "queued"
  | "provider_accepted"
  | "delivered"
  | "deferred_quiet_hours"
  | "cancelled"
  | "failed_retrying"
  | "dead_letter";

export interface NotificationJobEntity {
  id: string;
  ownerId: string;
  sourceKind: "task" | "custom_reminder" | "calendar_block" | "daily_summary" | "weekly_review";
  sourceId: string;
  channel: NotificationChannelId;
  notifType: NotificationItem["type"];
  title: string;
  body: string;
  reason: string;
  idempotencyKey: string;
  dependsOnJobId?: string;
  scheduledFor: string; // ISO UTC
  status: DurableJobStatus;
  attemptCount: number;
  maxAttempts: number;
  nextRetryAt?: string;
  lastError?: string;
  lockedUntil?: string;
  workerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OutboxEventEntity {
  id: string;
  ownerId: string;
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  idempotencyKey: string;
  payload: Record<string, unknown>;
  status: "pending" | "processing" | "processed" | "failed";
  attemptCount: number;
  lockedUntil?: string;
  workerId?: string;
  lastError?: string;
  createdAt: string;
  processedAt?: string;
}

export interface GoogleConnectionEntity {
  id: string;
  ownerId: string;
  provider: "google";
  googleEmail?: string;
  grantedScopes: string[];
  encryptedRefreshToken: string;
  status: "connected" | "revoked" | "error";
  lastSyncAt?: string;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoogleSyncCursorEntity {
  id: string;
  ownerId: string;
  connector: "calendar" | "gmail" | "drive" | "tasks";
  cursorValue: string;
  updatedAt: string;
}

export interface OAuthPendingStateEntity {
  state: string;
  ownerId: string;
  codeVerifier: string;
  requestedCapabilities: string[];
  expiresAt: string;
}

export type GeminiModelRole =
  | "fast_capture_model"
  | "reasoning_model"
  | "multimodal_model"
  | "embedding_model";

export interface AiConversationMessage {
  role: "user" | "assistant" | "tool";
  content: string;
  createdAt: string;
  citations?: string[];
}

export interface AiConversationEntity {
  id: string;
  ownerId: string;
  title: string;
  messages: AiConversationMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AiUsageEventEntity {
  id: string;
  ownerId: string;
  conversationId?: string;
  feature: string;
  modelRole: GeminiModelRole;
  modelId: string;
  mode: "provider" | "fallback";
  inputTokensEst: number;
  outputTokensEst: number;
  createdAt: string;
}

export interface NotificationAttemptEntity {
  id: string;
  jobId: string;
  ownerId: string;
  idempotencyKey: string;
  channel: NotificationChannelId;
  status:
    | "queued"
    | "provider_accepted"
    | "delivered"
    | "not_configured_skipped"
    | "cancelled"
    | "failed";
  providerMessageId?: string;
  detail: string;
  attemptedAt: string;
}

export interface WorkflowRunEntity {
  id: string;
  ownerId: string;
  workflowName: string;
  triggerSource: string;
  idempotencyKey: string;
  status: "pending" | "running" | "completed" | "failed" | "cancelled";
  payload: Record<string, unknown>;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditEventEntity {
  id: string;
  ownerId: string;
  actor: "user" | "system_rule" | "workflow_worker" | "ai_confirmed";
  safetyTier: "read" | "low_write" | "confirm_important" | "confirm_external";
  actionName: string;
  targetType: string;
  targetId?: string;
  outcome: "allowed" | "denied" | "completed" | "failed";
  createdAt: string;
}

export interface ListQuery {
  search?: string;
  includeArchived?: boolean;
  status?: string;
  lifeAreaId?: string;
  kind?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface ICrudStore<T extends { id: string; ownerId: string; archivedAt?: string }> {
  list(ownerId: string, query?: ListQuery): Promise<T[]>;
  getById(ownerId: string, id: string): Promise<T | null>;
  create(ownerId: string, item: Omit<T, "ownerId">): Promise<T>;
  update(ownerId: string, id: string, patch: Partial<T>): Promise<T | null>;
  archive(ownerId: string, id: string): Promise<T | null>;
  restore(ownerId: string, id: string): Promise<T | null>;
  remove(ownerId: string, id: string): Promise<boolean>;
}

export interface IBackendRepository {
  readonly mode: "in_memory" | "supabase";

  // Local Auth Store (used only when Supabase Auth is not configured)
  findAuthUserByEmail(email: string): Promise<LocalAuthUser | null>;
  createAuthUser(user: LocalAuthUser): Promise<LocalAuthUser>;

  // Profile & User Management
  getProfile(ownerId: string): Promise<(UserProfile & { ownerId: string }) | null>;
  upsertProfile(ownerId: string, profile: UserProfile): Promise<UserProfile & { ownerId: string }>;
  deleteUserAccount(ownerId: string): Promise<void>;

  // Custom Tags
  listTags(ownerId: string): Promise<string[]>;
  addTag(ownerId: string, tag: string): Promise<string[]>;
  removeTag(ownerId: string, tag: string): Promise<string[]>;

  // Core CRUD Collections
  lifeAreas: ICrudStore<OwnedLifeArea>;
  inbox: ICrudStore<OwnedInboxCapture>;
  tasks: ICrudStore<OwnedTask>;
  projects: ICrudStore<OwnedProject>;
  calendar: ICrudStore<OwnedCalendarBlock>;
  memory: ICrudStore<OwnedMemoryRecord>;
  openLoops: ICrudStore<OwnedOpenLoop>;
  opportunities: ICrudStore<OwnedOpportunity>;
  lifeAdmin: ICrudStore<OwnedLifeAdminItem>;
  goals: ICrudStore<OwnedGoal>;
  routines: ICrudStore<OwnedRoutine>;
  skills: ICrudStore<OwnedSkill>;
  focusSessions: ICrudStore<OwnedFocusSession>;
  reviews: ICrudStore<OwnedReview>;
  rules: ICrudStore<OwnedPersonalRule>;
  customReminders: ICrudStore<OwnedCustomReminder>;

  // Notification & Workflow Infrastructure
  listChannels(ownerId: string): Promise<NotificationChannelConfig[]>;
  upsertChannel(ownerId: string, config: NotificationChannelConfig): Promise<NotificationChannelConfig>;
  recordConsent(entry: Omit<ConsentRecordEntity, "id">): Promise<ConsentRecordEntity>;
  listConsents(ownerId: string): Promise<ConsentRecordEntity[]>;
  savePushSubscription(sub: Omit<PushSubscriptionEntity, "id" | "createdAt">): Promise<PushSubscriptionEntity>;
  listPushSubscriptions(ownerId: string): Promise<PushSubscriptionEntity[]>;

  listNotifications(ownerId: string): Promise<(NotificationItem & { ownerId: string })[]>;
  createNotification(item: Omit<NotificationItem, "id"> & { ownerId: string }): Promise<NotificationItem & { ownerId: string }>;
  updateNotification(ownerId: string, id: string, patch: Partial<NotificationItem>): Promise<(NotificationItem & { ownerId: string }) | null>;

  createNotificationJob(job: Omit<NotificationJobEntity, "id" | "createdAt" | "updatedAt">): Promise<NotificationJobEntity>;
  listNotificationJobs(ownerId: string): Promise<NotificationJobEntity[]>;
  listDueNotificationJobs(nowIso: string): Promise<NotificationJobEntity[]>;
  updateNotificationJob(jobId: string, patch: Partial<NotificationJobEntity>): Promise<NotificationJobEntity | null>;
  acquireJobLease(jobId: string, workerId: string, leaseMs: number, nowIso: string): Promise<boolean>;
  cancelJobsForSource(ownerId: string, sourceKind: NotificationJobEntity["sourceKind"], sourceId: string): Promise<number>;

  enqueueOutboxEvent(event: Omit<OutboxEventEntity, "id" | "attemptCount" | "status" | "createdAt">): Promise<OutboxEventEntity>;
  listOutboxEvents(ownerId: string): Promise<OutboxEventEntity[]>;
  listPendingOutboxEvents(nowIso: string): Promise<OutboxEventEntity[]>;
  updateOutboxEvent(eventId: string, patch: Partial<OutboxEventEntity>): Promise<OutboxEventEntity | null>;

  recordNotificationAttempt(attempt: Omit<NotificationAttemptEntity, "id" | "attemptedAt">): Promise<NotificationAttemptEntity | null>;
  listNotificationAttempts(ownerId: string): Promise<NotificationAttemptEntity[]>;
  updateAttemptByProviderMessageId(providerMessageId: string, status: NotificationAttemptEntity["status"]): Promise<boolean>;

  createWorkflowRun(run: Omit<WorkflowRunEntity, "id" | "createdAt" | "updatedAt">): Promise<WorkflowRunEntity>;
  listWorkflowRuns(ownerId: string): Promise<WorkflowRunEntity[]>;
  updateWorkflowRun(runId: string, patch: Partial<WorkflowRunEntity>): Promise<WorkflowRunEntity | null>;

  recordAuditEvent(event: Omit<AuditEventEntity, "id" | "createdAt">): Promise<AuditEventEntity>;
  listAuditEvents(ownerId: string): Promise<AuditEventEntity[]>;

  // Google Workspace OAuth & Sync
  getGoogleConnection(ownerId: string): Promise<GoogleConnectionEntity | null>;
  upsertGoogleConnection(conn: Omit<GoogleConnectionEntity, "id" | "createdAt" | "updatedAt">): Promise<GoogleConnectionEntity>;
  deleteGoogleConnection(ownerId: string): Promise<boolean>;
  saveOAuthPendingState(entry: OAuthPendingStateEntity): Promise<void>;
  consumeOAuthPendingState(state: string, ownerId: string): Promise<OAuthPendingStateEntity | null>;
  getSyncCursor(ownerId: string, connector: GoogleSyncCursorEntity["connector"]): Promise<GoogleSyncCursorEntity | null>;
  upsertSyncCursor(ownerId: string, connector: GoogleSyncCursorEntity["connector"], cursorValue: string): Promise<GoogleSyncCursorEntity>;

  // AI Conversations & Metering
  createAiConversation(ownerId: string, title: string, initialMessages?: AiConversationMessage[]): Promise<AiConversationEntity>;
  listAiConversations(ownerId: string): Promise<AiConversationEntity[]>;
  appendAiConversationMessage(ownerId: string, conversationId: string, message: AiConversationMessage): Promise<AiConversationEntity | null>;
  recordAiUsageEvent(event: Omit<AiUsageEventEntity, "id" | "createdAt">): Promise<AiUsageEventEntity>;
  listAiUsageEvents(ownerId: string): Promise<AiUsageEventEntity[]>;
}
