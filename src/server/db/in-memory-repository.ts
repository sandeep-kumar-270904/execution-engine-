import crypto from "crypto";
import type { NotificationChannelConfig, NotificationItem, UserProfile } from "@/domain/models";
import { INITIAL_ANCHOR_SEED } from "@/services/mock/seed";
import type {
  AiConversationEntity,
  AiConversationMessage,
  AiUsageEventEntity,
  AuditEventEntity,
  ConsentRecordEntity,
  GoogleConnectionEntity,
  GoogleSyncCursorEntity,
  IBackendRepository,
  ICrudStore,
  ListQuery,
  LocalAuthUser,
  NotificationAttemptEntity,
  NotificationJobEntity,
  OAuthPendingStateEntity,
  OutboxEventEntity,
  OwnedCalendarBlock,
  OwnedCustomReminder,
  OwnedFocusSession,
  OwnedGoal,
  OwnedInboxCapture,
  OwnedLifeAdminItem,
  OwnedLifeArea,
  OwnedMemoryRecord,
  OwnedOpenLoop,
  OwnedOpportunity,
  OwnedPersonalRule,
  OwnedProject,
  OwnedReview,
  OwnedRoutine,
  OwnedSkill,
  OwnedTask,
  PushSubscriptionEntity,
  WorkflowRunEntity,
} from "./types";

