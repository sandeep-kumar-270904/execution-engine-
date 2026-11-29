import type { NotificationChannelId, Task } from "@/domain/models";
import { getBackendRepository } from "@/server/db";
import type { NotificationJobEntity, OwnedCustomReminder } from "@/server/db/types";
import {
  defaultChannelDispatchers,
  type ChannelDispatcher,
} from "@/server/modules/notifications/channel-adapters";
import {
  computeExponentialBackoffSeconds,
  computeQuietHoursResumeUtc,
  computeTriggerUtc,
  isWithinQuietHours,
} from "./timezone";

export async function scheduleRemindersForTask(ownerId: string, task: Task): Promise<NotificationJobEntity[]> {
  const repo = getBackendRepository();
  await repo.cancelJobsForSource(ownerId, "task", task.id);

  if (!task.dueDate || task.status === "completed" || task.status === "cancelled" || task.status === "archived") {
    return [];
  }

  const profile = await repo.getProfile(ownerId);
  const timezone = profile?.timezone ?? "Asia/Kolkata";
  const channels = await repo.listChannels(ownerId);
  const activeChannels = channels.filter((c) => c.optedIn && c.enabled);
  const offsets = task.reminderOffsets.length > 0 ? task.reminderOffsets : ["-1d", "-2h"];

  const created: NotificationJobEntity[] = [];
  for (const ch of activeChannels) {
    for (const offset of offsets) {
      const scheduledFor = computeTriggerUtc(task.dueDate, task.dueTime ?? "09:00", timezone, offset);
      const idempotencyKey = `task:${task.id}:${ch.id}:${offset}:${task.dueDate}:${task.dueTime ?? "09:00"}`;
      const job = await repo.createNotificationJob({
        ownerId,
        sourceKind: "task",
        sourceId: task.id,
        channel: ch.id,
        notifType: task.priority === "critical" ? "escalation" : "deadline",
        title: `Upcoming deadline: ${task.title}`,
        body: `Due ${task.dueDate}${task.dueTime ? ` at ${task.dueTime}` : ""}${task.firstMove ? ` · Next move: ${task.firstMove}` : ""}`,
        reason: `Scheduled ${offset} reminder before hard due date`,
        idempotencyKey,
        scheduledFor,
        status: "scheduled",
        attemptCount: 0,
        maxAttempts: 4,
      });
      created.push(job);
    }
  }
  return created;
}

export async function scheduleJobForCustomReminder(
  ownerId: string,
  reminder: OwnedCustomReminder
): Promise<NotificationJobEntity | null> {
  const repo = getBackendRepository();
  await repo.cancelJobsForSource(ownerId, "custom_reminder", reminder.id);

  if (reminder.status !== "scheduled" || reminder.archivedAt) {
    return null;
  }

  const profile = await repo.getProfile(ownerId);
  const timezone = profile?.timezone ?? "Asia/Kolkata";
  const scheduledFor = computeTriggerUtc(reminder.dueDate, reminder.dueTime || "09:00", timezone, "0m");

  return repo.createNotificationJob({
    ownerId,
    sourceKind: "custom_reminder",
    sourceId: reminder.id,
    channel: reminder.channel,
    notifType: "daily_plan",
    title: reminder.title,
    body: reminder.notes || `Reminder scheduled for ${reminder.dueDate} at ${reminder.dueTime}`,
    reason: "User-created custom reminder",
    idempotencyKey: `reminder:${reminder.id}:${reminder.channel}:${reminder.dueDate}:${reminder.dueTime}`,
    scheduledFor,
    status: "scheduled",
    attemptCount: 0,
    maxAttempts: 4,
  });
}

export interface WorkerTickSummary {
  processed: number;
  delivered: number;
  providerAccepted: number;
  deferredQuietHours: number;
  waitingOnDependency: number;
  leaseSkipped: number;
  outboxProcessed: number;
  cancelled: number;
  retrying: number;
  deadLettered: number;
  notConfiguredSkipped: number;
}

