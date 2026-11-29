"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Archive, ArrowLeft, Check, Copy, Pencil, Play, Plus, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import type { PriorityLevel } from "@/domain/models";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { TagPicker } from "@/components/ui/TagPicker";
import { PostponeDialog } from "@/components/tasks/PostponeDialog";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function TaskDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { state, actions, setActiveFocusTaskId } = useAnchor();

  const task = state.tasks.find((t) => t.id === params.id);
  const [newSubtask, setNewSubtask] = useState("");
  const [firstMoveDraft, setFirstMoveDraft] = useState(task?.firstMove ?? "");
  const [postponeOpen, setPostponeOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task?.title ?? "");
  const [editDesc, setEditDesc] = useState(task?.description ?? "");
  const [editPlanned, setEditPlanned] = useState(task?.plannedDate ?? "");
  const [editDue, setEditDue] = useState(task?.dueDate ?? "");
  const [editEst, setEditEst] = useState(task?.estimatedMinutes ?? 30);
  const [editPriority, setEditPriority] = useState<PriorityLevel>(task?.priority ?? "medium");
  const [editAreaId, setEditAreaId] = useState(task?.lifeAreaId ?? "area-personal");
  const [editTags, setEditTags] = useState<string[]>(task?.tags ?? []);

  if (!task) {
    return (
      <EmptyState
        title="Task not found"
        description="This task may have been deleted or moved."
        action={
          <Link href="/tasks">
            <Button variant="secondary" size="sm">
              Back to Tasks
            </Button>
          </Link>
        }
      />
    );
  }

  const area = state.lifeAreas.find((a) => a.id === task.lifeAreaId);
  const project = state.projects.find((p) => p.id === task.projectId);

  const startEdit = () => {
    setEditTitle(task.title);
    setEditDesc(task.description ?? "");
    setEditPlanned(task.plannedDate ?? "");
    setEditDue(task.dueDate ?? "");
    setEditEst(task.estimatedMinutes);
    setEditPriority(task.priority);
    setEditAreaId(task.lifeAreaId);
    setEditTags(task.tags);
    setEditing(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim()) return;
    actions.updateTask(
      task.id,
      {
        title: editTitle.trim(),
        description: editDesc.trim() || undefined,
        plannedDate: editPlanned || undefined,
        dueDate: editDue || undefined,
        estimatedMinutes: Math.max(5, editEst),
        priority: editPriority,
        lifeAreaId: editAreaId,
        tags: editTags,
      },
      "Edited commitment details"
    );
    setEditing(false);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/tasks" className="inline-flex items-center gap-1.5 text-sm text-[#44546A] hover:text-[#10213A]">
          <ArrowLeft className="h-4 w-4" /> Back to Tasks
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={startEdit}>
            <Pencil className="h-3.5 w-3.5" /> Edit
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const copy = actions.duplicateTask(task.id);
              if (copy) router.push(`/tasks/${copy.id}`);
            }}
          >
            <Copy className="h-3.5 w-3.5" /> Duplicate
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setActiveFocusTaskId(task.id);
              router.push("/focus");
            }}
          >
            <Play className="h-3.5 w-3.5" /> Start Focus
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setPostponeOpen(true)}>
            Move
          </Button>
          <Button
            variant={task.status === "completed" ? "secondary" : "primary"}
            size="sm"
            onClick={() => actions.toggleTaskComplete(task.id)}
          >
            <Check className="h-3.5 w-3.5" />
            {task.status === "completed" ? "Reopen" : "Complete"}
          </Button>
        </div>
      </div>

      {editing ? (
        <Card>
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <h2 className="text-sm font-semibold text-[#10213A]">Edit Task Details</h2>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-lg border border-[#D8D0C2] bg-[#FAF8F5] px-3 py-2 text-sm font-medium"
            />
            <textarea
              rows={2}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              placeholder="Notes or description..."
              className="w-full rounded-lg border border-[#D8D0C2] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
            <div className="grid gap-3 sm:grid-cols-4 text-xs">
              <div>
                <label htmlFor="ed-planned" className="block font-medium mb-1">Planned Date</label>
                <input
                  id="ed-planned"
                  type="date"
                  value={editPlanned}
                  onChange={(e) => setEditPlanned(e.target.value)}
                  className="w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-2 py-1.5"
                />
              </div>
              <div>
                <label htmlFor="ed-due" className="block font-medium mb-1">Hard Due Date</label>
                <input
                  id="ed-due"
                  type="date"
                  value={editDue}
                  onChange={(e) => setEditDue(e.target.value)}
                  className="w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-2 py-1.5"
                />
              </div>
              <div>
                <label htmlFor="ed-est" className="block font-medium mb-1">Minutes</label>
                <input
                  id="ed-est"
                  type="number"
                  min={5}
                  step={5}
                  value={editEst}
                  onChange={(e) => setEditEst(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-2 py-1.5 font-mono"
                />
              </div>
              <div>
                <label htmlFor="ed-area" className="block font-medium mb-1">Life Area</label>
                <select
                  id="ed-area"
                  value={editAreaId}
                  onChange={(e) => setEditAreaId(e.target.value)}
                  className="w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-2 py-1.5"
                >
                  {state.lifeAreas.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div>
                <label htmlFor="ed-prio" className="block font-medium mb-1">Priority</label>
                <select
                  id="ed-prio"
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value as PriorityLevel)}
                  className="w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-2 py-1.5"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>
            <div>
              <span className="block text-xs font-medium mb-1">Tags</span>
              <TagPicker selectedTags={editTags} onChange={setEditTags} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm">Save Changes</Button>
            </div>
          </form>
        </Card>
      ) : (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{task.itemType}</Badge>
            <Badge tone={task.status === "completed" ? "success" : task.status === "archived" ? "neutral" : "accent"}>
              {task.status}
            </Badge>
            {area && <Badge tone="neutral">{area.name}</Badge>}
            {task.dueDate && <Badge tone="warm">Hard Due: {task.dueDate}</Badge>}
            {task.tags.map((tag) => (
              <Badge key={tag} tone="accent">#{tag}</Badge>
            ))}
          </div>

          <h1 className="text-xl sm:text-2xl font-semibold text-[#10213A]">{task.title}</h1>
          {task.description && <p className="text-sm text-[#44546A]">{task.description}</p>}

          <div className="grid gap-3 sm:grid-cols-3 rounded-xl bg-[#FAF8F5] border border-[#E4DDD0] p-3 text-xs">
            <div>
              <span className="text-[#6E7B8B] block">Planned Work Date</span>
              <span className="font-mono font-medium text-[#10213A]">
                {task.plannedDate || "Unscheduled"}
              </span>
            </div>
            <div>
              <span className="text-[#6E7B8B] block">Estimated Duration</span>
              <span className="font-mono font-medium text-[#10213A]">{task.estimatedMinutes} min</span>
            </div>
            <div>
              <span className="text-[#6E7B8B] block">Linked Project</span>
              {project ? (
                <Link href={`/projects/${project.id}`} className="font-medium text-[#1B6B82] hover:underline">
                  {project.title}
                </Link>
              ) : (
                <span className="text-[#44546A]">Standalone</span>
              )}
            </div>
          </div>

          <div className="space-y-2 border-t border-[#E4DDD0] pt-4">
            <label htmlFor="detail-first-move" className="block text-xs font-semibold uppercase tracking-wider text-[#15576A]">
              First Move (Smallest Starting Step)
            </label>
            <div className="flex gap-2">
              <input
                id="detail-first-move"
                type="text"
                value={firstMoveDraft}
                onChange={(e) => setFirstMoveDraft(e.target.value)}
                placeholder="Write the exact 5-minute action..."
                className="flex-1 rounded-lg border border-[#D8D0C2] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => actions.updateTask(task.id, { firstMove: firstMoveDraft }, "Updated First Move")}
              >
                Save
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Subtasks & Split */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#10213A]">
            Subtasks ({task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length})
          </h2>
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              const res = await apiClient
                .post<{ suggestedSteps?: string[]; subtasks?: string[] }>("/api/ai/breakdown", {
                  taskId: task.id,
                  title: task.title,
                  estimatedMinutes: task.estimatedMinutes,
                })
                .catch(() => null);
              const steps = res?.suggestedSteps ?? res?.subtasks ?? [
                `Prepare workspace & open files for "${task.title}" (5m)`,
                "Draft core output section (20m)",
                "Review and finalize next action (10m)",
              ];
              actions.splitTaskIntoSubtasks(task.id, steps.slice(0, 5));
            }}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#456DE5]" />
            Generate Smaller Steps
          </Button>
        </div>

        <div className="space-y-2">
          {task.subtasks.map((sub) => (
            <label
              key={sub.id}
              className="flex items-center gap-2.5 rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-3 py-2 text-sm cursor-pointer"
            >
              <input
                type="checkbox"
                checked={sub.completed}
                onChange={() => actions.toggleSubtask(task.id, sub.id)}
                className="h-4 w-4 accent-[#1B6B82]"
              />
              <span className={sub.completed ? "line-through text-[#6E7B8B]" : "text-[#10213A]"}>
                {sub.title}
              </span>
            </label>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newSubtask.trim()) return;
            actions.splitTaskIntoSubtasks(task.id, [newSubtask]);
            setNewSubtask("");
          }}
          className="flex gap-2 pt-1"
        >
          <input
            type="text"
            value={newSubtask}
            onChange={(e) => setNewSubtask(e.target.value)}
            placeholder="Add a small subtask..."
            className="flex-1 rounded-lg border border-[#E4DDD0] bg-white px-3 py-1.5 text-sm"
          />
          <Button type="submit" variant="secondary" size="sm">
            <Plus className="h-3.5 w-3.5" /> Add
          </Button>
        </form>
      </Card>

      {/* Activity History, Archive/Restore & Safe Delete */}
      <Card className="space-y-3">
        <h2 className="text-sm font-semibold text-[#10213A]">Activity &amp; Provenance History</h2>
        <div className="space-y-1.5 text-xs text-[#44546A]">
          {task.history.length === 0 ? (
            <p className="text-[#6E7B8B]">No change events logged yet.</p>
          ) : (
            task.history.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-2 border-b border-[#F3EFE8] py-1.5">
                <span>{h.summary}</span>
                <span className="font-mono text-[11px] text-[#6E7B8B] shrink-0">
                  {h.timestamp.slice(0, 16).replace("T", " ")}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-[#E4DDD0] pt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {task.status === "archived" ? (
              <Button variant="secondary" size="sm" onClick={() => actions.restoreTask(task.id)}>
                <RotateCcw className="h-3.5 w-3.5" /> Restore Task
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => actions.archiveTask(task.id)}>
                <Archive className="h-3.5 w-3.5" /> Archive
              </Button>
            )}
          </div>

          {!confirmDelete ? (
            <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-3.5 w-3.5" /> Delete Permanently
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#A83B3B]">Confirm permanent removal?</span>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  actions.deleteTask(task.id);
                  router.push("/tasks");
                }}
              >
                Yes, Delete
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      </Card>

      {postponeOpen && (
        <PostponeDialog
          task={task}
          defaultNewDate={state.todayDate}
          onClose={() => setPostponeOpen(false)}
          onConfirm={(newDate, reason, note) => {
            actions.postponeTask(task.id, newDate, reason, note);
            setPostponeOpen(false);
          }}
        />
      )}
    </div>
  );
}
