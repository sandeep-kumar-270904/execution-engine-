import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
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

function toSnakeCaseKey(key: string): string {
  return key.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
}

function toCamelCaseKey(key: string): string {
  return key.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

function mapObjectKeys<T>(obj: Record<string, unknown>, mapper: (k: string) => string): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[mapper(k)] = v;
  }
  return out as T;
}

function createSupabaseCrudStore<T extends { id: string; ownerId: string; archivedAt?: string }>(
  getClient: () => SupabaseClient,
  table: string,
  extraFieldMap?: { fromRow?: (r: Record<string, unknown>) => Record<string, unknown>; toRow?: (o: Record<string, unknown>) => Record<string, unknown> }
): ICrudStore<T> {
  const toDomain = (row: Record<string, unknown>): T => {
    const base = mapObjectKeys<Record<string, unknown>>(row, toCamelCaseKey);
    return (extraFieldMap?.fromRow ? extraFieldMap.fromRow(base) : base) as T;
  };
  const toDb = (obj: Record<string, unknown>): Record<string, unknown> => {
    const mapped = extraFieldMap?.toRow ? extraFieldMap.toRow(obj) : obj;
    return mapObjectKeys<Record<string, unknown>>(mapped, toSnakeCaseKey);
  };

  return {
    async list(ownerId, query?: ListQuery) {
      let q = getClient().from(table).select("*").eq("owner_id", ownerId);
      if (!query?.includeArchived) {
        q = q.is("archived_at", null);
      }
      if (query?.status) q = q.eq("status", query.status);
      if (query?.lifeAreaId) q = q.eq("life_area_id", query.lifeAreaId);
      const { data, error } = await q.order("created_at", { ascending: false });
      if (error || !data) return [];
      const items = data.map((row) => toDomain(row as Record<string, unknown>));
      if (!query?.search) return items;
      const needle = query.search.toLowerCase();
      return items.filter((item) => JSON.stringify(item).toLowerCase().includes(needle));
    },
    async getById(ownerId, id) {
      const { data, error } = await getClient()
        .from(table)
        .select("*")
        .eq("owner_id", ownerId)
        .eq("id", id)
        .maybeSingle();
      if (error || !data) return null;
      return toDomain(data as Record<string, unknown>);
    },
    async create(ownerId, item) {
      const payload = toDb({ ...item, ownerId } as Record<string, unknown>);
      const { data, error } = await getClient().from(table).insert(payload).select("*").single();
      if (error || !data) throw new Error(error?.message ?? `Failed creating row in ${table}`);
      return toDomain(data as Record<string, unknown>);
    },
    async update(ownerId, id, patch) {
      const payload = toDb(patch as Record<string, unknown>);
      delete payload.id;
      delete payload.owner_id;
      const { data, error } = await getClient()
        .from(table)
        .update(payload)
        .eq("owner_id", ownerId)
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (error || !data) return null;
      return toDomain(data as Record<string, unknown>);
    },
    async archive(ownerId, id) {
      const { data, error } = await getClient()
        .from(table)
        .update({ archived_at: new Date().toISOString() })
        .eq("owner_id", ownerId)
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (error || !data) return null;
      return toDomain(data as Record<string, unknown>);
    },
    async restore(ownerId, id) {
      const { data, error } = await getClient()
        .from(table)
        .update({ archived_at: null })
        .eq("owner_id", ownerId)
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (error || !data) return null;
      return toDomain(data as Record<string, unknown>);
    },
    async remove(ownerId, id) {
      const { error } = await getClient().from(table).delete().eq("owner_id", ownerId).eq("id", id);
      return !error;
    },
  };
}

export class SupabaseBackendRepository implements IBackendRepository {
  readonly mode = "supabase" as const;
  private adminClient: SupabaseClient;

