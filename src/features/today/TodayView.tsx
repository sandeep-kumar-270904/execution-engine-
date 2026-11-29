"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  Compass,
  FolderKanban,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { ADAPTIVE_MODE_META, filterTasksForAdaptiveMode } from "@/domain/adaptive-mode";
import { computeDailyCapacity, findWindowFittingTasks } from "@/domain/capacity";
import { evaluatePersonalRules } from "@/domain/rules-engine";
import { Badge, Button, Card, EmptyState, ProgressBar, SectionHeader, StateBanner } from "@/components/ui/Primitives";
import { TaskRow } from "@/components/tasks/TaskRow";
import { useAnchor } from "@/services/state/AnchorProvider";

function formatDayLabel(timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      timeZone: timezone || undefined,
    }).format(new Date());
  } catch {
    return new Date().toDateString();
  }
}

export function TodayView() {
  const router = useRouter();
  const { state, actions, openGlobalAdd, setActiveFocusTaskId } = useAnchor();
  const [inlineCapture, setInlineCapture] = useState("");
  const [captureNotice, setCaptureNotice] = useState("");

  const today = state.todayDate;
  const mode = state.profile.adaptiveMode;
  const modeMeta = ADAPTIVE_MODE_META[mode];

  const capacity = useMemo(
    () => computeDailyCapacity(today, state.profile, state.calendarBlocks, state.tasks),
    [today, state.profile, state.calendarBlocks, state.tasks]
  );

  const ruleFindings = useMemo(
    () =>
      evaluatePersonalRules(state.rules, state.tasks, state.projects, state.profile, today).filter(
        (f) => f.triggered
      ),
    [state.rules, state.tasks, state.projects, state.profile, today]
  );

  const modeFilteredTasks = useMemo(
    () => filterTasksForAdaptiveMode(state.tasks, mode, today),
    [state.tasks, mode, today]
  );

  const todayTasks = useMemo(() => {
    if (mode === "normal") {
      return modeFilteredTasks.filter((t) => t.plannedDate === today || t.dueDate === today);
    }
    return modeFilteredTasks;
  }, [mode, modeFilteredTasks, today]);

  const topPriorities = useMemo(
    () =>
      todayTasks
        .filter((t) => t.isTopPriority || t.priority === "critical" || t.priority === "high")
        .slice(0, state.profile.dailyPriorityCap),
    [todayTasks, state.profile.dailyPriorityCap]
  );

  const nextActionTask = topPriorities[0] ?? todayTasks[0] ?? null;

  const quickWins = useMemo(
    () =>
      findWindowFittingTasks(state.tasks, 20)
        .filter((t) => t.id !== nextActionTask?.id)
        .slice(0, 3),
    [state.tasks, nextActionTask]
  );

  const todayBlocks = useMemo(
    () =>
      state.calendarBlocks
        .filter((b) => b.date === today)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [state.calendarBlocks, today]
  );

  const upcomingDeadlines = useMemo(
    () =>
      state.tasks
        .filter(
          (t) =>
            t.dueDate &&
            t.status !== "completed" &&
            t.status !== "cancelled" &&
            t.status !== "archived"
        )
        .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
        .slice(0, 5),
    [state.tasks]
  );

  const overdueTasks = useMemo(
    () =>
      state.tasks.filter(
        (t) =>
          t.dueDate &&
          t.dueDate < today &&
          t.status !== "completed" &&
          t.status !== "cancelled" &&
          t.status !== "archived"
      ),
    [state.tasks, today]
  );

  const activeProjects = useMemo(
    () => state.projects.filter((p) => p.status === "active" || p.status === "stalled").slice(0, 3),
    [state.projects]
  );

  const openLoopsList = useMemo(
    () => state.openLoops.filter((l) => l.status !== "resolved" && l.status !== "archived").slice(0, 4),
    [state.openLoops]
  );

  const unprocessedInbox = state.inbox.filter(
    (c) => c.triageStatus === "unprocessed" || c.triageStatus === "draft_ready"
  ).length;

  const handleInlineCapture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineCapture.trim()) return;
    actions.captureThought(inlineCapture);
    setInlineCapture("");
    setCaptureNotice("Saved to Brain Inbox.");
    setTimeout(() => setCaptureNotice(""), 3500);
  };

  const firstName = state.profile.name ? `, ${state.profile.name.split(" ")[0]}` : "";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-[0.06em] text-[#5F6F84] tabular-nums">
              {formatDayLabel(state.profile.timezone)} · {state.profile.timezone}
            </span>
            <Badge tone={mode === "normal" ? "accent" : "warm"}>{modeMeta.label}</Badge>
            {upcomingDeadlines.length > 0 && (
              <span className="text-xs text-[#5F6F84]">
                {upcomingDeadlines.length} upcoming deadline{upcomingDeadlines.length > 1 ? "s" : ""}
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-[#18283F]">
            Today{firstName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/recovery">
            <Button variant="secondary" size="sm">
              <RefreshCw className="h-3.5 w-3.5" />
              Adapt Plan
            </Button>
          </Link>
          <Link href="/reviews/daily">
            <Button variant="secondary" size="sm">
              <Compass className="h-3.5 w-3.5" />
              Daily Review
            </Button>
          </Link>
        </div>
      </div>

      {/* Inline Unload Bar */}
      <Card>
        <form onSubmit={handleInlineCapture} className="flex flex-col sm:flex-row gap-2.5">
          <label htmlFor="today-quick-capture" className="sr-only">
            What is on your mind?
          </label>
          <input
            id="today-quick-capture"
            type="text"
            value={inlineCapture}
            onChange={(e) => setInlineCapture(e.target.value)}
            placeholder="Add a task, thought, commitment, or idea..."
            className="flex-1 rounded-[9px] border border-[#CBD5E1] bg-[#F5F7FA] px-3.5 py-2.5 text-sm text-[#18283F] placeholder:text-[#8793A4] focus:border-[#456DE5] focus:bg-white focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <Button type="submit" variant="primary">
              <Plus className="h-4 w-4" />
              Save to Inbox
            </Button>
            {unprocessedInbox > 0 && (
              <Link href="/inbox">
                <Button variant="secondary">Triage ({unprocessedInbox})</Button>
              </Link>
            )}
          </div>
        </form>
        {captureNotice && <p className="mt-2 text-xs font-medium text-[#27877D]">{captureNotice}</p>}
      </Card>

      {/* Overload Calm Capacity Warning */}
      {capacity.status === "overloaded" && (
        <StateBanner
          tone="warm"
          title={`Planned work (${capacity.plannedTaskMinutes}m) exceeds realistic available capacity (${capacity.realisticAvailableMinutes}m)`}
          description={`Excess load: ${Math.max(0, capacity.plannedTaskMinutes - capacity.realisticAvailableMinutes)}m after fixed events and ${capacity.bufferMinutes}m buffer. Defer or split lower-urgency items.`}
          action={
            <Link href="/recovery">
              <Button size="sm" variant="warm">
                Review Plan
              </Button>
            </Link>
          }
        />
      )}

      {/* Main Responsive Grid (12 cols -> 8 + 4 rail on xl) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 space-y-6">
          {/* Next Action Hero Card */}
          <Card className="border-[#CBD9FC] bg-white">
            <SectionHeader
              title="Next Action"
              subtitle="One clear starting move with zero friction"
            />
            {nextActionTask ? (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/tasks/${nextActionTask.id}`}
                      className="text-base font-semibold text-[#18283F] hover:text-[#456DE5]"
                    >
                      {nextActionTask.title}
                    </Link>
                    <Badge tone={nextActionTask.dueDate ? "warm" : "accent"}>
                      {nextActionTask.dueDate ? `Due ${nextActionTask.dueDate}` : `${nextActionTask.estimatedMinutes}m`}
                    </Badge>
                  </div>
                  <p className="text-xs sm:text-sm text-[#5F6F84]">
                    {nextActionTask.firstMove || "Open and take a 5-minute concrete first step."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setActiveFocusTaskId(nextActionTask.id);
                      router.push("/focus");
                    }}
                  >
                    <Play className="h-3.5 w-3.5" /> Start Focus
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => actions.toggleTaskComplete(nextActionTask.id)}
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                title="Your slate is open today"
                description="Capture a thought above or add a task manually when you are ready."
                action={
                  <Button size="sm" variant="primary" onClick={() => openGlobalAdd("manual", "task")}>
                    <Plus className="h-3.5 w-3.5" /> Add Task
                  </Button>
                }
              />
            )}
          </Card>

          {/* Today's Priorities & Work */}
          <div>
            <SectionHeader
              title={`Today's Priorities (${topPriorities.length}/${state.profile.dailyPriorityCap})`}
              subtitle="Focus on what moves the day forward"
              action={
                <Button size="sm" variant="ghost" onClick={() => openGlobalAdd("manual", "task")}>
                  <Plus className="h-3.5 w-3.5" /> Add Task
                </Button>
              }
            />
            {todayTasks.length === 0 ? (
              <EmptyState
                title="No tasks scheduled for today"
                description="Use Add Task to schedule work or visit Tasks to move items into today."
                action={
                  <Link href="/tasks">
                    <Button size="sm" variant="secondary">Open My Tasks</Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {todayTasks.map((task) => (
                  <TaskRow key={task.id} task={task} />
                ))}
              </div>
            )}
          </div>

          {/* Today's Plan Timeline */}
          <Card>
            <SectionHeader
              title="Today's Schedule & Deadlines"
              subtitle="Fixed events, hard deadlines, and planned work sessions separated clearly"
              action={
                <Link href="/calendar" className="text-xs font-medium text-[#456DE5] hover:underline">
                  Full Calendar
                </Link>
              }
            />
            {todayBlocks.length === 0 ? (
              <p className="text-xs text-[#5F6F84] py-2">
                No calendar blocks scheduled for today. Add an event or planned work session from Calendar.
              </p>
            ) : (
              <div className="divide-y divide-[#EEF2F7]">
                {todayBlocks.map((block) => (
                  <div key={block.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs text-[#5F6F84] tabular-nums shrink-0">
                        {block.startTime}–{block.endTime}
                      </span>
                      <span className="text-sm font-medium text-[#18283F] truncate">{block.title}</span>
                    </div>
                    <Badge tone={block.kind === "hard_deadline" ? "warm" : block.kind === "event" ? "info" : "neutral"}>
                      {block.kind.replace("_", " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Needs Attention */}
          {(overdueTasks.length > 0 || ruleFindings.length > 0) && (
            <Card className="space-y-3">
              <SectionHeader
                title="Needs Attention"
                subtitle="Overdue commitments and personal rule triggers"
              />
              {overdueTasks.slice(0, 4).map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#EBD29D] bg-[#FFF4DE]/70 px-3 py-2">
                  <div className="min-w-0">
                    <Link href={`/tasks/${t.id}`} className="text-sm font-medium text-[#18283F] hover:underline truncate block">
                      {t.title}
                    </Link>
                    <p className="text-xs text-[#8F5A12]">Due {t.dueDate}</p>
                  </div>
                  <Link href="/recovery">
                    <Button size="sm" variant="secondary">Reschedule</Button>
                  </Link>
                </div>
              ))}
              {ruleFindings.map((f) => (
                <div key={f.ruleId} className="flex items-start gap-2 text-xs text-[#5F6F84]">
                  <AlertCircle className="h-4 w-4 text-[#A66C19] shrink-0 mt-0.5" />
                  <span><strong className="text-[#18283F]">{f.ruleName}:</strong> {f.summary}</span>
                </div>
              ))}
            </Card>
          )}
        </div>

        {/* Right Context Rail on Wide Screens */}
        <div className="xl:col-span-4 space-y-5">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#18283F]">Daily Capacity</h2>
              <span className="font-mono text-xs text-[#5F6F84] tabular-nums">
                {capacity.plannedTaskMinutes}m / {capacity.realisticAvailableMinutes}m
              </span>
            </div>
            <ProgressBar
              value={capacity.plannedTaskMinutes}
              max={Math.max(1, capacity.realisticAvailableMinutes)}
              tone={capacity.status === "overloaded" ? "warm" : "success"}
            />
            <div className="grid grid-cols-2 gap-2 text-xs text-[#5F6F84] pt-1">
              <div>Fixed blocks: <span className="font-mono text-[#18283F] tabular-nums">{capacity.fixedCommittedMinutes}m</span></div>
              <div>Protected buffer: <span className="font-mono text-[#18283F] tabular-nums">{capacity.bufferMinutes}m</span></div>
            </div>
          </Card>

          <Card className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#18283F]">Upcoming Deadlines</h2>
              <Calendar className="h-4 w-4 text-[#5F6F84]" />
            </div>
            {upcomingDeadlines.length === 0 ? (
              <p className="text-xs text-[#5F6F84]">No upcoming hard deadlines recorded.</p>
            ) : (
              <div className="space-y-2">
                {upcomingDeadlines.map((t) => (
                  <Link
                    key={t.id}
                    href={`/tasks/${t.id}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 hover:bg-[#F5F7FA]"
                  >
                    <span className="text-xs font-medium text-[#18283F] truncate">{t.title}</span>
                    <span className="font-mono text-[11px] text-[#8F5A12] shrink-0 tabular-nums">{t.dueDate}</span>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#18283F]">Open Loops</h2>
              <Link href="/open-loops" className="text-xs text-[#456DE5] hover:underline">View all</Link>
            </div>
            {openLoopsList.length === 0 ? (
              <p className="text-xs text-[#5F6F84]">No active commitments or waiting-on items.</p>
            ) : (
              <div className="space-y-2">
                {openLoopsList.map((loop) => (
                  <div key={loop.id} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs">
                    <p className="font-medium text-[#18283F] truncate">{loop.title}</p>
                    <p className="text-[#5F6F84] mt-0.5">{loop.personOrOrg}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#18283F]">Active Projects</h2>
              <FolderKanban className="h-4 w-4 text-[#5F6F84]" />
            </div>
            {activeProjects.length === 0 ? (
              <p className="text-xs text-[#5F6F84]">No active projects yet.</p>
            ) : (
              <div className="space-y-2">
                {activeProjects.map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 hover:bg-[#F5F7FA]"
                  >
                    <span className="text-xs font-medium text-[#18283F] truncate">{p.title}</span>
                    <Badge tone={p.status === "stalled" ? "warm" : "success"}>{p.status}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {quickWins.length > 0 && (
            <Card className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#18283F]">Quick Wins (&le; 20m)</h2>
                <Clock className="h-4 w-4 text-[#5F6F84]" />
              </div>
              {quickWins.map((t) => (
                <Link
                  key={t.id}
                  href={`/tasks/${t.id}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs hover:bg-[#F5F7FA]"
                >
                  <span className="font-medium text-[#18283F] truncate">{t.title}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#5F6F84] shrink-0" />
                </Link>
              ))}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
