"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Pencil, Plus, Sparkles, Target, Trash2 } from "lucide-react";
import type { Goal } from "@/domain/models";
import { Badge, Button, Card, EmptyState, ProgressBar, SectionHeader } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function GoalsPage() {
  const { state, actions } = useAnchor();

  const [showAddGoal, setShowAddGoal] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalHorizon, setGoalHorizon] = useState<Goal["horizon"]>("quarter");
  const [goalAreaId, setGoalAreaId] = useState(state.lifeAreas[0]?.id ?? "area-career");
  const [goalWhy, setGoalWhy] = useState("");
  const [goalProgress, setGoalProgress] = useState(0);

  const [showAddRoutine, setShowAddRoutine] = useState(false);
  const [routineTitle, setRoutineTitle] = useState("");
  const [routineCue, setRoutineCue] = useState("");
  const [routineMins, setRoutineMins] = useState(15);

  const [showAddSkill, setShowAddSkill] = useState(false);
  const [skillName, setSkillName] = useState("");
  const [skillFocus, setSkillFocus] = useState("");

  const resetGoalForm = () => {
    setEditingGoalId(null);
    setGoalTitle("");
    setGoalWhy("");
    setGoalProgress(0);
    setShowAddGoal(false);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    if (editingGoalId) {
      actions.updateGoal(editingGoalId, {
        title: goalTitle.trim(),
        horizon: goalHorizon,
        lifeAreaId: goalAreaId,
        whyItMatters: goalWhy.trim() || "Personal direction.",
        progressPercent: goalProgress,
      });
    } else {
      actions.addGoal({
        title: goalTitle.trim(),
        horizon: goalHorizon,
        lifeAreaId: goalAreaId,
        whyItMatters: goalWhy.trim() || "Personal direction.",
        linkedProjectIds: [],
        progressPercent: goalProgress,
      });
    }
    resetGoalForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Goals, Skills &amp; Routines</h1>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Connect daily actions and routines to longer-term direction — without punitive streak counters.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/learning">
            <Button variant="secondary" size="sm">Learning Log</Button>
          </Link>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              if (showAddGoal) resetGoalForm();
              else setShowAddGoal(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add Goal
          </Button>
        </div>
      </div>

      {showAddGoal && (
        <Card>
          <form onSubmit={handleSaveGoal} className="space-y-3">
            <h2 className="text-sm font-semibold text-[#18283F]">
              {editingGoalId ? "Edit Goal" : "Create Long-Term Goal"}
            </h2>
            <div>
              <label htmlFor="goal-title-input" className="block text-xs font-medium text-[#18283F] mb-1">
                Outcome *
              </label>
              <input
                id="goal-title-input"
                type="text"
                required
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="What outcome are you building toward?"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="goal-horizon-select" className="block text-xs font-medium text-[#18283F] mb-1">
                  Horizon
                </label>
                <select
                  id="goal-horizon-select"
                  value={goalHorizon}
                  onChange={(e) => setGoalHorizon(e.target.value as Goal["horizon"])}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                >
                  <option value="quarter">Quarter</option>
                  <option value="year">Year</option>
                  <option value="long_term">Long Term</option>
                </select>
              </div>
              <div>
                <label htmlFor="goal-area-select" className="block text-xs font-medium text-[#18283F] mb-1">
                  Life Area
                </label>
                <select
                  id="goal-area-select"
                  value={goalAreaId}
                  onChange={(e) => setGoalAreaId(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                >
                  {state.lifeAreas.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="goal-progress-input" className="block text-xs font-medium text-[#18283F] mb-1">
                  Progress %
                </label>
                <input
                  id="goal-progress-input"
                  type="number"
                  min={0}
                  max={100}
                  value={goalProgress}
                  onChange={(e) => setGoalProgress(Number(e.target.value))}
                  placeholder="0–100"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-mono tabular-nums text-[#18283F]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="goal-why-input" className="block text-xs font-medium text-[#18283F] mb-1">
                Why it matters
              </label>
              <input
                id="goal-why-input"
                type="text"
                value={goalWhy}
                onChange={(e) => setGoalWhy(e.target.value)}
                placeholder="Optional note on why this direction matters..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button size="sm" variant="secondary" onClick={resetGoalForm}>Cancel</Button>
              <Button type="submit" size="sm" variant="primary">
                {editingGoalId ? "Save Changes" : "Save Goal"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Goal Connection Map */}
      <section className="space-y-3">
        <SectionHeader
          title="Goal Connection Map"
          subtitle="Explicit alignment between life areas, active projects, and outcomes."
        />
        {state.goals.length === 0 ? (
          <EmptyState
            icon={<Target className="h-5 w-5" />}
            title="No active goals defined yet"
            description="Create a realistic quarter or year goal to connect projects and daily work to larger outcomes."
            action={
              <Button size="sm" variant="primary" onClick={() => setShowAddGoal(true)}>
                <Plus className="h-4 w-4" /> Add Goal
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {state.goals.map((goal) => {
              const area = state.lifeAreas.find((a) => a.id === goal.lifeAreaId);
              const linkedProjects = state.projects.filter((p) =>
                goal.linkedProjectIds.includes(p.id)
              );
              return (
                <Card key={goal.id} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Target className="h-4 w-4 text-[#456DE5]" />
                      <Badge tone="neutral">{goal.horizon.replace("_", " ")}</Badge>
                      {area && <Badge tone="accent">{area.name}</Badge>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#18283F]">
                        {goal.progressPercent}%
                      </span>
                      <button
                        type="button"
                        aria-label={`Edit ${goal.title}`}
                        onClick={() => {
                          setEditingGoalId(goal.id);
                          setGoalTitle(goal.title);
                          setGoalHorizon(goal.horizon);
                          setGoalAreaId(goal.lifeAreaId);
                          setGoalWhy(goal.whyItMatters);
                          setGoalProgress(goal.progressPercent);
                          setShowAddGoal(true);
                        }}
                        className="rounded-md p-1.5 text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${goal.title}`}
                        onClick={() => actions.deleteGoal(goal.id)}
                        className="rounded-md p-1.5 text-[#5F6F84] hover:bg-[#FBECEE] hover:text-[#9F3D45] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <h2 className="text-base font-semibold text-[#18283F]">{goal.title}</h2>
                  <p className="text-xs text-[#5F6F84]">{goal.whyItMatters}</p>
                  <ProgressBar value={goal.progressPercent} tone="accent" />
                  {linkedProjects.length > 0 && (
                    <div className="border-t border-[#E2E8F0] pt-2.5 text-xs">
                      <span className="font-medium text-[#64748B] block mb-1.5">
                        Connected Projects:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {linkedProjects.map((p) => (
                          <Link
                            key={p.id}
                            href={`/projects/${p.id}`}
                            className="rounded-lg border border-[#E2E8F0] bg-[#EEF2F7] px-2.5 py-1 font-medium text-[#456DE5] hover:bg-[#EAF0FF] hover:text-[#3659C5] transition-colors"
                          >
                            {p.title}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Skills & Routines */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <SectionHeader
            title="Anchor-Linked Routines"
            subtitle="Flexible routines tied to reliable daily cues — missed days pause without guilt."
            action={
              <Button size="sm" variant="secondary" onClick={() => setShowAddRoutine((v) => !v)}>
                <Plus className="h-3.5 w-3.5" /> Add Routine
              </Button>
            }
          />
          {showAddRoutine && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!routineTitle.trim()) return;
                actions.addRoutine({
                  title: routineTitle.trim(),
                  anchorCue: routineCue.trim() || "Connect to a reliable daily cue.",
                  cadence: "Daily",
                  estimatedMinutes: routineMins,
                  completedToday: false,
                  lifeAreaId: state.lifeAreas[0]?.id ?? "area-personal",
                });
                setRoutineTitle("");
                setRoutineCue("");
                setShowAddRoutine(false);
              }}
              className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#EEF2F7] p-3"
            >
              <input
                type="text"
                aria-label="Routine title"
                value={routineTitle}
                onChange={(e) => setRoutineTitle(e.target.value)}
                placeholder="Routine title..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#18283F]"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="Routine anchor cue"
                  value={routineCue}
                  onChange={(e) => setRoutineCue(e.target.value)}
                  placeholder="When/after cue..."
                  className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#18283F]"
                />
                <input
                  type="number"
                  aria-label="Estimated minutes"
                  min={5}
                  value={routineMins}
                  onChange={(e) => setRoutineMins(Number(e.target.value))}
                  className="w-16 rounded-lg border border-[#CBD5E1] bg-white px-2 py-1.5 text-xs font-mono tabular-nums text-[#18283F]"
                />
                <Button type="submit" size="sm" variant="primary">Save</Button>
              </div>
            </form>
          )}
          <div className="space-y-2.5">
            {state.routines.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F5F7FA] px-4 py-6 text-center text-xs text-[#5F6F84]">
                No anchor routines added yet. Add one lightweight routine tied to an existing habit.
              </p>
            ) : (
              state.routines.map((r) => (
                <div
                  key={r.id}
                  className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3"
                >
                  <button
                    type="button"
                    onClick={() => actions.toggleRoutineToday(r.id)}
                    aria-label={`Toggle ${r.title}`}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                      r.completedToday
                        ? "border-[#27877D] bg-[#27877D] text-white"
                        : "border-[#CBD5E1] bg-white hover:border-[#456DE5]"
                    }`}
                  >
                    {r.completedToday && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          r.completedToday ? "line-through text-[#64748B]" : "text-[#18283F]"
                        }`}
                      >
                        {r.title}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs tabular-nums text-[#64748B]">
                          {r.cadence} · {r.estimatedMinutes}m
                        </span>
                        <button
                          type="button"
                          aria-label={`Delete ${r.title}`}
                          onClick={() => actions.deleteRoutine(r.id)}
                          className="rounded p-1 text-[#64748B] hover:bg-[#FBECEE] hover:text-[#9F3D45] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#5F6F84] mt-0.5">{r.anchorCue}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="space-y-3">
          <SectionHeader
            title="Skills &amp; Practice Log"
            subtitle="Observable weekly practice without gamified fluff."
            action={
              <Button size="sm" variant="secondary" onClick={() => setShowAddSkill((v) => !v)}>
                <Plus className="h-3.5 w-3.5" /> Add Skill
              </Button>
            }
          />
          {showAddSkill && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!skillName.trim()) return;
                actions.addSkill({
                  name: skillName.trim(),
                  currentFocus: skillFocus.trim() || "Consistent weekly practice",
                  practiceMinutesThisWeek: 0,
                  resourceLabel: "Self-directed",
                });
                setSkillName("");
                setSkillFocus("");
                setShowAddSkill(false);
              }}
              className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#EEF2F7] p-3"
            >
              <input
                type="text"
                aria-label="Skill name"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="Skill name..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#18283F]"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="Current skill focus"
                  value={skillFocus}
                  onChange={(e) => setSkillFocus(e.target.value)}
                  placeholder="Current focus..."
                  className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#18283F]"
                />
                <Button type="submit" size="sm" variant="primary">Save</Button>
              </div>
            </form>
          )}
          <div className="space-y-2.5">
            {state.skills.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F5F7FA] px-4 py-6 text-center space-y-2">
                <Sparkles className="mx-auto h-4 w-4 text-[#456DE5]" />
                <p className="text-xs text-[#5F6F84]">
                  No skills tracked yet. Add a skill here or log practice in{" "}
                  <Link href="/learning" className="text-[#456DE5] hover:underline font-medium">
                    Learning &amp; Skills
                  </Link>
                  .
                </p>
              </div>
            ) : (
              state.skills.map((s) => (
                <div key={s.id} className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#18283F]">{s.name}</span>
                    <Badge tone="accent">{s.practiceMinutesThisWeek}m this week</Badge>
                  </div>
                  <p className="text-xs text-[#5F6F84]">{s.currentFocus}</p>
                  <p className="text-[11px] text-[#64748B]">Resource: {s.resourceLabel}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
