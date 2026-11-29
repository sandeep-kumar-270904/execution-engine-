"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Archive, ArrowLeft, CheckCircle2, ExternalLink, Pencil, Plus, RefreshCw, RotateCcw, Trash2, X } from "lucide-react";
import { Badge, Button, Card, EmptyState, ProgressBar } from "@/components/ui/Primitives";
import { TaskRow } from "@/components/tasks/TaskRow";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { state, actions } = useAnchor();

  const project = state.projects.find((p) => p.id === params.id);
  const [whatDone, setWhatDone] = useState(project?.checkpoint.whatWasDone ?? "");
  const [whereStopped, setWhereStopped] = useState(project?.checkpoint.whereStopped ?? "");
  const [exactNext, setExactNext] = useState(project?.checkpoint.exactNextAction ?? "");
  const [reviveInput, setReviveInput] = useState(project?.checkpoint.exactNextAction ?? "");
  const [savedFlag, setSavedFlag] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(project?.title ?? "");
  const [editPurpose, setEditPurpose] = useState(project?.purpose ?? "");
  const [editOutcome, setEditOutcome] = useState(project?.desiredOutcome ?? "");
  const [editTarget, setEditTarget] = useState(project?.targetDate ?? "");
  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newBlocker, setNewBlocker] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!project) {
    return (
      <EmptyState
        title="Project not found"
        description="Return to Projects to view active initiatives."
        action={
          <Link href="/projects">
            <Button variant="secondary" size="sm">
              Back to Projects
            </Button>
          </Link>
        }
      />
    );
  }

  const linkedTasks = state.tasks.filter((t) => t.projectId === project.id);
  const doneMilestones = project.milestones.filter((m) => m.completed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/projects" className="inline-flex items-center gap-1.5 text-sm text-[#44546A] hover:text-[#10213A]">
          <ArrowLeft className="h-4 w-4" /> Back to Projects
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={project.status === "stalled" ? "warm" : project.status === "archived" ? "neutral" : "success"}>
            Status: {project.status}
          </Badge>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setEditTitle(project.title);
              setEditPurpose(project.purpose);
              setEditOutcome(project.desiredOutcome);
              setEditTarget(project.targetDate ?? "");
              setEditing((v) => !v);
            }}
          >
            <Pencil className="h-3.5 w-3.5" /> Edit
          </Button>
          {project.status === "archived" ? (
            <Button size="sm" variant="secondary" onClick={() => actions.restoreProject(project.id)}>
              <RotateCcw className="h-3.5 w-3.5" /> Restore
            </Button>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => actions.archiveProject(project.id)}>
              <Archive className="h-3.5 w-3.5" /> Archive
            </Button>
          )}
        </div>
      </div>

      {editing ? (
        <Card>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editTitle.trim()) return;
              actions.updateProject(project.id, {
                title: editTitle.trim(),
                purpose: editPurpose.trim(),
                desiredOutcome: editOutcome.trim(),
                targetDate: editTarget || undefined,
              });
              setEditing(false);
            }}
            className="space-y-3"
          >
            <h2 className="text-sm font-semibold text-[#10213A]">Edit Project</h2>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-lg border border-[#D8D0C2] bg-[#FAF8F5] px-3 py-2 text-sm font-medium"
            />
            <input
              type="text"
              value={editPurpose}
              onChange={(e) => setEditPurpose(e.target.value)}
              placeholder="Purpose"
              className="w-full rounded-lg border border-[#D8D0C2] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={editOutcome}
                onChange={(e) => setEditOutcome(e.target.value)}
                placeholder="Desired outcome"
                className="rounded-lg border border-[#D8D0C2] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={editTarget}
                onChange={(e) => setEditTarget(e.target.value)}
                className="rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
              <Button type="submit" size="sm" variant="primary">Save Project</Button>
            </div>
          </form>
        </Card>
      ) : (
        <Card className="space-y-3">
          <h1 className="text-2xl font-semibold text-[#10213A]">{project.title}</h1>
          <p className="text-sm text-[#44546A]">{project.purpose}</p>
          <div className="rounded-xl bg-[#FAF8F5] border border-[#E4DDD0] p-3 text-xs">
            <strong className="text-[#10213A]">Desired Outcome:</strong>{" "}
            <span className="text-[#44546A]">{project.desiredOutcome}</span>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {project.blockers.map((b, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#EBD2B3] bg-[#FDF3E7] px-2.5 py-1 text-xs text-[#6E3D0B]"
                >
                  Blocker: {b}
                  <button
                    type="button"
                    aria-label="Remove blocker"
                    onClick={() => actions.removeProjectBlocker(project.id, idx)}
                    className="hover:text-[#A83B3B] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newBlocker.trim()) return;
                actions.addProjectBlocker(project.id, newBlocker);
                setNewBlocker("");
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newBlocker}
                onChange={(e) => setNewBlocker(e.target.value)}
                placeholder="Log a blocker (optional)..."
                className="flex-1 rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-2.5 py-1.5 text-xs"
              />
              <Button type="submit" size="sm" variant="secondary">
                <Plus className="h-3 w-3" /> Blocker
              </Button>
            </form>
          </div>
        </Card>
      )}

      {/* Revival Flow for Stalled Projects */}
      {project.status === "stalled" && (
        <Card className="border-[#EBD2B3] bg-[#FDF3E7]/60 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#6E3D0B]">
            <RefreshCw className="h-4 w-4" />
            Project Revival Flow (Stalled since {project.lastWorkedAt.slice(0, 10)})
          </div>
          <p className="text-xs text-[#6E3D0B]">
            Revive without guilt: confirm one concrete 15–20 minute next action to put back on Today.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={reviveInput}
              onChange={(e) => setReviveInput(e.target.value)}
              className="flex-1 rounded-lg border border-[#EBD2B3] bg-white px-3 py-2 text-sm"
            />
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (!reviveInput.trim()) return;
                actions.reviveProject(project.id, reviveInput.trim());
              }}
            >
              Revive &amp; Add Next Action
            </Button>
          </div>
        </Card>
      )}

      {/* Future Me Checkpoint */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#10213A]">Future Me Checkpoint</h2>
            <p className="text-xs text-[#44546A]">
              Leave a crystal-clear handoff so returning takes 10 seconds instead of 20 minutes.
            </p>
          </div>
          {savedFlag && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2B6E4F]">
              <CheckCircle2 className="h-4 w-4" /> Checkpoint Saved
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="cp-done" className="block text-xs font-medium text-[#10213A] mb-1">
              What was done
            </label>
            <textarea
              id="cp-done"
              rows={2}
              value={whatDone}
              onChange={(e) => setWhatDone(e.target.value)}
              className="w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cp-stopped" className="block text-xs font-medium text-[#10213A] mb-1">
              Where work stopped
            </label>
            <textarea
              id="cp-stopped"
              rows={2}
              value={whereStopped}
              onChange={(e) => setWhereStopped(e.target.value)}
              className="w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label htmlFor="cp-next" className="block text-xs font-medium text-[#10213A] mb-1">
            Exact Next Action
          </label>
          <input
            id="cp-next"
            type="text"
            value={exactNext}
            onChange={(e) => setExactNext(e.target.value)}
            className="w-full rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] px-3 py-2 text-sm"
          />
        </div>
        <div className="flex justify-end">
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              actions.updateProjectCheckpoint(project.id, {
                whatWasDone: whatDone,
                whereStopped,
                exactNextAction: exactNext,
              });
              setSavedFlag(true);
              setTimeout(() => setSavedFlag(false), 3000);
            }}
          >
            Update Future Me Checkpoint
          </Button>
        </div>
      </Card>

      {/* Milestones & Tasks */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-[#10213A]">Milestones</h2>
          {project.milestones.length > 0 && (
            <ProgressBar value={doneMilestones} max={project.milestones.length} tone="success" />
          )}
          <div className="space-y-2 pt-1">
            {project.milestones.map((m) => (
              <label
                key={m.id}
                className="flex items-start gap-2.5 rounded-lg border border-[#E4DDD0] bg-[#FAF8F5] p-2.5 text-xs cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={m.completed}
                  onChange={() => actions.toggleProjectMilestone(project.id, m.id)}
                  className="mt-0.5 h-4 w-4 accent-[#2B6E4F]"
                />
                <div>
                  <p className={m.completed ? "line-through text-[#6E7B8B]" : "font-medium text-[#10213A]"}>
                    {m.title}
                  </p>
                  {m.targetDate && <span className="font-mono text-[11px] text-[#6E7B8B]">{m.targetDate}</span>}
                </div>
              </label>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newMilestoneTitle.trim()) return;
              actions.addProjectMilestone(project.id, newMilestoneTitle);
              setNewMilestoneTitle("");
            }}
            className="flex gap-1.5 pt-1"
          >
            <input
              type="text"
              value={newMilestoneTitle}
              onChange={(e) => setNewMilestoneTitle(e.target.value)}
              placeholder="Add milestone..."
              className="flex-1 rounded-lg border border-[#E4DDD0] bg-white px-2.5 py-1.5 text-xs"
            />
            <Button type="submit" size="sm" variant="secondary">
              <Plus className="h-3 w-3" />
            </Button>
          </form>

          {project.links.length > 0 && (
            <div className="border-t border-[#E4DDD0] pt-3 space-y-1.5">
              <p className="text-xs font-semibold text-[#10213A]">Links &amp; References</p>
              {project.links.map((l, idx) => (
                <a
                  key={idx}
                  href={l.url}
                  target={l.url.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs text-[#1B6B82] hover:underline"
                >
                  <ExternalLink className="h-3 w-3" /> {l.label}
                </a>
              ))}
            </div>
          )}
        </Card>

        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-sm font-semibold text-[#10213A]">Linked Tasks ({linkedTasks.length})</h2>
          {linkedTasks.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}

          <div className="border-t border-[#E4DDD0] pt-4 flex justify-end">
            {!confirmDelete ? (
              <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="h-3.5 w-3.5" /> Delete Project
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#A83B3B]">Delete permanently?</span>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    actions.deleteProject(project.id);
                    router.push("/projects");
                  }}
                >
                  Confirm Delete
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
