"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, Check, Clock, Mail, MessageSquare, Play, Plus, RefreshCw, ShieldCheck, Smartphone, Trash2 } from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/api/client";
import type { NotificationChannelId } from "@/domain/models";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

interface WorkflowDiagnosticsSnapshot {
  scope: string;
  scheduled: number;
  retrying: number;
  dead_letter: number;
  delivered: number;
  provider_accepted: number;
  cancelled: number;
  not_configured_skipped: number;
  outboxPending: number;
  outboxFailed: number;
  timestamp: string;
}

interface DeadLetterJobRow {
  id: string;
  title: string;
  channel: string;
  status: string;
  lastError?: string;
}

const CHANNEL_ICON: Record<NotificationChannelId, React.ElementType> = {
  in_app: Bell,
  web_push: Smartphone,
  email: Mail,
  whatsapp: MessageSquare,
  sms: Smartphone,
};

export default function NotificationsPage() {
  const { state, actions, authSession, providerReadiness, refreshFromBackend, showToast } = useAnchor();
  const [showAddRem, setShowAddRem] = useState(false);
  const [remTitle, setRemTitle] = useState("");
  const [remDate, setRemDate] = useState(state.todayDate);
  const [remTime, setRemTime] = useState("18:00");
  const [remChannel, setRemChannel] = useState<NotificationChannelId>("in_app");
  const [runningTick, setRunningTick] = useState(false);
  const [diagnostics, setDiagnostics] = useState<WorkflowDiagnosticsSnapshot | null>(null);
  const [deadLetterJobs, setDeadLetterJobs] = useState<DeadLetterJobRow[]>([]);

  const loadDiagnostics = useCallback(async () => {
    if (!authSession) return;
    try {
      const [diag, runs] = await Promise.all([
        apiClient.get<WorkflowDiagnosticsSnapshot>("/api/workflows/diagnostics"),
        apiClient.get<{ jobs: DeadLetterJobRow[] }>("/api/workflows/runs").catch(() => ({ jobs: [] })),
      ]);
      setDiagnostics(diag);
      setDeadLetterJobs((runs.jobs ?? []).filter((j) => j.status === "dead_letter"));
    } catch {
      // Leave diagnostics unloaded if unauthorized or offline
    }
  }, [authSession]);

  useEffect(() => {
    if (!authSession) return;
    let active = true;
    Promise.all([
      apiClient.get<WorkflowDiagnosticsSnapshot>("/api/workflows/diagnostics"),
      apiClient.get<{ jobs: DeadLetterJobRow[] }>("/api/workflows/runs").catch(() => ({ jobs: [] })),
    ])
      .then(([diag, runs]) => {
        if (!active) return;
        setDiagnostics(diag);
        setDeadLetterJobs((runs.jobs ?? []).filter((j) => j.status === "dead_letter"));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authSession]);

  const activeDiagnostics = authSession ? diagnostics : null;
  const activeDeadLetterJobs = authSession ? deadLetterJobs : [];

  const isProviderConfigured = (chId: NotificationChannelId): boolean => {
    if (chId === "in_app") return true;
    if (!providerReadiness) return false;
    if (chId === "email") return providerReadiness.email;
    if (chId === "whatsapp") return providerReadiness.whatsapp;
    if (chId === "web_push") return providerReadiness.webPush;
    if (chId === "sms") return providerReadiness.sms;
    return false;
  };

  const statusBadge = (chId: NotificationChannelId, fallbackStatus: string) => {
    if (chId === "in_app") return <Badge tone="success">Internal Active</Badge>;
    if (isProviderConfigured(chId)) return <Badge tone="success">Provider Configured</Badge>;
    if (fallbackStatus === "permission_needed") return <Badge tone="warm">Permission Needed</Badge>;
    return <Badge tone="neutral">Not Configured</Badge>;
  };

  const handleWorkerTick = async () => {
    setRunningTick(true);
    try {
      const res = await apiClient.post<{ processed: number; delivered: number; outboxProcessed: number; notConfiguredSkipped: number }>("/api/workflows/tick", {});
      await refreshFromBackend();
      await loadDiagnostics();
      showToast(
        "info",
        "Durable worker tick completed",
        `Jobs processed: ${res.processed}, delivered: ${res.delivered}, skipped (unconfigured): ${res.notConfiguredSkipped}`
      );
    } catch (err) {
      showToast("error", "Worker tick failed", err instanceof ApiClientError ? err.message : "Could not run worker tick.");
    } finally {
      setRunningTick(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">
            Notifications &amp; Multi-Channel Delivery
          </h1>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Durable server-side reminders independent of an open browser tab. External channels require explicit opt-in and provider credentials.
          </p>
        </div>
        <Button
          variant={state.profile.notificationsPaused ? "warm" : "secondary"}
          size="sm"
          onClick={() =>
            actions.updateProfile({ notificationsPaused: !state.profile.notificationsPaused })
          }
        >
          {state.profile.notificationsPaused ? "Resume All Notifications" : "Pause All Notifications"}
        </Button>
      </div>

      {/* In-App Notification Center */}
      <Card className="space-y-3">
        <SectionHeader
          title={`In-App Notification Center (${state.notifications.filter((n) => !n.read).length} unread)`}
          subtitle="Every reminder links to its source record and explains why it was generated."
        />
        <div className="space-y-2.5">
          {state.notifications.map((notif) => (
            <div
              key={notif.id}
              className={`rounded-xl border p-3.5 flex flex-wrap items-start justify-between gap-3 ${
                notif.read ? "border-[#E2E8F0] bg-[#F5F7FA]" : "border-[#CBD9FC] bg-[#EAF0FF]/60"
              }`}
            >
              <div className="space-y-1 min-w-[220px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={notif.read ? "neutral" : "accent"}>{notif.type.replace("_", " ")}</Badge>
                  <Badge tone="neutral">{notif.channel}</Badge>
                  <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                    {notif.createdAt.slice(0, 16).replace("T", " ")}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#18283F]">{notif.title}</p>
                <p className="text-xs text-[#5F6F84]">{notif.body}</p>
                <p className="text-[11px] text-[#64748B]">Why sent: {notif.reason}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Link href={notif.linkedRoute}>
                  <Button size="sm" variant="secondary">
                    Open <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
                {!notif.read && (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => actions.snoozeNotification(notif.id)}
                    >
                      <Clock className="h-3 w-3" /> Snooze
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => actions.markNotificationRead(notif.id)}
                    >
                      <Check className="h-3.5 w-3.5" /> Read
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Scheduled Custom Reminders */}
      <Card className="space-y-3">
        <SectionHeader
          title={`Custom Reminders (${state.customReminders.length})`}
          subtitle="Manual reminders scheduled independently of AI."
          action={
            <Button size="sm" variant="primary" onClick={() => setShowAddRem((v) => !v)}>
              <Plus className="h-3.5 w-3.5" /> Add Reminder
            </Button>
          }
        />
        {showAddRem && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!remTitle.trim()) return;
              actions.addCustomReminder({
                title: remTitle.trim(),
                dueDate: remDate,
                dueTime: remTime,
                channel: remChannel,
                status: "scheduled",
              });
              setRemTitle("");
              setShowAddRem(false);
            }}
            className="grid gap-2.5 sm:grid-cols-5 items-end rounded-xl border border-[#E2E8F0] bg-[#EEF2F7] p-3"
          >
            <input
              type="text"
              aria-label="Reminder title"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="Reminder title..."
              className="sm:col-span-2 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#18283F]"
            />
            <input
              type="date"
              aria-label="Reminder date"
              value={remDate}
              onChange={(e) => setRemDate(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#18283F]"
            />
            <input
              type="time"
              aria-label="Reminder time"
              value={remTime}
              onChange={(e) => setRemTime(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm font-mono tabular-nums text-[#18283F]"
            />
            <div className="flex gap-1.5">
              <select
                aria-label="Reminder channel"
                value={remChannel}
                onChange={(e) => setRemChannel(e.target.value as NotificationChannelId)}
                className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-2 py-1.5 text-xs text-[#18283F]"
              >
                <option value="in_app">In-App (Active)</option>
                <option value="email">Email ({isProviderConfigured("email") ? "Configured" : "Not Configured"})</option>
                <option value="whatsapp">WhatsApp ({isProviderConfigured("whatsapp") ? "Configured" : "Not Configured"})</option>
                <option value="web_push">Web Push ({isProviderConfigured("web_push") ? "Configured" : "Not Configured"})</option>
              </select>
              <Button type="submit" size="sm" variant="primary">Save</Button>
            </div>
          </form>
        )}
        <div className="space-y-2">
          {state.customReminders.map((rem) => (
            <div
              key={rem.id}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] px-3 py-2 text-xs ${
                rem.status === "completed" ? "opacity-60" : ""
              }`}
            >
              <div>
                <p className={`font-medium text-sm ${rem.status === "completed" ? "line-through text-[#64748B]" : "text-[#18283F]"}`}>
                  {rem.title}
                </p>
                <span className="font-mono tabular-nums text-[#64748B]">
                  {rem.dueDate} {rem.dueTime} · {rem.channel}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    actions.updateCustomReminder(rem.id, {
                      status: rem.status === "completed" ? "scheduled" : "completed",
                    })
                  }
                >
                  <Check className="h-3.5 w-3.5" />
                  {rem.status === "completed" ? "Reopen" : "Done"}
                </Button>
                <button
                  type="button"
                  aria-label={`Delete ${rem.title}`}
                  onClick={() => actions.deleteCustomReminder(rem.id)}
                  className="rounded p-1.5 text-[#64748B] hover:bg-[#FBECEE] hover:text-[#9F3D45] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Quiet Hours & Delivery Rules */}
      <Card className="space-y-4">
        <SectionHeader
          title="Quiet Hours &amp; Frequency Guardrails"
          subtitle="Applied server-side immediately before dispatch alongside state re-validation."
        />
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label htmlFor="qh-start" className="block text-xs font-medium text-[#18283F] mb-1">
              Quiet Hours Start
            </label>
            <input
              id="qh-start"
              type="time"
              value={state.profile.quietHoursStart}
              onChange={(e) => actions.updateProfile({ quietHoursStart: e.target.value })}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm font-mono text-[#18283F]"
            />
          </div>
          <div>
            <label htmlFor="qh-end" className="block text-xs font-medium text-[#18283F] mb-1">
              Quiet Hours End
            </label>
            <input
              id="qh-end"
              type="time"
              value={state.profile.quietHoursEnd}
              onChange={(e) => actions.updateProfile({ quietHoursEnd: e.target.value })}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm font-mono text-[#18283F]"
            />
          </div>
          <div>
            <label htmlFor="notif-cap" className="block text-xs font-medium text-[#18283F] mb-1">
              Max Reminders / Day
            </label>
            <input
              id="notif-cap"
              type="number"
              min={1}
              max={20}
              value={state.profile.maxDailyNotifications}
              onChange={(e) => actions.updateProfile({ maxDailyNotifications: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm font-mono text-[#18283F]"
            />
          </div>
          <div>
            <span className="block text-xs font-medium text-[#18283F] mb-1">Timezone</span>
            <p className="rounded-lg border border-[#E2E8F0] bg-[#EEF2F7] px-3 py-1.5 text-sm font-mono text-[#5F6F84]">
              {state.profile.timezone}
            </p>
          </div>
        </div>
      </Card>

      {/* Channel Configurations */}
      <section className="space-y-3">
        <SectionHeader
          title="Channel Configurations &amp; Consent"
          subtitle="Truthful provider readiness — channels remain disabled until consented and configured in server environment variables."
          action={
            <Button size="sm" variant="secondary" disabled={runningTick} onClick={() => void handleWorkerTick()}>
              <Play className="h-3.5 w-3.5" /> {runningTick ? "Running..." : "Run Worker Tick"}
            </Button>
          }
        />
        <div className="grid gap-4 md:grid-cols-2">
          {state.channels.map((ch) => {
            const Icon = CHANNEL_ICON[ch.id];
            return (
              <Card key={ch.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-[#456DE5]" />
                    <h3 className="text-sm font-semibold text-[#18283F]">{ch.label}</h3>
                  </div>
                  {statusBadge(ch.id, ch.setupStatus)}
                </div>

                <p className="text-xs text-[#5F6F84]">{ch.description}</p>
                {ch.destinationHint && (
                  <p className="font-mono text-xs text-[#18283F]">Destination: {ch.destinationHint}</p>
                )}

                <div className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] p-2.5 text-[11px] text-[#5F6F84]">
                  {ch.policyNote}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#18283F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ch.optedIn}
                      onChange={(e) => actions.toggleChannelOptIn(ch.id, e.target.checked)}
                      className="h-4 w-4 accent-[#456DE5]"
                    />
                    {ch.optedIn ? "Opted In (Consent Logged)" : "Opt In to Channel"}
                  </label>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => actions.sendMockTestNotification(ch.id)}
                  >
                    Send Test Notification
                  </Button>
                </div>

                {ch.consentTimestamp && (
                  <p className="flex items-center gap-1 text-[11px] text-[#27877D]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Consent logged: {ch.consentTimestamp.slice(0, 16).replace("T", " ")}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Workflow Queue & Outbox Diagnostics */}
      <Card className="space-y-3">
        <SectionHeader
          title="Workflow Queue &amp; Outbox Diagnostics"
          subtitle="Live durable queue health from GET /api/workflows/diagnostics (no PII exposed)."
          action={
            <Button size="sm" variant="secondary" onClick={() => void loadDiagnostics()}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Diagnostics
            </Button>
          }
        />
        {activeDiagnostics ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-xs">
              {[
                { label: "Scheduled", val: activeDiagnostics.scheduled },
                { label: "Retrying", val: activeDiagnostics.retrying },
                { label: "Dead Letter", val: activeDiagnostics.dead_letter },
                { label: "Delivered", val: activeDiagnostics.delivered },
                { label: "Accepted", val: activeDiagnostics.provider_accepted },
                { label: "Skipped Unconf", val: activeDiagnostics.not_configured_skipped },
                { label: "Outbox Queue", val: activeDiagnostics.outboxPending },
                { label: "Outbox Failed", val: activeDiagnostics.outboxFailed },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] p-2.5">
                  <span className="block text-[11px] text-[#64748B] truncate">{stat.label}</span>
                  <span className="font-mono text-base font-semibold tabular-nums text-[#18283F]">
                    {stat.val}
                  </span>
                </div>
              ))}
            </div>
            {activeDeadLetterJobs.length > 0 && (
              <div className="space-y-2 rounded-xl border border-[#EBD29D] bg-[#FFF4DE] p-3 text-xs">
                <p className="font-semibold text-[#8F5A12]">
                  Dead-Letter Jobs ({activeDeadLetterJobs.length})
                </p>
                {activeDeadLetterJobs.map((job) => (
                  <div key={job.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white border border-[#E2E8F0] px-3 py-2">
                    <div className="min-w-0">
                      <span className="font-medium text-[#18283F]">{job.title}</span>
                      <span className="ml-2 font-mono text-[11px] text-[#64748B]">({job.channel})</span>
                      {job.lastError && <p className="text-[11px] text-[#5F6F84] truncate">{job.lastError}</p>}
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        try {
                          await apiClient.post("/api/workflows/runs", { jobId: job.id });
                          showToast("info", "Job re-queued", `Scheduled manual retry for "${job.title}".`);
                          await loadDiagnostics();
                        } catch (err) {
                          showToast("error", "Retry failed", err instanceof ApiClientError ? err.message : "Could not retry job.");
                        }
                      }}
                    >
                      <RefreshCw className="h-3 w-3" /> Retry Job
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#5F6F84]">
            Sign in to inspect your account-scoped durable queue, outbox backlog, and dead-letter retry controls.
          </p>
        )}
      </Card>

      {/* Delivery Attempt Log */}
      <Card className="space-y-3">
        <SectionHeader
          title="Workflow &amp; Delivery Attempt Log"
          subtitle="Tracks idempotency keys, scheduled jobs, and distinguishes skipped runs from provider-accepted or delivered dispatches."
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                <th className="py-2 pr-3 font-medium">Channel</th>
                <th className="py-2 pr-3 font-medium">Notification</th>
                <th className="py-2 pr-3 font-medium">Idempotency Key</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 font-medium">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {state.deliveryAttempts.map((att) => (
                <tr key={att.id}>
                  <td className="py-2.5 pr-3 font-mono font-medium text-[#18283F]">{att.channel}</td>
                  <td className="py-2.5 pr-3 text-[#18283F]">{att.notificationTitle}</td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-[#64748B]">
                    {att.idempotencyKey}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge
                      tone={
                        ["delivered", "provider_accepted", "mock_dispatched"].includes(att.status)
                          ? "success"
                          : ["scheduled", "queued"].includes(att.status)
                          ? "accent"
                          : ["failed", "failed_mock", "not_configured_skipped"].includes(att.status)
                          ? "warm"
                          : "neutral"
                      }
                    >
                      {att.status}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-[#5F6F84]">{att.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