  constructor(url: string, serviceOrAnonKey: string) {
    this.adminClient = createClient(url, serviceOrAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  private getClient = () => this.adminClient;

  readonly lifeAreas = createSupabaseCrudStore<OwnedLifeArea>(this.getClient, "life_areas");
  readonly inbox = createSupabaseCrudStore<OwnedInboxCapture>(this.getClient, "inbox_captures", {
    fromRow: (r: Record<string, unknown>) => ({ ...r, candidates: r.candidatesJson ?? [] }),
    toRow: ({ candidates, ...rest }: Record<string, unknown>) => ({ ...rest, candidatesJson: candidates }),
  });
  readonly tasks = createSupabaseCrudStore<OwnedTask>(this.getClient, "tasks");
  readonly projects = createSupabaseCrudStore<OwnedProject>(this.getClient, "projects");
  readonly calendar = createSupabaseCrudStore<OwnedCalendarBlock>(this.getClient, "calendar_blocks", {
    fromRow: (r: Record<string, unknown>) => ({ ...r, date: r.blockDate }),
    toRow: ({ date, ...rest }: Record<string, unknown>) => ({ ...rest, blockDate: date }),
  });
  readonly memory = createSupabaseCrudStore<OwnedMemoryRecord>(this.getClient, "memory_records");
  readonly openLoops = createSupabaseCrudStore<OwnedOpenLoop>(this.getClient, "open_loops");
  readonly opportunities = createSupabaseCrudStore<OwnedOpportunity>(this.getClient, "opportunities");
  readonly lifeAdmin = createSupabaseCrudStore<OwnedLifeAdminItem>(this.getClient, "life_admin_items");
  readonly goals = createSupabaseCrudStore<OwnedGoal>(this.getClient, "goals");
  readonly routines = createSupabaseCrudStore<OwnedRoutine>(this.getClient, "routines");
  readonly skills = createSupabaseCrudStore<OwnedSkill>(this.getClient, "skills");
  readonly focusSessions = createSupabaseCrudStore<OwnedFocusSession>(this.getClient, "focus_sessions");
  readonly reviews = createSupabaseCrudStore<OwnedReview>(this.getClient, "reviews", {
    fromRow: (r: Record<string, unknown>) => ({ ...r, date: r.reviewDate }),
    toRow: ({ date, ...rest }: Record<string, unknown>) => ({ ...rest, reviewDate: date }),
  });
  readonly rules = createSupabaseCrudStore<OwnedPersonalRule>(this.getClient, "personal_rules");
  readonly customReminders = createSupabaseCrudStore<OwnedCustomReminder>(this.getClient, "custom_reminders");

  async findAuthUserByEmail(_email: string): Promise<LocalAuthUser | null> {
    return null; // Handled by Supabase Auth directly
  }

  async createAuthUser(user: LocalAuthUser): Promise<LocalAuthUser> {
    return user;
  }

  async getProfile(ownerId: string): Promise<(UserProfile & { ownerId: string }) | null> {
    const { data, error } = await this.adminClient
      .from("user_profiles")
      .select("*")
      .eq("owner_id", ownerId)
      .maybeSingle();
    if (error || !data) return null;
    const mapped = mapObjectKeys<Record<string, unknown>>(data as Record<string, unknown>, toCamelCaseKey);
    return {
      ...(mapped as unknown as UserProfile & { ownerId: string }),
      name: (mapped.displayName as string) || "ANCHOR User",
      phone: (mapped.phoneE164 as string) || "",
    };
  }

  async upsertProfile(ownerId: string, profile: UserProfile): Promise<UserProfile & { ownerId: string }> {
    const payload = {
      id: ownerId,
      owner_id: ownerId,
      display_name: profile.name,
      email: profile.email,
      email_verified: profile.emailVerified,
      phone_e164: profile.phone,
      timezone: profile.timezone,
      work_start_hour: profile.workStartHour,
      work_end_hour: profile.workEndHour,
      buffer_minutes_per_day: profile.bufferMinutesPerDay,
      daily_priority_cap: profile.dailyPriorityCap,
      quiet_hours_start: profile.quietHoursStart,
      quiet_hours_end: profile.quietHoursEnd,
      max_daily_notifications: profile.maxDailyNotifications,
      notifications_paused: profile.notificationsPaused,
      adaptive_mode: profile.adaptiveMode,
      ai_assistance_enabled: profile.aiAssistanceEnabled,
      analytics_enabled: profile.analyticsEnabled,
      onboarding_completed: profile.onboardingCompleted,
    };
    const { error } = await this.adminClient.from("user_profiles").upsert(payload);
    if (error) throw new Error(error.message);
    return { ...profile, ownerId };
  }

  async deleteUserAccount(ownerId: string): Promise<void> {
    await this.adminClient.from("user_profiles").delete().eq("owner_id", ownerId);
    await this.adminClient.auth.admin.deleteUser(ownerId).catch(() => undefined);
  }

  async listTags(ownerId: string): Promise<string[]> {
    const { data } = await this.adminClient.from("custom_tags").select("name").eq("owner_id", ownerId);
    return (data ?? []).map((r) => String(r.name));
  }

  async addTag(ownerId: string, tag: string): Promise<string[]> {
    const clean = tag.trim().toLowerCase().replace(/^#/, "");
    if (clean) {
      await this.adminClient.from("custom_tags").upsert({ owner_id: ownerId, name: clean });
    }
    return this.listTags(ownerId);
  }

  async removeTag(ownerId: string, tag: string): Promise<string[]> {
    await this.adminClient.from("custom_tags").delete().eq("owner_id", ownerId).eq("name", tag);
    return this.listTags(ownerId);
  }

  async listChannels(ownerId: string): Promise<NotificationChannelConfig[]> {
    const { data } = await this.adminClient.from("notification_channels").select("*").eq("owner_id", ownerId);
    const byId = new Map<string, Record<string, unknown>>((data ?? []).map((d) => [String(d.channel), d as Record<string, unknown>]));
    return INITIAL_ANCHOR_SEED.channels.map((base) => {
      const row = byId.get(base.id);
      if (!row) return base;
      return {
        ...base,
        enabled: Boolean(row.enabled),
        optedIn: Boolean(row.opted_in),
        isPrimary: Boolean(row.is_primary),
        isFallback: Boolean(row.is_fallback),
        destinationHint: row.destination_hint ? String(row.destination_hint) : base.destinationHint,
        allowedTypes: Array.isArray(row.allowed_types) ? (row.allowed_types as string[]) : base.allowedTypes,
      };
    });
  }

  async upsertChannel(ownerId: string, config: NotificationChannelConfig): Promise<NotificationChannelConfig> {
    await this.adminClient.from("notification_channels").upsert({
      owner_id: ownerId,
      channel: config.id,
      enabled: config.enabled,
      opted_in: config.optedIn,
      is_primary: Boolean(config.isPrimary),
      is_fallback: Boolean(config.isFallback),
      destination_hint: config.destinationHint ?? null,
      allowed_types: config.allowedTypes,
    });
    return config;
  }

  async recordConsent(entry: Omit<ConsentRecordEntity, "id">): Promise<ConsentRecordEntity> {
    const { data, error } = await this.adminClient
      .from("consent_records")
      .insert({
        owner_id: entry.ownerId,
        channel: entry.channel,
        action: entry.action,
        scope: entry.scope,
        source: entry.source,
        recorded_at: entry.recordedAt,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed recording consent");
    return mapObjectKeys<ConsentRecordEntity>(data as Record<string, unknown>, toCamelCaseKey);
  }

  async listConsents(ownerId: string): Promise<ConsentRecordEntity[]> {
    const { data } = await this.adminClient
      .from("consent_records")
      .select("*")
      .eq("owner_id", ownerId)
      .order("recorded_at", { ascending: false });
    return (data ?? []).map((r) => mapObjectKeys<ConsentRecordEntity>(r as Record<string, unknown>, toCamelCaseKey));
  }

  async savePushSubscription(sub: Omit<PushSubscriptionEntity, "id" | "createdAt">): Promise<PushSubscriptionEntity> {
    const { data, error } = await this.adminClient
      .from("push_subscriptions")
      .upsert({
        owner_id: sub.ownerId,
        endpoint: sub.endpoint,
        p256dh: sub.p256dh,
        auth_secret: sub.authSecret,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed saving push subscription");
    return mapObjectKeys<PushSubscriptionEntity>(data as Record<string, unknown>, toCamelCaseKey);
  }

  async listPushSubscriptions(ownerId: string): Promise<PushSubscriptionEntity[]> {
    const { data } = await this.adminClient.from("push_subscriptions").select("*").eq("owner_id", ownerId);
    return (data ?? []).map((r) => mapObjectKeys<PushSubscriptionEntity>(r as Record<string, unknown>, toCamelCaseKey));
  }

  async listNotifications(ownerId: string): Promise<(NotificationItem & { ownerId: string })[]> {
    const { data } = await this.adminClient
      .from("notifications")
      .select("*")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((r) => {
      const m = mapObjectKeys<Record<string, unknown>>(r as Record<string, unknown>, toCamelCaseKey);
      return { ...(m as unknown as NotificationItem & { ownerId: string }), type: m.notifType as NotificationItem["type"] };
    });
  }

  async createNotification(item: Omit<NotificationItem, "id"> & { ownerId: string }): Promise<NotificationItem & { ownerId: string }> {
    const { data, error } = await this.adminClient
      .from("notifications")
      .insert({
        owner_id: item.ownerId,
        title: item.title,
        body: item.body,
        reason: item.reason,
        notif_type: item.type,
        channel: item.channel,
        linked_route: item.linkedRoute,
        linked_task_id: item.linkedTaskId ?? null,
        read: item.read,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed creating notification");
    const m = mapObjectKeys<Record<string, unknown>>(data as Record<string, unknown>, toCamelCaseKey);
    return { ...(m as unknown as NotificationItem & { ownerId: string }), type: m.notifType as NotificationItem["type"] };
  }

  async updateNotification(ownerId: string, id: string, patch: Partial<NotificationItem>): Promise<(NotificationItem & { ownerId: string }) | null> {
    const payload = mapObjectKeys<Record<string, unknown>>(patch as Record<string, unknown>, toSnakeCaseKey);
    const { data } = await this.adminClient
      .from("notifications")
      .update(payload)
      .eq("owner_id", ownerId)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (!data) return null;
    const m = mapObjectKeys<Record<string, unknown>>(data as Record<string, unknown>, toCamelCaseKey);
    return { ...(m as unknown as NotificationItem & { ownerId: string }), type: m.notifType as NotificationItem["type"] };
  }

  async createNotificationJob(job: Omit<NotificationJobEntity, "id" | "createdAt" | "updatedAt">): Promise<NotificationJobEntity> {
    const payload = mapObjectKeys<Record<string, unknown>>(job as Record<string, unknown>, toSnakeCaseKey);
    const { data, error } = await this.adminClient
      .from("notification_jobs")
      .upsert(payload, { onConflict: "idempotency_key" })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed creating notification job");
    return mapObjectKeys<NotificationJobEntity>(data as Record<string, unknown>, toCamelCaseKey);
  }

  async listNotificationJobs(ownerId: string): Promise<NotificationJobEntity[]> {
    const { data } = await this.adminClient
      .from("notification_jobs")
      .select("*")
      .eq("owner_id", ownerId)
      .order("scheduled_for", { ascending: true });
    return (data ?? []).map((r) => mapObjectKeys<NotificationJobEntity>(r as Record<string, unknown>, toCamelCaseKey));
  }

  async listDueNotificationJobs(nowIso: string): Promise<NotificationJobEntity[]> {
    const { data } = await this.adminClient
      .from("notification_jobs")
      .select("*")
      .in("status", ["scheduled", "deferred_quiet_hours", "failed_retrying"])
      .lte("scheduled_for", nowIso);
    return (data ?? []).map((r) => mapObjectKeys<NotificationJobEntity>(r as Record<string, unknown>, toCamelCaseKey));
  }

  async updateNotificationJob(jobId: string, patch: Partial<NotificationJobEntity>): Promise<NotificationJobEntity | null> {
    const payload = mapObjectKeys<Record<string, unknown>>(patch as Record<string, unknown>, toSnakeCaseKey);
    const { data } = await this.adminClient
      .from("notification_jobs")
      .update(payload)
      .eq("id", jobId)
      .select("*")
      .maybeSingle();
    return data ? mapObjectKeys<NotificationJobEntity>(data as Record<string, unknown>, toCamelCaseKey) : null;
  }

  async cancelJobsForSource(ownerId: string, sourceKind: NotificationJobEntity["sourceKind"], sourceId: string): Promise<number> {
    const { data } = await this.adminClient
      .from("notification_jobs")
      .update({ status: "cancelled" })
      .eq("owner_id", ownerId)
      .eq("source_kind", sourceKind)
      .eq("source_id", sourceId)
      .in("status", ["scheduled", "deferred_quiet_hours", "failed_retrying"])
      .select("id");
    return data?.length ?? 0;
  }

  async recordNotificationAttempt(attempt: Omit<NotificationAttemptEntity, "id" | "attemptedAt">): Promise<NotificationAttemptEntity | null> {
    const payload = mapObjectKeys<Record<string, unknown>>(attempt as Record<string, unknown>, toSnakeCaseKey);
    const { data, error } = await this.adminClient.from("notification_attempts").insert(payload).select("*").single();
    if (error || !data) return null;
    return mapObjectKeys<NotificationAttemptEntity>(data as Record<string, unknown>, toCamelCaseKey);
  }

  async listNotificationAttempts(ownerId: string): Promise<NotificationAttemptEntity[]> {
    const { data } = await this.adminClient
      .from("notification_attempts")
      .select("*")
      .eq("owner_id", ownerId)
      .order("attempted_at", { ascending: false });
    return (data ?? []).map((r) => mapObjectKeys<NotificationAttemptEntity>(r as Record<string, unknown>, toCamelCaseKey));
  }

  async updateAttemptByProviderMessageId(providerMessageId: string, status: NotificationAttemptEntity["status"]): Promise<boolean> {
    const { data } = await this.adminClient
      .from("notification_attempts")
      .update({ status })
      .eq("provider_message_id", providerMessageId)
      .select("id");
    return Boolean(data && data.length > 0);
  }

  async createWorkflowRun(run: Omit<WorkflowRunEntity, "id" | "createdAt" | "updatedAt">): Promise<WorkflowRunEntity> {
    const payload = mapObjectKeys<Record<string, unknown>>(run as Record<string, unknown>, toSnakeCaseKey);
    const { data, error } = await this.adminClient
      .from("workflow_runs")
      .upsert(payload, { onConflict: "idempotency_key" })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed creating workflow run");
    return mapObjectKeys<WorkflowRunEntity>(data as Record<string, unknown>, toCamelCaseKey);
  }

  async listWorkflowRuns(ownerId: string): Promise<WorkflowRunEntity[]> {
    const { data } = await this.adminClient
      .from("workflow_runs")
      .select("*")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((r) => mapObjectKeys<WorkflowRunEntity>(r as Record<string, unknown>, toCamelCaseKey));
  }

  async updateWorkflowRun(runId: string, patch: Partial<WorkflowRunEntity>): Promise<WorkflowRunEntity | null> {
    const payload = mapObjectKeys<Record<string, unknown>>(patch as Record<string, unknown>, toSnakeCaseKey);
    const { data } = await this.adminClient
      .from("workflow_runs")
      .update(payload)
      .eq("id", runId)
      .select("*")
      .maybeSingle();
    return data ? mapObjectKeys<WorkflowRunEntity>(data as Record<string, unknown>, toCamelCaseKey) : null;
  }

  async recordAuditEvent(event: Omit<AuditEventEntity, "id" | "createdAt">): Promise<AuditEventEntity> {
    const payload = mapObjectKeys<Record<string, unknown>>(event as Record<string, unknown>, toSnakeCaseKey);
    const { data, error } = await this.adminClient.from("audit_events").insert(payload).select("*").single();
    if (error || !data) throw new Error(error?.message ?? "Failed recording audit event");
    return mapObjectKeys<AuditEventEntity>(data as Record<string, unknown>, toCamelCaseKey);
  }

  async listAuditEvents(ownerId: string): Promise<AuditEventEntity[]> {
    const { data } = await this.adminClient
      .from("audit_events")
      .select("*")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((r) => mapObjectKeys<AuditEventEntity>(r as Record<string, unknown>, toCamelCaseKey));
  }

  private oauthPendingMap = new Map<string, OAuthPendingStateEntity>();

  async acquireJobLease(jobId: string, workerId: string, leaseMs: number, nowIso: string): Promise<boolean> {
    const lockUntil = new Date(new Date(nowIso).getTime() + leaseMs).toISOString();
    const { data } = await this.adminClient
      .from("notification_jobs")
      .update({ worker_id: workerId, locked_until: lockUntil })
      .eq("id", jobId)
      .or(`locked_until.is.null,locked_until.lte.${nowIso}`)
      .select("id");
    return Boolean(data && data.length > 0);
  }

  async enqueueOutboxEvent(
    event: Omit<OutboxEventEntity, "id" | "attemptCount" | "status" | "createdAt">
  ): Promise<OutboxEventEntity> {
    const { data, error } = await this.adminClient
      .from("outbox_events")
      .upsert(
        {
          owner_id: event.ownerId,
          event_type: event.eventType,
          aggregate_type: event.aggregateType,
          aggregate_id: event.aggregateId,
          idempotency_key: event.idempotencyKey,
          payload: event.payload,
          status: "pending",
        },
        { onConflict: "idempotency_key" }
      )
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed enqueuing outbox event");
    return mapObjectKeys<OutboxEventEntity>(data as Record<string, unknown>, toCamelCaseKey);
  }

  async listOutboxEvents(ownerId: string): Promise<OutboxEventEntity[]> {
    const { data } = await this.adminClient
      .from("outbox_events")
      .select("*")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((r) => mapObjectKeys<OutboxEventEntity>(r as Record<string, unknown>, toCamelCaseKey));
  }

  async listPendingOutboxEvents(nowIso: string): Promise<OutboxEventEntity[]> {
    const { data } = await this.adminClient
      .from("outbox_events")
      .select("*")
      .in("status", ["pending", "failed"])
      .lt("attempt_count", 4)
      .or(`locked_until.is.null,locked_until.lte.${nowIso}`);
    return (data ?? []).map((r) => mapObjectKeys<OutboxEventEntity>(r as Record<string, unknown>, toCamelCaseKey));
  }

  async updateOutboxEvent(eventId: string, patch: Partial<OutboxEventEntity>): Promise<OutboxEventEntity | null> {
    const payload = mapObjectKeys<Record<string, unknown>>(patch as Record<string, unknown>, toSnakeCaseKey);
    const { data } = await this.adminClient
      .from("outbox_events")
      .update(payload)
      .eq("id", eventId)
      .select("*")
      .maybeSingle();
    return data ? mapObjectKeys<OutboxEventEntity>(data as Record<string, unknown>, toCamelCaseKey) : null;
  }

  async getGoogleConnection(ownerId: string): Promise<GoogleConnectionEntity | null> {
    const { data } = await this.adminClient
      .from("google_connections")
      .select("*")
      .eq("owner_id", ownerId)
      .eq("provider", "google")
      .maybeSingle();
    return data ? mapObjectKeys<GoogleConnectionEntity>(data as Record<string, unknown>, toCamelCaseKey) : null;
  }

  async upsertGoogleConnection(
    conn: Omit<GoogleConnectionEntity, "id" | "createdAt" | "updatedAt">
  ): Promise<GoogleConnectionEntity> {
    const payload = mapObjectKeys<Record<string, unknown>>(conn as Record<string, unknown>, toSnakeCaseKey);
    const { data, error } = await this.adminClient
      .from("google_connections")
      .upsert(payload, { onConflict: "owner_id,provider" })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed saving Google connection");
    return mapObjectKeys<GoogleConnectionEntity>(data as Record<string, unknown>, toCamelCaseKey);
  }

  async deleteGoogleConnection(ownerId: string): Promise<boolean> {
    const { data } = await this.adminClient
      .from("google_connections")
      .delete()
      .eq("owner_id", ownerId)
      .eq("provider", "google")
      .select("id");
    return Boolean(data && data.length > 0);
  }

  async saveOAuthPendingState(entry: OAuthPendingStateEntity): Promise<void> {
    this.oauthPendingMap.set(entry.state, entry);
  }

  async consumeOAuthPendingState(state: string, ownerId: string): Promise<OAuthPendingStateEntity | null> {
    const entry = this.oauthPendingMap.get(state);
    if (!entry) return null;
    this.oauthPendingMap.delete(state);
    if (entry.ownerId !== ownerId || entry.expiresAt <= new Date().toISOString()) return null;
    return entry;
  }

  async getSyncCursor(
    ownerId: string,
    connector: GoogleSyncCursorEntity["connector"]
  ): Promise<GoogleSyncCursorEntity | null> {
    const { data } = await this.adminClient
      .from("google_sync_cursors")
      .select("*")
      .eq("owner_id", ownerId)
      .eq("connector", connector)
      .maybeSingle();
    return data ? mapObjectKeys<GoogleSyncCursorEntity>(data as Record<string, unknown>, toCamelCaseKey) : null;
  }

  async upsertSyncCursor(
    ownerId: string,
    connector: GoogleSyncCursorEntity["connector"],
    cursorValue: string
  ): Promise<GoogleSyncCursorEntity> {
    const { data, error } = await this.adminClient
      .from("google_sync_cursors")
      .upsert(
        {
          owner_id: ownerId,
          connector,
          cursor_value: cursorValue,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "owner_id,connector" }
      )
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed updating sync cursor");
    return mapObjectKeys<GoogleSyncCursorEntity>(data as Record<string, unknown>, toCamelCaseKey);
  }

  async createAiConversation(
    ownerId: string,
    title: string,
    initialMessages: AiConversationMessage[] = []
  ): Promise<AiConversationEntity> {
    const { data, error } = await this.adminClient
      .from("ai_conversations")
      .insert({
        id: crypto.randomUUID(),
        owner_id: ownerId,
        title,
        messages: initialMessages,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Failed creating AI conversation");
    return mapObjectKeys<AiConversationEntity>(data as Record<string, unknown>, toCamelCaseKey);
  }

  async listAiConversations(ownerId: string): Promise<AiConversationEntity[]> {
    const { data } = await this.adminClient
      .from("ai_conversations")
      .select("*")
      .eq("owner_id", ownerId)
      .order("updated_at", { ascending: false });
    return (data ?? []).map((r) => mapObjectKeys<AiConversationEntity>(r as Record<string, unknown>, toCamelCaseKey));
  }

  async appendAiConversationMessage(
    ownerId: string,
    conversationId: string,
    message: AiConversationMessage
  ): Promise<AiConversationEntity | null> {
    const { data: existing } = await this.adminClient
      .from("ai_conversations")
      .select("*")
      .eq("owner_id", ownerId)
      .eq("id", conversationId)
      .maybeSingle();
    if (!existing) return null;
    const prevMessages = Array.isArray(existing.messages) ? (existing.messages as AiConversationMessage[]) : [];
    const { data } = await this.adminClient
      .from("ai_conversations")
      .update({
        messages: [...prevMessages, message],
        updated_at: new Date().toISOString(),
      })
      .eq("owner_id", ownerId)
      .eq("id", conversationId)
      .select("*")
      .maybeSingle();
    return data ? mapObjectKeys<AiConversationEntity>(data as Record<string, unknown>, toCamelCaseKey) : null;
  }

  async recordAiUsageEvent(event: Omit<AiUsageEventEntity, "id" | "createdAt">): Promise<AiUsageEventEntity> {
    const payload = mapObjectKeys<Record<string, unknown>>(event as Record<string, unknown>, toSnakeCaseKey);
    const { data, error } = await this.adminClient.from("ai_usage_events").insert(payload).select("*").single();
    if (error || !data) throw new Error(error?.message ?? "Failed recording AI usage");
    return mapObjectKeys<AiUsageEventEntity>(data as Record<string, unknown>, toCamelCaseKey);
  }

  async listAiUsageEvents(ownerId: string): Promise<AiUsageEventEntity[]> {
    const { data } = await this.adminClient
      .from("ai_usage_events")
      .select("*")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((r) => mapObjectKeys<AiUsageEventEntity>(r as Record<string, unknown>, toCamelCaseKey));
  }
}
