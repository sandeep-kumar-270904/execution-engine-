"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpen, Plus } from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function LearningPage() {
  const { state, actions } = useAnchor();
  const [name, setName] = useState("");
  const [currentFocus, setCurrentFocus] = useState("");
  const [practiceMinutesThisWeek, setPracticeMinutesThisWeek] = useState(60);
  const [resourceLabel, setResourceLabel] = useState("");
  const [goalId, setGoalId] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    actions.addSkill({
      name: name.trim(),
      currentFocus: currentFocus.trim() || "Foundational deliberate practice",
      practiceMinutesThisWeek,
      resourceLabel: resourceLabel.trim() || "Personal reference",
      goalId: goalId || undefined,
    });
    setName("");
    setCurrentFocus("");
    setResourceLabel("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Learning &amp; Skills</h1>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Track real practice sessions, resources, and current focus — no arbitrary mastery scores.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/goals">
            <Button variant="secondary" size="sm">Goals &amp; Routines</Button>
          </Link>
          <Button variant="primary" size="sm" onClick={() => setShowAdd((v) => !v)}>
            <Plus className="h-4 w-4" /> Add Skill
          </Button>
        </div>
      </div>

      {showAdd && (
        <Card>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sk-name" className="block text-xs font-medium text-[#18283F] mb-1">Skill / Topic *</label>
              <input
                id="sk-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Distributed Systems Design"
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sk-focus" className="block text-xs font-medium text-[#18283F] mb-1">Current Focus</label>
              <input
                id="sk-focus"
                type="text"
                value={currentFocus}
                onChange={(e) => setCurrentFocus(e.target.value)}
                placeholder="e.g. Transactional outbox patterns"
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sk-mins" className="block text-xs font-medium text-[#18283F] mb-1">Weekly Practice Minutes</label>
              <input
                id="sk-mins"
                type="number"
                min={0}
                step={15}
                value={practiceMinutesThisWeek}
                onChange={(e) => setPracticeMinutesThisWeek(Number(e.target.value))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="sk-res" className="block text-xs font-medium text-[#18283F] mb-1">Primary Resource / Link</label>
              <input
                id="sk-res"
                type="text"
                value={resourceLabel}
                onChange={(e) => setResourceLabel(e.target.value)}
                placeholder="Book, course, or documentation reference"
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sk-goal" className="block text-xs font-medium text-[#18283F] mb-1">Linked Goal</label>
              <select
                id="sk-goal"
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm"
              >
                <option value="">None</option>
                {state.goals.map((g) => (
                  <option key={g.id} value={g.id}>{g.title}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button variant="primary" size="sm" type="submit">Save Skill</Button>
            </div>
          </form>
        </Card>
      )}

      {state.skills.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No skills tracked yet"
          description="Record topics you are deliberately practicing without gamified progress bars."
          action={<Button variant="primary" size="sm" onClick={() => setShowAdd(true)}>Add Skill</Button>}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {state.skills.map((s) => {
            const linkedGoal = state.goals.find((g) => g.id === s.goalId);
            return (
              <Card key={s.id} className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold text-[#18283F]">{s.name}</h2>
                  <Badge tone="neutral">{s.practiceMinutesThisWeek}m/week</Badge>
                </div>
                {s.currentFocus && <p className="text-xs text-[#5F6F84]">{s.currentFocus}</p>}
                <div className="flex flex-wrap gap-2 text-xs text-[#5F6F84] pt-1">
                  {s.resourceLabel && <Badge tone="info">{s.resourceLabel}</Badge>}
                  {linkedGoal && <Badge tone="accent">Goal: {linkedGoal.title}</Badge>}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
