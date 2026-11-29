"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, FolderKanban, Plus } from "lucide-react";
import { Badge, Button, Card, EmptyState, ProgressBar } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function ProjectsPage() {
  const { state, actions } = useAnchor();
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [purpose, setPurpose] = useState("");
  const [outcome, setOutcome] = useState("");
  const [areaId, setAreaId] = useState(state.lifeAreas[0]?.id ?? "area-career");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    actions.addProject({
      title: title.trim(),
      purpose: purpose.trim() || "Clarify purpose and next step.",
      desiredOutcome: outcome.trim() || "Deliverable defined",
      status: "active",
      lifeAreaId: areaId,
      lastWorkedAt: new Date().toISOString(),
      blockers: [],
      milestones: [],
      links: [],
      checkpoint: {
        whatWasDone: "Project initialized.",
        whereStopped: "Ready to define first milestone.",
        whatRemains: "Define next concrete action.",
        exactNextAction: "Spend 10 minutes outlining milestones.",
        updatedAt: new Date().toISOString(),
      },
    });
    setTitle("");
    setPurpose("");
    setOutcome("");
    setShowCreate(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Projects &amp; Checkpoints</h1>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Every project keeps its purpose, observable health signal, and a Future Me checkpoint so resuming takes seconds.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setShowCreate((v) => !v)}>
          <Plus className="h-4 w-4" /> New Project
        </Button>
      </div>

      {showCreate && (
        <Card>
          <form onSubmit={handleCreate} className="space-y-3">
            <h2 className="text-sm font-semibold text-[#18283F]">Create Project</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                aria-label="Project name"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Project name..."
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
              <select
                aria-label="Life area"
                value={areaId}
                onChange={(e) => setAreaId(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              >
                {state.lifeAreas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              aria-label="Project purpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Purpose (why this matters)..."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
            />
            <input
              type="text"
              aria-label="Desired outcome"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="Desired outcome..."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Create Project
              </Button>
            </div>
          </form>
        </Card>
      )}

      {state.projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No projects started yet"
          description="Use projects for multi-step outcomes with milestones, blockers, and Future Me checkpoints."
          action={
            <Button variant="primary" size="sm" onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4" /> New Project
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {state.projects.map((project) => {
            const area = state.lifeAreas.find((a) => a.id === project.lifeAreaId);
            const doneMilestones = project.milestones.filter((m) => m.completed).length;
            const totalMilestones = project.milestones.length;
            const hasNextAction = Boolean(
              project.nextActionTaskId &&
                state.tasks.some(
                  (t) => t.id === project.nextActionTaskId && t.status !== "completed"
                )
            );
            const isStalled = project.status === "stalled" || !hasNextAction;

            return (
              <Card key={project.id} className="flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FolderKanban className="h-4 w-4 text-[#456DE5]" />
                      {area && <Badge tone="neutral">{area.name}</Badge>}
                    </div>
                    <Badge tone={isStalled ? "warm" : "success"}>
                      {isStalled ? "Needs Attention / Stalled" : "On Track"}
                    </Badge>
                  </div>

                  <div>
                    <Link
                      href={`/projects/${project.id}`}
                      className="text-lg font-semibold text-[#18283F] hover:text-[#456DE5] transition-colors"
                    >
                      {project.title}
                    </Link>
                    <p className="mt-1 text-xs text-[#5F6F84]">{project.purpose}</p>
                  </div>

                  {totalMilestones > 0 && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-[#64748B]">
                        <span>Milestones</span>
                        <span className="font-mono tabular-nums">
                          {doneMilestones}/{totalMilestones}
                        </span>
                      </div>
                      <ProgressBar
                        value={doneMilestones}
                        max={totalMilestones}
                        tone={isStalled ? "warm" : "success"}
                      />
                    </div>
                  )}

                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3 text-xs space-y-1">
                    <p className="font-semibold text-[#3659C5]">Future Me Checkpoint</p>
                    <p className="text-[#5F6F84]">
                      <strong className="text-[#18283F]">Stopped at:</strong>{" "}
                      {project.checkpoint.whereStopped}
                    </p>
                    <p className="text-[#5F6F84]">
                      <strong className="text-[#18283F]">Next move:</strong>{" "}
                      {project.checkpoint.exactNextAction}
                    </p>
                  </div>

                  {isStalled && (
                    <div className="flex items-start gap-2 rounded-lg border border-[#EBD29D] bg-[#FFF4DE] px-3 py-2 text-xs text-[#8F5A12]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>
                        {!hasNextAction
                          ? "Health signal: No active next action task linked."
                          : `Last worked on ${project.lastWorkedAt.slice(0, 10)}.`}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs">
                  <span className="font-mono tabular-nums text-[#64748B]">
                    {project.targetDate ? `Target ${project.targetDate}` : "No target date"}
                  </span>
                  <Link
                    href={`/projects/${project.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#456DE5] hover:underline"
                  >
                    Open Command Center <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
