"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, Pause, Play, Plus, RotateCcw, Sparkles } from "lucide-react";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function FocusPage() {
  const { state, actions, activeFocusTaskId, setActiveFocusTaskId } = useAnchor();

  const activeTasks = state.tasks.filter(
    (t) => t.status !== "completed" && t.status !== "cancelled" && t.status !== "archived"
  );
  const selectedTask =
    activeTasks.find((t) => t.id === activeFocusTaskId) ?? activeTasks[0] ?? null;
  const linkedProject = state.projects.find((p) => p.id === selectedTask?.projectId);

  const [plannedMinutes, setPlannedMinutes] = useState<number>(10);
  const [secondsLeft, setSecondsLeft] = useState<number>(10 * 60);
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [intention, setIntention] = useState(
    selectedTask?.firstMove || "Make one concrete forward move without perfecting everything."
  );
  const [distractionInput, setDistractionInput] = useState("");
  const [parkedList, setParkedList] = useState<string[]>([]);
  const [completionNote, setCompletionNote] = useState("");
  const [sessionSaved, setSessionSaved] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const setDuration = (mins: number) => {
    setRunning(false);
    setPlannedMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handleFinishSession = () => {
    setRunning(false);
    const elapsed = Math.max(60, plannedMinutes * 60 - secondsLeft);
    const endIso = new Date().toISOString();
    actions.logFocusSession({
      taskId: selectedTask?.id,
      taskTitle: selectedTask?.title ?? "Unlinked Focus Session",
      intention,
      plannedMinutes,
      elapsedSeconds: elapsed,
      startedAt: startedAt ?? endIso,
      endedAt: endIso,
      completionNote: completionNote.trim() || "Session wrapped calmly.",
      parkedDistractions: parkedList,
    });
    if (linkedProject && completionNote.trim()) {
      actions.updateProjectCheckpoint(linkedProject.id, {
        whereStopped: completionNote.trim(),
      });
    }
    setStartedAt(null);
    setParkedList([]);
    setCompletionNote("");
    setSessionSaved(true);
    setTimeout(() => setSessionSaved(false), 4000);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Focus &amp; First Move</h1>
          <Badge tone="accent">ACT → REMEMBER</Badge>
        </div>
        <p className="text-sm text-[#5F6F84] mt-1">
          Make starting effortless. Park distractions safely and leave a checkpoint when you stop.
        </p>
      </div>

      {sessionSaved && (
        <div
          role="status"
          className="rounded-xl border border-[#BFE2DB] bg-[#E7F4F1] px-4 py-3 text-sm font-medium text-[#19564F] flex items-center gap-2"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Session saved! Any parked distractions were added to Inbox and your checkpoint was preserved.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Timer & First Move */}
        <Card className="lg:col-span-2 space-y-5">
          <div>
            <label htmlFor="focus-task-select" className="block text-xs font-medium text-[#5F6F84] mb-1">
              Active Commitment
            </label>
            <select
              id="focus-task-select"
              value={selectedTask?.id ?? ""}
              onChange={(e) => {
                setActiveFocusTaskId(e.target.value);
                const next = activeTasks.find((t) => t.id === e.target.value);
                if (next?.firstMove) setIntention(next.firstMove);
              }}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#18283F]"
            >
              {activeTasks.length === 0 ? (
                <option value="">Unlinked Focus Session</option>
              ) : (
                activeTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.estimatedMinutes}m)
                  </option>
                ))
              )}
            </select>
          </div>

          {linkedProject && (
            <div className="rounded-xl border border-[#CBD9FC] bg-[#EAF0FF]/65 p-3 text-xs space-y-1">
              <span className="font-semibold text-[#3659C5] block">
                Resume Where I Left ({linkedProject.title})
              </span>
              <p className="text-[#18283F]">{linkedProject.checkpoint.whereStopped}</p>
            </div>
          )}

          <div>
            <label htmlFor="focus-intention" className="block text-xs font-medium text-[#18283F] mb-1">
              First Move / Session Intention
            </label>
            <input
              id="focus-intention"
              type="text"
              value={intention}
              onChange={(e) => setIntention(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
            />
          </div>

          {/* Flexible Duration Presets */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#EEF2F7] p-6 text-center space-y-4">
            <div className="flex flex-wrap justify-center gap-2">
              {[
                { label: "5m Starter", mins: 5 },
                { label: "10m Starter", mins: 10 },
                { label: "20m Block", mins: 20 },
                { label: "45m Deep", mins: 45 },
              ].map((preset) => (
                <button
                  key={preset.mins}
                  type="button"
                  onClick={() => setDuration(preset.mins)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    plannedMinutes === preset.mins
                      ? "bg-[#18283F] text-white"
                      : "bg-white border border-[#E2E8F0] text-[#5F6F84] hover:text-[#18283F]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="font-mono text-5xl font-semibold tracking-tight tabular-nums text-[#18283F]" aria-live="polite">
              {formatTimer(secondsLeft)}
            </div>

            <div className="flex flex-wrap justify-center gap-2.5">
              <Button
                variant="primary"
                onClick={() => {
                  if (!running && !startedAt) {
                    setStartedAt(new Date().toISOString());
                  }
                  setRunning((r) => !r);
                }}
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? "Pause" : "Start Session"}
              </Button>
              <Button variant="secondary" onClick={() => setDuration(plannedMinutes)}>
                <RotateCcw className="h-4 w-4" /> Reset
              </Button>
              <Button variant="warm" onClick={handleFinishSession}>
                Finish &amp; Save Checkpoint
              </Button>
            </div>
          </div>

          <div>
            <label htmlFor="focus-completion-note" className="block text-xs font-medium text-[#18283F] mb-1">
              Completion / Handoff Note (where did you stop?)
            </label>
            <input
              id="focus-completion-note"
              type="text"
              value={completionNote}
              onChange={(e) => setCompletionNote(e.target.value)}
              placeholder="e.g. Added diagrams to Section 3; Section 4 recovery paragraph remains."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
            />
          </div>
        </Card>

        {/* Distraction Parking Lot */}
        <div className="space-y-4">
          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#456DE5]" />
              <h2 className="text-sm font-semibold text-[#18283F]">Distraction Parking Lot</h2>
            </div>
            <p className="text-xs text-[#5F6F84]">
              Unrelated thought? Park it here without switching tabs. It goes straight to Inbox when you finish.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!distractionInput.trim()) return;
                setParkedList((prev) => [distractionInput.trim(), ...prev]);
                setDistractionInput("");
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                aria-label="Park a distraction thought"
                value={distractionInput}
                onChange={(e) => setDistractionInput(e.target.value)}
                placeholder="Park a thought..."
                className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#18283F] placeholder:text-[#64748B]"
              />
              <Button type="submit" variant="secondary" size="sm" aria-label="Add parked distraction">
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </form>

            {parkedList.length > 0 && (
              <ul className="space-y-1.5 text-xs">
                {parkedList.map((item, idx) => (
                  <li key={idx} className="rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] px-2.5 py-1.5 text-[#18283F]">
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="space-y-2.5">
            <SectionHeader title="Recent Sessions" />
            {state.focusSessions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F5F7FA] p-3 text-center text-xs text-[#5F6F84] space-y-1">
                <Clock className="mx-auto h-4 w-4 text-[#64748B]" />
                <p>No sessions logged yet.</p>
              </div>
            ) : (
              state.focusSessions.slice(0, 3).map((s) => (
                <div key={s.id} className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FA] p-2.5 text-xs">
                  <p className="font-medium text-[#18283F] truncate">{s.taskTitle}</p>
                  <p className="font-mono text-[11px] tabular-nums text-[#64748B]">
                    {Math.round(s.elapsedSeconds / 60)}m logged
                  </p>
                  {s.completionNote && <p className="text-[#5F6F84] mt-0.5">{s.completionNote}</p>}
                </div>
              ))
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