export async function scheduleDailySummaryAndEscalations(
  ownerId: string,
  dateStr: string
): Promise<{ summaryJob: NotificationJobEntity | null; escalationJobs: NotificationJobEntity[] }> {
  const repo = getBackendRepository();
  const profile = await repo.getProfile(ownerId);
  const timezone = profile?.timezone ?? "Asia/Kolkata";
  const tasks = await repo.tasks.list(ownerId);
  const channels = await repo.listChannels(ownerId);
  const activeChannels = channels.filter((c) => c.optedIn && c.enabled);

  const dueTodayOrTomorrow = tasks.filter(
    (t) =>
      t.dueDate &&
      t.status !== "completed" &&
      t.status !== "cancelled" &&
      t.status !== "archived" &&
      t.dueDate <= dateStr
  );

  const primaryChannel = activeChannels.find((c) => c.isPrimary)?.id ?? activeChannels[0]?.id ?? "in_app";
  const morningUtc = computeTriggerUtc(dateStr, "08:00", timezone, "0m");
  const plannedToday = tasks.filter((t) => t.plannedDate === dateStr && t.status !== "completed" && t.status !== "archived");

  const summaryJob = await repo.createNotificationJob({
    ownerId,
    sourceKind: "daily_summary",
    sourceId: ownerId,
    channel: primaryChannel,
    notifType: "daily_plan",
    title: `Daily Plan: ${plannedToday.length} item(s) planned for ${dateStr}`,
    body: plannedToday.length
      ? `Top focus: ${plannedToday.slice(0, 3).map((t) => t.title).join(" · ")}`
      : "Your slate is open. Review Today to pick your first small step.",
    reason: "Scheduled morning summary workflow",
    idempotencyKey: `daily_summary:${ownerId}:${dateStr}`,
    scheduledFor: morningUtc,
    status: "scheduled",
    attemptCount: 0,
    maxAttempts: 3,
  });

  const escalationJobs: NotificationJobEntity[] = [];
  for (const t of dueTodayOrTomorrow) {
    for (const ch of activeChannels) {
      const esc = await repo.createNotificationJob({
        ownerId,
        sourceKind: "task",
        sourceId: t.id,
        channel: ch.id,
        notifType: "escalation",
        title: `Deadline Escalation: ${t.title}`,
        body: `Hard due date ${t.dueDate}${t.dueTime ? ` at ${t.dueTime}` : ""}.`,
        reason: "Critical deadline escalation workflow",
        idempotencyKey: `escalation:${t.id}:${ch.id}:${dateStr}`,
        scheduledFor: computeTriggerUtc(dateStr, "09:00", timezone, "0m"),
        status: "scheduled",
        attemptCount: 0,
        maxAttempts: 4,
      });
      escalationJobs.push(esc);
    }
  }

  return { summaryJob, escalationJobs };
}

export async function processOutboxEventsTick(
  nowIso = new Date().toISOString(),
  workerId = `worker-${process.pid}`
): Promise<number> {
  const repo = getBackendRepository();
  const pending = await repo.listPendingOutboxEvents(nowIso);
  let processed = 0;

  for (const evt of pending) {
    const lockUntil = new Date(new Date(nowIso).getTime() + 30_000).toISOString();
    await repo.updateOutboxEvent(evt.id, {
      status: "processing",
      workerId,
      lockedUntil: lockUntil,
    });
    try {
      await repo.recordAuditEvent({
        ownerId: evt.ownerId,
        actor: "workflow_worker",
        safetyTier: "low_write",
        actionName: `outbox.${evt.eventType}`,
        targetType: evt.aggregateType,
        targetId: evt.aggregateId,
        outcome: "completed",
      });
      await repo.updateOutboxEvent(evt.id, {
        status: "processed",
        attemptCount: evt.attemptCount + 1,
        lockedUntil: undefined,
        processedAt: nowIso,
      });
      processed += 1;
    } catch (err) {
      await repo.updateOutboxEvent(evt.id, {
        status: "failed",
        attemptCount: evt.attemptCount + 1,
        lockedUntil: undefined,
        lastError: err instanceof Error ? err.message : "Outbox processing error",
      });
    }
  }
  return processed;
}

