"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import type { EnergyLevel, ItemType, PriorityLevel, TaskStatus } from "@/domain/models";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { TagPicker } from "@/components/ui/TagPicker";
import { TaskRow } from "@/components/tasks/TaskRow";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function TasksPage() {
  const { state, actions } = useAnchor();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"active" | "today" | "upcoming" | "overdue" | TaskStatus>("active");
  const [areaFilter, setAreaFilter] = useState<string>("all");
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState("");
  const [itemType, setItemType] = useState<ItemType>("task");
  const [priority, setPriority] = useState<PriorityLevel>("medium");
  const [energy, setEnergy] = useState<EnergyLevel>("medium");
  const [lifeAreaId, setLifeAreaId] = useState(state.lifeAreas[0]?.id ?? "area-personal");
  const [plannedDate, setPlannedDate] = useState(state.todayDate);
  const [dueDate, setDueDate] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [firstMove, setFirstMove] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [savedNotice, setSavedNotice] = useState("");
  const [formError, setFormError] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.tasks.filter((t) => {
      const isClosed = t.status === "completed" || t.status === "cancelled" || t.status === "archived";
      if (statusFilter === "active") {
        if (isClosed) return false;
      } else if (statusFilter === "today") {
        if (isClosed || (t.plannedDate !== state.todayDate && t.dueDate !== state.todayDate)) return false;
      } else if (statusFilter === "upcoming") {
        if (isClosed || ((t.plannedDate ?? "") <= state.todayDate && (t.dueDate ?? "") <= state.todayDate)) return false;
      } else if (statusFilter === "overdue") {
        if (isClosed || !t.dueDate || t.dueDate >= state.todayDate) return false;
      } else if (t.status !== statusFilter) {
        return false;
      }
      if (areaFilter !== "all" && t.lifeAreaId !== areaFilter) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.tags.some((tag) => tag.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [state.tasks, state.todayDate, search, statusFilter, areaFilter]);

  const saveNewTask = (addAnother: boolean) => {
    if (!title.trim()) {
      setFormError("Please enter a clear title.");
      return;
    }
    setFormError("");
    const savedTitle = title.trim();
    actions.addTask({
      title: savedTitle,
      itemType,
      status: "planned",
      priority,
      energy,
      lifeAreaId,
      plannedDate: plannedDate || undefined,
      dueDate: dueDate || undefined,
      estimatedMinutes: Math.max(5, estimatedMinutes),
      tags: selectedTags,
      firstMove: firstMove.trim() || undefined,
      reminderOffsets: dueDate ? ["-1d", "-2h"] : [],
      subtasks: [],
      dependsOnIds: [],
      provenance: {
        title: "user_entered",
        dueDate: dueDate ? "user_entered" : undefined,
        plannedDate: plannedDate ? "user_entered" : undefined,
        estimatedMinutes: "user_entered",
      },
    });
    setTitle("");
    setDueDate("");
    setFirstMove("");
    setSelectedTags([]);
    if (addAnother) {
      setSavedNotice(`Saved "${savedTitle}". Ready for another.`);
      setTimeout(() => setSavedNotice(""), 3000);
    } else {
      setShowCreate(false);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    saveNewTask(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Tasks &amp; Commitments</h1>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Hard due dates and planned work sessions stay cleanly separated.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setShowCreate((v) => !v)}>
          <Plus className="h-4 w-4" />
          New Commitment
        </Button>
      </div>

      {showCreate && (
        <Card className="bg-white">
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#18283F]">Add Task or Commitment</h2>
              <Badge tone="neutral">Manual Entry (No AI Required)</Badge>
            </div>
            <div>
              <label htmlFor="new-task-title" className="block text-xs font-medium text-[#18283F] mb-1">
                Title *
              </label>
              <input
                id="new-task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Draft scholarship motivation statement"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
              {formError && <p className="mt-1 text-xs text-[#9F3D45]">{formError}</p>}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="new-task-type" className="block text-xs font-medium text-[#18283F] mb-1">
                  Item Type
                </label>
                <select
                  id="new-task-type"
                  value={itemType}
                  onChange={(e) => setItemType(e.target.value as ItemType)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#18283F]"
                >
                  <option value="task">Task</option>
                  <option value="deadline">Hard Deadline</option>
                  <option value="follow_up">Follow-Up</option>
                  <option value="routine">Routine</option>
                  <option value="opportunity">Opportunity</option>
                </select>
              </div>
              <div>
                <label htmlFor="new-task-area" className="block text-xs font-medium text-[#18283F] mb-1">
                  Life Area
                </label>
                <select
                  id="new-task-area"
                  value={lifeAreaId}
                  onChange={(e) => setLifeAreaId(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#18283F]"
                >
                  {state.lifeAreas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="new-task-est" className="block text-xs font-medium text-[#18283F] mb-1">
                  Estimated Minutes
                </label>
                <input
                  id="new-task-est"
                  type="number"
                  min={5}
                  step={5}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm font-mono tabular-nums text-[#18283F]"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="new-task-planned" className="block text-xs font-medium text-[#18283F] mb-1">
                  Planned Work Date
                </label>
                <input
                  id="new-task-planned"
                  type="date"
                  value={plannedDate}
                  onChange={(e) => setPlannedDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#18283F]"
                />
              </div>
              <div>
                <label htmlFor="new-task-due" className="block text-xs font-medium text-[#18283F] mb-1">
                  Hard Due Date (optional)
                </label>
                <input
                  id="new-task-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#18283F]"
                />
              </div>
              <div>
                <label htmlFor="new-task-priority" className="block text-xs font-medium text-[#18283F] mb-1">
                  Priority
                </label>
                <select
                  id="new-task-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#18283F]"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label htmlFor="new-task-energy" className="block text-xs font-medium text-[#18283F] mb-1">
                  Energy Needed
                </label>
                <select
                  id="new-task-energy"
                  value={energy}
                  onChange={(e) => setEnergy(e.target.value as EnergyLevel)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-sm text-[#18283F]"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="new-task-first-move" className="block text-xs font-medium text-[#18283F] mb-1">
                First Move (smallest starting step)
              </label>
              <input
                id="new-task-first-move"
                type="text"
                value={firstMove}
                onChange={(e) => setFirstMove(e.target.value)}
                placeholder="Optional 5-minute starter step..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-[#18283F] mb-1">Custom Tags</span>
              <TagPicker selectedTags={selectedTags} onChange={setSelectedTags} />
            </div>

            {savedNotice && <p className="text-xs font-medium text-[#27877D]">{savedNotice}</p>}

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => saveNewTask(true)}
              >
                Save &amp; Add Another
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Commitment
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
          <input
            type="text"
            aria-label="Filter tasks or tags"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tasks or tags..."
            className="w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "active" | "today" | "upcoming" | "overdue" | TaskStatus)}
          className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
        >
          <option value="active">All Active</option>
          <option value="today">Today</option>
          <option value="upcoming">Upcoming</option>
          <option value="overdue">Overdue</option>
          <option value="waiting">Waiting</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
        <select
          aria-label="Filter by life area"
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
          className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
        >
          <option value="all">All Life Areas</option>
          {state.lifeAreas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching tasks"
          description="Try clearing a filter or capture a new commitment."
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </div>
      )}
    </div>
  );
}
