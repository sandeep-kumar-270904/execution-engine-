"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Copy, Pencil, Plug, Plus, Trash2 } from "lucide-react";
import type { CalendarBlock } from "@/domain/models";
import { computeDailyCapacity, findWindowFittingTasks } from "@/domain/capacity";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function CalendarPage() {
  const { state, actions, googleStatus } = useAnchor();
  const [view, setView] = useState<"day" | "week" | "month" | "agenda">("agenda");
  const [selectedDate, setSelectedDate] = useState(state.todayDate);
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<CalendarBlock["kind"]>("work_session");
  const [startTime, setStartTime] = useState("16:30");
  const [endTime, setEndTime] = useState("17:15");
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);

  const capacity = useMemo(
    () => computeDailyCapacity(selectedDate, state.profile, state.calendarBlocks, state.tasks),
    [selectedDate, state.profile, state.calendarBlocks, state.tasks]
  );

  const dayBlocks = useMemo(
    () =>
      state.calendarBlocks
        .filter((b) => b.date === selectedDate)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [state.calendarBlocks, selectedDate]
  );

  const weekDates = useMemo(() => {
    const start = new Date(`${state.todayDate}T00:00:00`);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d.toISOString().slice(0, 10);
    });
  }, [state.todayDate]);

  const shortFittingTasks = useMemo(() => findWindowFittingTasks(state.tasks, 25).slice(0, 3), [state.tasks]);

  const kindBadge = (k: CalendarBlock["kind"]) => {
    if (k === "hard_deadline") return <Badge tone="warm">Hard Deadline</Badge>;
    if (k === "event") return <Badge tone="ink">Fixed Event</Badge>;
    if (k === "work_session") return <Badge tone="accent">Planned Session</Badge>;
    return <Badge tone="neutral">{k}</Badge>;
  };

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingBlockId) {
      actions.updateCalendarBlock(editingBlockId, {
        title: title.trim(),
        kind,
        date: selectedDate,
        startTime,
        endTime: kind === "hard_deadline" ? startTime : endTime,
        isFixed: kind === "event" || kind === "hard_deadline" || kind === "buffer",
      });
      setEditingBlockId(null);
    } else {
      actions.addCalendarBlock({
        title: title.trim(),
        kind,
        date: selectedDate,
        startTime,
        endTime: kind === "hard_deadline" ? startTime : endTime,
        isFixed: kind === "event" || kind === "hard_deadline" || kind === "buffer",
      });
    }
    setTitle("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Time Intelligence &amp; Calendar</h1>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Clearly distinguishes fixed events, hard deadlines, planned work sessions, and protected buffers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-[#E2E8F0] bg-white p-1">
            {(["agenda", "day", "week", "month"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium capitalize cursor-pointer ${
                  view === v ? "bg-[#18283F] text-white" : "text-[#5F6F84] hover:bg-[#EEF2F7]"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={() => setSelectedDate(state.todayDate)}>
            Today
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShowAdd((s) => !s)}>
            <Plus className="h-4 w-4" /> Add Block
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-2 text-[#5F6F84]">
          <Plug className="h-3.5 w-3.5 text-[#456DE5]" />
          External Google Calendar:{" "}
          <strong className="text-[#18283F]">
            {googleStatus?.status === "connected" || googleStatus?.status === "connected_test_mode"
              ? `Connected (${googleStatus.googleEmail ?? "authorized"})`
              : googleStatus?.providerConfigured === false
              ? "Not configured (local ANCHOR blocks active)"
              : "Disconnected (local ANCHOR blocks active)"}
          </strong>
        </span>
        <Link href="/settings/integrations" className="font-medium text-[#456DE5] hover:underline">
          Manage Calendar Integration
        </Link>
      </div>

      {showAdd && (
        <Card>
          <form onSubmit={handleAddBlock} className="grid gap-3 sm:grid-cols-5 items-end">
            <div className="sm:col-span-2">
              <label htmlFor="blk-title" className="block text-xs font-medium text-[#18283F] mb-1">
                Block Title
              </label>
              <input
                id="blk-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Portfolio polish session"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              />
            </div>
            <div>
              <label htmlFor="blk-kind" className="block text-xs font-medium text-[#18283F] mb-1">
                Kind
              </label>
              <select
                id="blk-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as CalendarBlock["kind"])}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#18283F]"
              >
                <option value="work_session">Planned Session</option>
                <option value="event">Fixed Event</option>
                <option value="hard_deadline">Hard Deadline</option>
                <option value="buffer">Buffer / Break</option>
                <option value="commute">Commute / Prep</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="time"
                aria-label="Start time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2 py-2 text-sm font-mono tabular-nums text-[#18283F]"
              />
              <input
                type="time"
                aria-label="End time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2 py-2 text-sm font-mono tabular-nums text-[#18283F]"
              />
            </div>
            <Button type="submit" variant="primary" size="md">
              Save
            </Button>
          </form>
        </Card>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge tone="ink">Fixed Event</Badge>
        <Badge tone="warm">Hard Deadline</Badge>
        <Badge tone="accent">Planned Work Session</Badge>
        <Badge tone="neutral">Protected Buffer / Commute</Badge>
        <span className="text-[#64748B] ml-auto font-mono tabular-nums">
          {capacity.realisticAvailableMinutes}m realistic window · {capacity.utilizationPercent}% planned
        </span>
      </div>

      {view === "day" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#18283F]">
                Day Timeline · <span className="whitespace-nowrap font-mono tabular-nums">{selectedDate}</span>
              </h2>
              <input
                type="date"
                aria-label="Selected date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-mono text-[#18283F]"
              />
            </div>

            <div className="space-y-2.5">
              {dayBlocks.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#64748B]">
                  No scheduled blocks on {selectedDate}. Protect buffers before filling your day.
                </p>
              ) : (
                dayBlocks.map((b) => (
                  <div
                    key={b.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                      b.kind === "hard_deadline"
                        ? "border-[#EBD29D] bg-[#FFF4DE]"
                        : b.kind === "work_session"
                        ? "border-[#CBD9FC] bg-[#EAF0FF]"
                        : b.kind === "buffer" || b.kind === "commute"
                        ? "border-dashed border-[#CBD5E1] bg-[#F5F7FA]"
                        : "border-[#E2E8F0] bg-white"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {kindBadge(b.kind)}
                        <span className="text-sm font-semibold text-[#18283F]">{b.title}</span>
                      </div>
                      {b.location && <p className="text-xs text-[#5F6F84]">{b.location}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium tabular-nums text-[#18283F]">
                        {b.startTime}
                        {b.endTime !== b.startTime ? ` – ${b.endTime}` : ""}
                      </span>
                      <button
                        type="button"
                        aria-label={`Edit ${b.title}`}
                        onClick={() => {
                          setEditingBlockId(b.id);
                          setTitle(b.title);
                          setKind(b.kind);
                          setStartTime(b.startTime);
                          setEndTime(b.endTime);
                          setShowAdd(true);
                        }}
                        className="rounded p-1.5 text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Duplicate ${b.title}`}
                        onClick={() => actions.duplicateCalendarBlock(b.id)}
                        className="rounded p-1.5 text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${b.title}`}
                        onClick={() => actions.deleteCalendarBlock(b.id)}
                        className="rounded p-1.5 text-[#5F6F84] hover:bg-[#FBECEE] hover:text-[#9F3D45] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-sm font-semibold text-[#18283F]">Fits Open Windows (25m or less)</h2>
            <p className="text-xs text-[#5F6F84]">
              Tasks that fit naturally into brief gaps without breaking your protected buffers:
            </p>
            <div className="space-y-2">
              {shortFittingTasks.map((t) => (
                <div key={t.id} className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] p-2.5 text-xs">
                  <p className="font-medium text-[#18283F]">{t.title}</p>
                  <span className="font-mono text-[#64748B] tabular-nums">{t.estimatedMinutes} min</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#64748B] border-t border-[#E2E8F0] pt-2">
              Optional Google Calendar sync can be managed in{" "}
              <Link href="/settings/integrations" className="text-[#456DE5] hover:underline">
                Integrations
              </Link>
              ; local ANCHOR blocks always stay available.
            </p>
          </Card>
        </div>
      )}

      {view === "week" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {weekDates.map((date) => {
            const items = state.calendarBlocks.filter((b) => b.date === date);
            const tasksDue = state.tasks.filter((t) => t.dueDate === date);
            return (
              <Card key={date} className="p-3 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(date);
                    setView("day");
                  }}
                  className="text-xs font-mono font-semibold text-[#456DE5] hover:underline cursor-pointer"
                >
                  {date}
                </button>
                <div className="space-y-1.5">
                  {items.map((b) => (
                    <div key={b.id} className="rounded-md border border-[#E2E8F0] bg-[#F5F7FA] p-1.5 text-[11px]">
                      <span className="font-mono block text-[#64748B] tabular-nums">{b.startTime}</span>
                      <span className="font-medium text-[#18283F] line-clamp-2">{b.title}</span>
                    </div>
                  ))}
                  {tasksDue.map((t) => (
                    <div key={t.id} className="rounded-md border border-[#EBD29D] bg-[#FFF4DE] p-1.5 text-[11px] text-[#8F5A12]">
                      Due: {t.title}
                    </div>
                  ))}
                  {items.length === 0 && tasksDue.length === 0 && (
                    <p className="text-[11px] text-[#64748B]">Open day</p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {view === "agenda" && (
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-[#18283F]">Upcoming Agenda</h2>
          {state.calendarBlocks.length === 0 &&
          state.tasks.filter((t) => t.dueDate && t.status !== "completed" && t.status !== "archived").length === 0 ? (
            <p className="text-xs text-[#5F6F84] py-4">
              No calendar events or deadlines scheduled yet. Click Add Block to schedule an event or work block.
            </p>
          ) : (
            <div className="divide-y divide-[#EEF2F7]">
              {[...state.calendarBlocks]
                .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
                .map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-[#5F6F84] tabular-nums">{b.date} · {b.startTime}–{b.endTime}</span>
                      <span className="font-medium text-[#18283F]">{b.title}</span>
                    </div>
                    {kindBadge(b.kind)}
                  </div>
                ))}
              {state.tasks
                .filter((t) => t.dueDate && t.status !== "completed" && t.status !== "archived")
                .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
                .map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-[#8F5A12] tabular-nums">{t.dueDate}</span>
                      <Link href={`/tasks/${t.id}`} className="font-medium text-[#18283F] hover:text-[#456DE5]">
                        {t.title}
                      </Link>
                    </div>
                    <Badge tone="warm">Task Hard Deadline</Badge>
                  </div>
                ))}
            </div>
          )}
        </Card>
      )}

      {view === "month" && (
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-[#18283F]">
            {new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(
              new Date(`${selectedDate}T00:00:00`)
            )}{" "}
            — 28-Day Horizon
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
            {Array.from({ length: 28 }, (_, i) => {
              const d = new Date(`${state.todayDate}T00:00:00`);
              d.setDate(d.getDate() + i);
              const iso = d.toISOString().slice(0, 10);
              const count =
                state.calendarBlocks.filter((b) => b.date === iso).length +
                state.tasks.filter((t) => t.dueDate === iso).length;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    setSelectedDate(iso);
                    setView("day");
                  }}
                  className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    iso === selectedDate
                      ? "border-[#456DE5] bg-[#EAF0FF]"
                      : "border-[#E2E8F0] bg-[#F5F7FA] hover:bg-white"
                  }`}
                >
                  <span className="font-mono text-xs font-semibold text-[#18283F] block tabular-nums">
                    {iso.slice(5)}
                  </span>
                  <span className="text-[11px] text-[#5F6F84]">
                    {count > 0 ? `${count} item(s)` : "Open"}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