function matchesQuery<T extends Record<string, unknown>>(item: T, query?: ListQuery): boolean {
  if (!query?.includeArchived && item.archivedAt) return false;
  if (query?.status && item.status !== query.status && item.triageStatus !== query.status && item.stage !== query.status) {
    return false;
  }
  if (query?.lifeAreaId && item.lifeAreaId !== query.lifeAreaId) return false;
  if (query?.kind && item.kind !== query.kind && item.category !== query.kind && item.itemType !== query.kind) {
    return false;
  }
  if (query?.dateFrom && typeof item.date === "string" && item.date < query.dateFrom) return false;
  if (query?.dateTo && typeof item.date === "string" && item.date > query.dateTo) return false;
  if (query?.search) {
    const q = query.search.trim().toLowerCase();
    const haystack = [
      item.title,
      item.rawText,
      item.description,
      item.content,
      item.organization,
      item.roleTitle,
      item.personOrOrg,
      Array.isArray(item.tags) ? item.tags.join(" ") : "",
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}

function createCrudStore<T extends { id: string; ownerId: string; archivedAt?: string }>(
  backing: Map<string, T>
): ICrudStore<T> {
  return {
    async list(ownerId, query) {
      const results: T[] = [];
      for (const item of backing.values()) {
        if (item.ownerId !== ownerId) continue;
        if (matchesQuery(item as unknown as Record<string, unknown>, query)) {
          results.push(item);
        }
      }
      return results;
    },
    async getById(ownerId, id) {
      const found = backing.get(id);
      if (!found || found.ownerId !== ownerId) return null;
      return found;
    },
    async create(ownerId, item) {
      const record = { ...item, ownerId } as T;
      backing.set(record.id, record);
      return record;
    },
    async update(ownerId, id, patch) {
      const existing = backing.get(id);
      if (!existing || existing.ownerId !== ownerId) return null;
      const updated = { ...existing, ...patch, ownerId, id };
      backing.set(id, updated);
      return updated;
    },
    async archive(ownerId, id) {
      const existing = backing.get(id);
      if (!existing || existing.ownerId !== ownerId) return null;
      const now = new Date().toISOString();
      const updated = {
        ...existing,
        archivedAt: now,
        ...("status" in existing ? { status: "archived" } : {}),
        ...("triageStatus" in existing ? { triageStatus: "archived" } : {}),
      } as T;
      backing.set(id, updated);
      return updated;
    },
    async restore(ownerId, id) {
      const existing = backing.get(id);
      if (!existing || existing.ownerId !== ownerId) return null;
      const updated = { ...existing, archivedAt: undefined } as T & { status?: string; triageStatus?: string };
      if (updated.status === "archived") updated.status = "planned";
      if (updated.triageStatus === "archived") updated.triageStatus = "unprocessed";
      backing.set(id, updated);
      return updated;
    },
    async remove(ownerId, id) {
      const existing = backing.get(id);
      if (!existing || existing.ownerId !== ownerId) return false;
      return backing.delete(id);
    },
  };
}

export class InMemoryBackendRepository implements IBackendRepository {
  readonly mode = "in_memory" as const;

  private authUsers = new Map<string, LocalAuthUser>();
  private profiles = new Map<string, UserProfile & { ownerId: string }>();
  private tagsByOwner = new Map<string, string[]>();

  private lifeAreasMap = new Map<string, OwnedLifeArea>();
  private inboxMap = new Map<string, OwnedInboxCapture>();
  private tasksMap = new Map<string, OwnedTask>();
  private projectsMap = new Map<string, OwnedProject>();
  private calendarMap = new Map<string, OwnedCalendarBlock>();
  private memoryMap = new Map<string, OwnedMemoryRecord>();
  private openLoopsMap = new Map<string, OwnedOpenLoop>();
  private opportunitiesMap = new Map<string, OwnedOpportunity>();
  private lifeAdminMap = new Map<string, OwnedLifeAdminItem>();
  private goalsMap = new Map<string, OwnedGoal>();
  private routinesMap = new Map<string, OwnedRoutine>();
  private skillsMap = new Map<string, OwnedSkill>();
  private focusMap = new Map<string, OwnedFocusSession>();
  private reviewsMap = new Map<string, OwnedReview>();
  private rulesMap = new Map<string, OwnedPersonalRule>();
  private remindersMap = new Map<string, OwnedCustomReminder>();

  private channelsByOwner = new Map<string, NotificationChannelConfig[]>();
  private consents: ConsentRecordEntity[] = [];
  private pushSubs: PushSubscriptionEntity[] = [];
  private notificationsMap = new Map<string, NotificationItem & { ownerId: string }>();
  private jobsMap = new Map<string, NotificationJobEntity>();
  private attempts: NotificationAttemptEntity[] = [];
  private attemptKeys = new Set<string>();
  private workflowRunsMap = new Map<string, WorkflowRunEntity>();
  private outboxMap = new Map<string, OutboxEventEntity>();
  private googleConnectionsMap = new Map<string, GoogleConnectionEntity>();
  private syncCursorsMap = new Map<string, GoogleSyncCursorEntity>();
  private oauthPendingMap = new Map<string, OAuthPendingStateEntity>();
  private aiConversationsMap = new Map<string, AiConversationEntity>();
  private aiUsageEvents: AiUsageEventEntity[] = [];
  private auditEvents: AuditEventEntity[] = [];

  readonly lifeAreas = createCrudStore(this.lifeAreasMap);
  readonly inbox = createCrudStore(this.inboxMap);
  readonly tasks = createCrudStore(this.tasksMap);
  readonly projects = createCrudStore(this.projectsMap);
  readonly calendar = createCrudStore(this.calendarMap);
  readonly memory = createCrudStore(this.memoryMap);
  readonly openLoops = createCrudStore(this.openLoopsMap);
  readonly opportunities = createCrudStore(this.opportunitiesMap);
  readonly lifeAdmin = createCrudStore(this.lifeAdminMap);
  readonly goals = createCrudStore(this.goalsMap);
  readonly routines = createCrudStore(this.routinesMap);
  readonly skills = createCrudStore(this.skillsMap);
  readonly focusSessions = createCrudStore(this.focusMap);
  readonly reviews = createCrudStore(this.reviewsMap);
  readonly rules = createCrudStore(this.rulesMap);
  readonly customReminders = createCrudStore(this.remindersMap);

  async findAuthUserByEmail(email: string): Promise<LocalAuthUser | null> {
    const clean = email.trim().toLowerCase();
    for (const u of this.authUsers.values()) {
      if (u.email.toLowerCase() === clean) return u;
    }
    return null;
  }

  async createAuthUser(user: LocalAuthUser): Promise<LocalAuthUser> {
    this.authUsers.set(user.id, user);
    return user;
  }

  async getProfile(ownerId: string): Promise<(UserProfile & { ownerId: string }) | null> {
    return this.profiles.get(ownerId) ?? null;
  }

  async upsertProfile(ownerId: string, profile: UserProfile): Promise<UserProfile & { ownerId: string }> {
    const record = { ...profile, ownerId };
    this.profiles.set(ownerId, record);
    return record;
  }

  async deleteUserAccount(ownerId: string): Promise<void> {
    this.profiles.delete(ownerId);
    this.tagsByOwner.delete(ownerId);
    this.channelsByOwner.delete(ownerId);
    this.authUsers.delete(ownerId);

    const maps = [
      this.lifeAreasMap,
      this.inboxMap,
      this.tasksMap,
      this.projectsMap,
      this.calendarMap,
      this.memoryMap,
      this.openLoopsMap,
      this.opportunitiesMap,
      this.lifeAdminMap,
      this.goalsMap,
      this.routinesMap,
      this.skillsMap,
      this.focusMap,
      this.reviewsMap,
      this.rulesMap,
      this.remindersMap,
      this.notificationsMap,
      this.jobsMap,
      this.workflowRunsMap,
    ];
    for (const m of maps) {
      for (const [id, rec] of m.entries()) {
        if ((rec as { ownerId: string }).ownerId === ownerId) {
          m.delete(id);
        }
      }
    }
    this.consents = this.consents.filter((c) => c.ownerId !== ownerId);
    this.pushSubs = this.pushSubs.filter((s) => s.ownerId !== ownerId);
    this.attempts = this.attempts.filter((a) => a.ownerId !== ownerId);
    this.auditEvents = this.auditEvents.filter((e) => e.ownerId !== ownerId);
    this.aiUsageEvents = this.aiUsageEvents.filter((e) => e.ownerId !== ownerId);
    this.googleConnectionsMap.delete(ownerId);
    for (const [k, v] of this.outboxMap.entries()) {
      if (v.ownerId === ownerId) this.outboxMap.delete(k);
    }
    for (const [k, v] of this.syncCursorsMap.entries()) {
      if (v.ownerId === ownerId) this.syncCursorsMap.delete(k);
    }
    for (const [k, v] of this.oauthPendingMap.entries()) {
      if (v.ownerId === ownerId) this.oauthPendingMap.delete(k);
    }
    for (const [k, v] of this.aiConversationsMap.entries()) {
      if (v.ownerId === ownerId) this.aiConversationsMap.delete(k);
    }
  }

  async listTags(ownerId: string): Promise<string[]> {
    return this.tagsByOwner.get(ownerId) ?? [];
  }

  async addTag(ownerId: string, tag: string): Promise<string[]> {
    const clean = tag.trim().toLowerCase().replace(/^#/, "");
    const existing = this.tagsByOwner.get(ownerId) ?? [];
    if (clean && !existing.includes(clean)) {
      const next = [...existing, clean];
      this.tagsByOwner.set(ownerId, next);
      return next;
    }
    return existing;
  }

  async removeTag(ownerId: string, tag: string): Promise<string[]> {
    const existing = this.tagsByOwner.get(ownerId) ?? [];
    const next = existing.filter((t) => t !== tag);
    this.tagsByOwner.set(ownerId, next);
    return next;
  }

  async listChannels(ownerId: string): Promise<NotificationChannelConfig[]> {
    const existing = this.channelsByOwner.get(ownerId);
    if (existing) return existing;
    const defaults: NotificationChannelConfig[] = INITIAL_ANCHOR_SEED.channels.map((ch) => ({
      ...ch,
      optedIn: ch.id === "in_app",
      enabled: ch.id === "in_app",
      setupStatus: ch.id === "in_app" ? "mock_ready" : ch.setupStatus,
      consentTimestamp: ch.id === "in_app" ? new Date().toISOString() : undefined,
      consentScope: ch.id === "in_app" ? "Default in-app notification center" : undefined,
    }));
    this.channelsByOwner.set(ownerId, defaults);
    return defaults;
  }

  async upsertChannel(ownerId: string, config: NotificationChannelConfig): Promise<NotificationChannelConfig> {
    const current = await this.listChannels(ownerId);
    const next = current.map((ch) => (ch.id === config.id ? config : ch));
    this.channelsByOwner.set(ownerId, next);
    return config;
  }

  async recordConsent(entry: Omit<ConsentRecordEntity, "id">): Promise<ConsentRecordEntity> {
    const rec: ConsentRecordEntity = { ...entry, id: crypto.randomUUID() };
    this.consents.unshift(rec);
    return rec;
  }

  async listConsents(ownerId: string): Promise<ConsentRecordEntity[]> {
    return this.consents.filter((c) => c.ownerId === ownerId);
  }

  async savePushSubscription(sub: Omit<PushSubscriptionEntity, "id" | "createdAt">): Promise<PushSubscriptionEntity> {
    const existing = this.pushSubs.find((s) => s.ownerId === sub.ownerId && s.endpoint === sub.endpoint);
    if (existing) return existing;
    const created: PushSubscriptionEntity = {
      ...sub,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.pushSubs.push(created);
    return created;
  }

  async listPushSubscriptions(ownerId: string): Promise<PushSubscriptionEntity[]> {
    return this.pushSubs.filter((s) => s.ownerId === ownerId);
  }

  async listNotifications(ownerId: string): Promise<(NotificationItem & { ownerId: string })[]> {
    return Array.from(this.notificationsMap.values())
      .filter((n) => n.ownerId === ownerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createNotification(
    item: Omit<NotificationItem, "id"> & { ownerId: string }
  ): Promise<NotificationItem & { ownerId: string }> {
    const rec = { ...item, id: crypto.randomUUID() };
    this.notificationsMap.set(rec.id, rec);
    return rec;
  }

  async updateNotification(
    ownerId: string,
    id: string,
    patch: Partial<NotificationItem>
  ): Promise<(NotificationItem & { ownerId: string }) | null> {
    const existing = this.notificationsMap.get(id);
    if (!existing || existing.ownerId !== ownerId) return null;
    const updated = { ...existing, ...patch, ownerId, id };
    this.notificationsMap.set(id, updated);
    return updated;
  }

  async createNotificationJob(
    job: Omit<NotificationJobEntity, "id" | "createdAt" | "updatedAt">
  ): Promise<NotificationJobEntity> {
    // Enforce UNIQUE(idempotencyKey)
    for (const existing of this.jobsMap.values()) {
      if (existing.idempotencyKey === job.idempotencyKey) {
        return existing;
      }
    }
    const now = new Date().toISOString();
    const created: NotificationJobEntity = {
      ...job,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    this.jobsMap.set(created.id, created);
    return created;
  }

  async listNotificationJobs(ownerId: string): Promise<NotificationJobEntity[]> {
    return Array.from(this.jobsMap.values())
      .filter((j) => j.ownerId === ownerId)
      .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor));
  }

  async listDueNotificationJobs(nowIso: string): Promise<NotificationJobEntity[]> {
    return Array.from(this.jobsMap.values()).filter((j) => {
      if (j.status === "scheduled") return j.scheduledFor <= nowIso;
      if (j.status === "deferred_quiet_hours") return j.scheduledFor <= nowIso;
      if (j.status === "failed_retrying") {
        return (j.nextRetryAt ?? j.scheduledFor) <= nowIso;
      }
      return false;
    });
  }

  async updateNotificationJob(
    jobId: string,
    patch: Partial<NotificationJobEntity>
  ): Promise<NotificationJobEntity | null> {
    const existing = this.jobsMap.get(jobId);
    if (!existing) return null;
    const updated: NotificationJobEntity = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.jobsMap.set(jobId, updated);
    return updated;
  }

  async cancelJobsForSource(
    ownerId: string,
    sourceKind: NotificationJobEntity["sourceKind"],
    sourceId: string
  ): Promise<number> {
    let count = 0;
    const now = new Date().toISOString();
    for (const [id, job] of this.jobsMap.entries()) {
      if (
        job.ownerId === ownerId &&
        job.sourceKind === sourceKind &&
        job.sourceId === sourceId &&
        (job.status === "scheduled" || job.status === "failed_retrying" || job.status === "deferred_quiet_hours")
      ) {
        this.jobsMap.set(id, { ...job, status: "cancelled", updatedAt: now });
        count += 1;
      }
    }
    return count;
  }

  async recordNotificationAttempt(
    attempt: Omit<NotificationAttemptEntity, "id" | "attemptedAt">
  ): Promise<NotificationAttemptEntity | null> {
    if (this.attemptKeys.has(attempt.idempotencyKey)) {
      return null;
    }
    this.attemptKeys.add(attempt.idempotencyKey);
    const created: NotificationAttemptEntity = {
      ...attempt,
      id: crypto.randomUUID(),
      attemptedAt: new Date().toISOString(),
    };
    this.attempts.unshift(created);
    return created;
  }

  async listNotificationAttempts(ownerId: string): Promise<NotificationAttemptEntity[]> {
    return this.attempts.filter((a) => a.ownerId === ownerId);
  }

  async updateAttemptByProviderMessageId(
    providerMessageId: string,
    status: NotificationAttemptEntity["status"]
  ): Promise<boolean> {
    const idx = this.attempts.findIndex((a) => a.providerMessageId === providerMessageId);
    if (idx === -1) return false;
    this.attempts[idx] = { ...this.attempts[idx], status };
    return true;
  }

  async createWorkflowRun(
    run: Omit<WorkflowRunEntity, "id" | "createdAt" | "updatedAt">
  ): Promise<WorkflowRunEntity> {
    for (const existing of this.workflowRunsMap.values()) {
      if (existing.idempotencyKey === run.idempotencyKey) return existing;
    }
    const now = new Date().toISOString();
    const created: WorkflowRunEntity = {
      ...run,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    this.workflowRunsMap.set(created.id, created);
    return created;
  }

  async listWorkflowRuns(ownerId: string): Promise<WorkflowRunEntity[]> {
    return Array.from(this.workflowRunsMap.values())
      .filter((r) => r.ownerId === ownerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateWorkflowRun(
    runId: string,
    patch: Partial<WorkflowRunEntity>
  ): Promise<WorkflowRunEntity | null> {
    const existing = this.workflowRunsMap.get(runId);
    if (!existing) return null;
    const updated = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    this.workflowRunsMap.set(runId, updated);
    return updated;
  }

  async recordAuditEvent(event: Omit<AuditEventEntity, "id" | "createdAt">): Promise<AuditEventEntity> {
    const rec: AuditEventEntity = {
      ...event,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.auditEvents.unshift(rec);
    return rec;
  }

  async listAuditEvents(ownerId: string): Promise<AuditEventEntity[]> {
    return this.auditEvents.filter((e) => e.ownerId === ownerId);
  }

  async acquireJobLease(jobId: string, workerId: string, leaseMs: number, nowIso: string): Promise<boolean> {
    const job = this.jobsMap.get(jobId);
    if (!job) return false;
    if (job.lockedUntil && job.lockedUntil > nowIso && job.workerId !== workerId) {
      return false;
    }
    const lockUntil = new Date(new Date(nowIso).getTime() + leaseMs).toISOString();
    this.jobsMap.set(jobId, { ...job, workerId, lockedUntil: lockUntil, updatedAt: nowIso });
    return true;
  }

  async enqueueOutboxEvent(
    event: Omit<OutboxEventEntity, "id" | "attemptCount" | "status" | "createdAt">
  ): Promise<OutboxEventEntity> {
    for (const existing of this.outboxMap.values()) {
      if (existing.idempotencyKey === event.idempotencyKey) return existing;
    }
    const created: OutboxEventEntity = {
      ...event,
      id: crypto.randomUUID(),
      status: "pending",
      attemptCount: 0,
      createdAt: new Date().toISOString(),
    };
    this.outboxMap.set(created.id, created);
    return created;
  }

  async listOutboxEvents(ownerId: string): Promise<OutboxEventEntity[]> {
    return Array.from(this.outboxMap.values())
      .filter((e) => e.ownerId === ownerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listPendingOutboxEvents(nowIso: string): Promise<OutboxEventEntity[]> {
    return Array.from(this.outboxMap.values()).filter(
      (e) =>
        (e.status === "pending" || (e.status === "failed" && e.attemptCount < 4)) &&
        (!e.lockedUntil || e.lockedUntil <= nowIso)
    );
  }

  async updateOutboxEvent(
    eventId: string,
    patch: Partial<OutboxEventEntity>
  ): Promise<OutboxEventEntity | null> {
    const existing = this.outboxMap.get(eventId);
    if (!existing) return null;
    const updated = { ...existing, ...patch };
    this.outboxMap.set(eventId, updated);
    return updated;
  }

  async getGoogleConnection(ownerId: string): Promise<GoogleConnectionEntity | null> {
    return this.googleConnectionsMap.get(ownerId) ?? null;
  }

  async upsertGoogleConnection(
    conn: Omit<GoogleConnectionEntity, "id" | "createdAt" | "updatedAt">
  ): Promise<GoogleConnectionEntity> {
    const existing = this.googleConnectionsMap.get(conn.ownerId);
    const now = new Date().toISOString();
    const saved: GoogleConnectionEntity = {
      ...conn,
      id: existing?.id ?? crypto.randomUUID(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    this.googleConnectionsMap.set(conn.ownerId, saved);
    return saved;
  }

  async deleteGoogleConnection(ownerId: string): Promise<boolean> {
    return this.googleConnectionsMap.delete(ownerId);
  }

  async saveOAuthPendingState(entry: OAuthPendingStateEntity): Promise<void> {
    this.oauthPendingMap.set(entry.state, entry);
  }

  async consumeOAuthPendingState(state: string, ownerId: string): Promise<OAuthPendingStateEntity | null> {
    const entry = this.oauthPendingMap.get(state);
    if (!entry) return null;
    this.oauthPendingMap.delete(state);
    if (entry.ownerId !== ownerId) return null;
    if (entry.expiresAt <= new Date().toISOString()) return null;
    return entry;
  }

  async getSyncCursor(
    ownerId: string,
    connector: GoogleSyncCursorEntity["connector"]
  ): Promise<GoogleSyncCursorEntity | null> {
    return this.syncCursorsMap.get(`${ownerId}:${connector}`) ?? null;
  }

  async upsertSyncCursor(
    ownerId: string,
    connector: GoogleSyncCursorEntity["connector"],
    cursorValue: string
  ): Promise<GoogleSyncCursorEntity> {
    const key = `${ownerId}:${connector}`;
    const existing = this.syncCursorsMap.get(key);
    const saved: GoogleSyncCursorEntity = {
      id: existing?.id ?? crypto.randomUUID(),
      ownerId,
      connector,
      cursorValue,
      updatedAt: new Date().toISOString(),
    };
    this.syncCursorsMap.set(key, saved);
    return saved;
  }

  async createAiConversation(
    ownerId: string,
    title: string,
    initialMessages: AiConversationMessage[] = []
  ): Promise<AiConversationEntity> {
    const now = new Date().toISOString();
    const conv: AiConversationEntity = {
      id: crypto.randomUUID(),
      ownerId,
      title,
      messages: initialMessages,
      createdAt: now,
      updatedAt: now,
    };
    this.aiConversationsMap.set(conv.id, conv);
    return conv;
  }

  async listAiConversations(ownerId: string): Promise<AiConversationEntity[]> {
    return Array.from(this.aiConversationsMap.values())
      .filter((c) => c.ownerId === ownerId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async appendAiConversationMessage(
    ownerId: string,
    conversationId: string,
    message: AiConversationMessage
  ): Promise<AiConversationEntity | null> {
    const conv = this.aiConversationsMap.get(conversationId);
    if (!conv || conv.ownerId !== ownerId) return null;
    const updated: AiConversationEntity = {
      ...conv,
      messages: [...conv.messages, message],
      updatedAt: new Date().toISOString(),
    };
    this.aiConversationsMap.set(conversationId, updated);
    return updated;
  }

  async recordAiUsageEvent(event: Omit<AiUsageEventEntity, "id" | "createdAt">): Promise<AiUsageEventEntity> {
    const rec: AiUsageEventEntity = {
      ...event,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.aiUsageEvents.unshift(rec);
    return rec;
  }

  async listAiUsageEvents(ownerId: string): Promise<AiUsageEventEntity[]> {
    return this.aiUsageEvents.filter((e) => e.ownerId === ownerId);
  }
}