export async function processDueJobsTick(
  nowIso = new Date().toISOString(),
  dispatchers: Record<NotificationChannelId, ChannelDispatcher> = defaultChannelDispatchers,
  workerId = `worker-${process.pid}`
): Promise<WorkerTickSummary> {
  const repo = getBackendRepository();
  const outboxProcessed = await processOutboxEventsTick(nowIso, workerId);
  const dueJobs = await repo.listDueNotificationJobs(nowIso);

  const summary: WorkerTickSummary = {
    processed: 0,
    delivered: 0,
    providerAccepted: 0,
    deferredQuietHours: 0,
    waitingOnDependency: 0,
    leaseSkipped: 0,
    outboxProcessed,
    cancelled: 0,
    retrying: 0,
    deadLettered: 0,
    notConfiguredSkipped: 0,
  };

  for (const job of dueJobs) {
    const leased = await repo.acquireJobLease(job.id, workerId, 45_000, nowIso);
    if (!leased) {
      summary.leaseSkipped += 1;
      continue;
    }
    summary.processed += 1;

    // 0. Enforce Job Dependency DAG edge (dependsOnJobId)
    if (job.dependsOnJobId) {
      const ownerJobs = await repo.listNotificationJobs(job.ownerId);
      const parent = ownerJobs.find((j) => j.id === job.dependsOnJobId);
      if (!parent || parent.status === "cancelled" || parent.status === "dead_letter") {
        await repo.updateNotificationJob(job.id, {
          status: "cancelled",
          lastError: "Cancelled because upstream dependency job did not succeed.",
        });
        summary.cancelled += 1;
        continue;
      }
      if (parent.status !== "delivered" && parent.status !== "provider_accepted") {
        summary.waitingOnDependency += 1;
        continue;
      }
    }

    // 1. Re-check authoritative source state
    let sourceStillActive = true;
    if (job.sourceKind === "task") {
      const task = await repo.tasks.getById(job.ownerId, job.sourceId);
      if (!task || task.archivedAt || task.status === "completed" || task.status === "cancelled" || task.status === "archived") {
        sourceStillActive = false;
      }
    } else if (job.sourceKind === "custom_reminder") {
      const rem = await repo.customReminders.getById(job.ownerId, job.sourceId);
      if (!rem || rem.archivedAt || rem.status !== "scheduled") {
        sourceStillActive = false;
      }
    }

    if (!sourceStillActive) {
      await repo.updateNotificationJob(job.id, { status: "cancelled" });
      await repo.recordNotificationAttempt({
        jobId: job.id,
        ownerId: job.ownerId,
        idempotencyKey: `${job.idempotencyKey}:cancelled`,
        channel: job.channel,
        status: "cancelled",
        detail: "Cancelled before send because underlying record was completed, archived, or deleted.",
      });
      summary.cancelled += 1;
      continue;
    }

    // 2. Re-check user profile, pause toggle, channel consent, and daily cap
    const profile = await repo.getProfile(job.ownerId);
    const channels = await repo.listChannels(job.ownerId);
    const channelConfig = channels.find((c) => c.id === job.channel);

    if (profile?.notificationsPaused || !channelConfig?.optedIn || !channelConfig?.enabled) {
      await repo.updateNotificationJob(job.id, {
        status: "cancelled",
        lastError: "Channel disabled, opted out, or notifications paused.",
      });
      await repo.recordNotificationAttempt({
        jobId: job.id,
        ownerId: job.ownerId,
        idempotencyKey: `${job.idempotencyKey}:optout`,
        channel: job.channel,
        status: "cancelled",
        detail: "Respecting channel opt-out or notification pause.",
      });
      summary.cancelled += 1;
      continue;
    }

    // 3. Re-check quiet hours (unless critical escalation)
    if (
      profile &&
      job.notifType !== "escalation" &&
      isWithinQuietHours(nowIso, profile.timezone, profile.quietHoursStart, profile.quietHoursEnd)
    ) {
      const resumeAt = computeQuietHoursResumeUtc(nowIso, profile.timezone, profile.quietHoursEnd);
      await repo.updateNotificationJob(job.id, {
        status: "deferred_quiet_hours",
        scheduledFor: resumeAt,
      });
      summary.deferredQuietHours += 1;
      continue;
    }

    // 4. Re-check daily frequency cap
    const todayPrefix = nowIso.slice(0, 10);
    const attemptsToday = (await repo.listNotificationAttempts(job.ownerId)).filter(
      (a) =>
        a.attemptedAt.startsWith(todayPrefix) &&
        (a.status === "delivered" || a.status === "provider_accepted")
    ).length;

    if (profile && attemptsToday >= profile.maxDailyNotifications && job.notifType !== "escalation") {
      const nextDay = new Date(new Date(nowIso).getTime() + 12 * 3600_000).toISOString();
      await repo.updateNotificationJob(job.id, {
        status: "deferred_quiet_hours",
        scheduledFor: nextDay,
        lastError: "Deferred: daily notification frequency cap reached.",
      });
      summary.deferredQuietHours += 1;
      continue;
    }

    // 5. Idempotent attempt dispatch
    const nextAttemptNum = job.attemptCount + 1;
    const attemptKey = `${job.idempotencyKey}:att:${nextAttemptNum}`;
    const dispatcher = dispatchers[job.channel];
    const outcome = await dispatcher.send(job, channelConfig.destinationHint);

    if (outcome.status === "delivered") {
      await repo.recordNotificationAttempt({
        jobId: job.id,
        ownerId: job.ownerId,
        idempotencyKey: attemptKey,
        channel: job.channel,
        status: "delivered",
        providerMessageId: outcome.providerMessageId,
        detail: outcome.detail,
      });
      await repo.updateNotificationJob(job.id, {
        status: "delivered",
        attemptCount: nextAttemptNum,
      });
      summary.delivered += 1;
    } else if (outcome.status === "provider_accepted") {
      await repo.recordNotificationAttempt({
        jobId: job.id,
        ownerId: job.ownerId,
        idempotencyKey: attemptKey,
        channel: job.channel,
        status: "provider_accepted",
        providerMessageId: outcome.providerMessageId,
        detail: outcome.detail,
      });
      await repo.updateNotificationJob(job.id, {
        status: "provider_accepted",
        attemptCount: nextAttemptNum,
      });
      summary.providerAccepted += 1;
    } else if (outcome.status === "not_configured") {
      await repo.recordNotificationAttempt({
        jobId: job.id,
        ownerId: job.ownerId,
        idempotencyKey: attemptKey,
        channel: job.channel,
        status: "not_configured_skipped",
        detail: outcome.detail,
      });
      await repo.updateNotificationJob(job.id, {
        status: "dead_letter",
        attemptCount: nextAttemptNum,
        lastError: outcome.detail,
      });
      summary.notConfiguredSkipped += 1;
    } else if (outcome.status === "transient_error" && nextAttemptNum < job.maxAttempts) {
      const backoffSec = computeExponentialBackoffSeconds(nextAttemptNum);
      const nextRetryAt = new Date(new Date(nowIso).getTime() + backoffSec * 1000).toISOString();
      await repo.recordNotificationAttempt({
        jobId: job.id,
        ownerId: job.ownerId,
        idempotencyKey: attemptKey,
        channel: job.channel,
        status: "failed",
        detail: `${outcome.detail} (Retry #${nextAttemptNum} scheduled in ${backoffSec}s)`,
      });
      await repo.updateNotificationJob(job.id, {
        status: "failed_retrying",
        attemptCount: nextAttemptNum,
        nextRetryAt,
        lastError: outcome.detail,
      });
      summary.retrying += 1;
    } else {
      await repo.recordNotificationAttempt({
        jobId: job.id,
        ownerId: job.ownerId,
        idempotencyKey: attemptKey,
        channel: job.channel,
        status: "failed",
        detail: outcome.detail,
      });
      await repo.updateNotificationJob(job.id, {
        status: "dead_letter",
        attemptCount: nextAttemptNum,
        lastError: outcome.detail,
      });
      summary.deadLettered += 1;
    }
  }

  return summary;
}
