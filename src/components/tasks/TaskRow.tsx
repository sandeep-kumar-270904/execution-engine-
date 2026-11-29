"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, Check, ChevronRight, Clock, Play } from "lucide-react";
import type { Task } from "@/domain/models";
import { Badge, Button } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";
import { PostponeDialog } from "./PostponeDialog";

export function TaskRow({ task, compact = false }: { task: Task; compact?: boolean }) {
  const router = useRouter();
  const { state, actions, setActiveFocusTaskId } = useAnchor();
  const [postponeOpen, setPostponeOpen] = useState(false);

  const area = state.lifeAreas.find((a) => a.id === task.lifeAreaId);
  const project = state.projects.find((p) => p.id === task.projectId);
  const isDone = task.status === "completed";

  const nextDay = new Date(`${state.todayDate}T00:00:00`);
  nextDay.setDate(nextDay.getDate() + 1);
  const tomorrowIso = nextDay.toISOString().slice(0, 10);

  return (
    <>
      <div
        className={`group rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-3 transition-colors hover:border-[#CBD5E1] ${
          isDone ? "opacity-65" : ""
        }`}
      >
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => actions.toggleTaskComplete(task.id)}
            aria-label={isDone ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`}
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
              isDone
                ? "border-[#27877D] bg-[#27877D] text-white"
                : "border-[#CBD5E1] bg-white hover:border-[#456DE5]"
            }`}
          >
            {isDone && <Check className="h-3.5 w-3.5" />}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/tasks/${task.id}`}
                className={`text-sm font-medium hover:text-[#456DE5] ${
                  isDone ? "line-through text-[#64748B]" : "text-[#18283F]"
                }`}
              >
                {task.title}
              </Link>
              {task.dueDate && (
                <Badge tone="warm">
                  Hard Due {task.dueDate}
                  {task.dueTime ? ` ${task.dueTime}` : ""}
                </Badge>
              )}
              {task.postponeCount >= 2 && !isDone && (
                <Badge tone="warm">Moved {task.postponeCount}x · Shrink?</Badge>
              )}
            </div>

            {!compact && task.firstMove && !isDone && (
              <p className="mt-1 text-xs text-[#5F6F84]">
                <span className="font-medium text-[#3659C5]">First move:</span> {task.firstMove}
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#5F6F84]">
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Clock className="h-3 w-3" />
                {task.estimatedMinutes}m
              </span>
              {task.plannedDate && (
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="h-3 w-3" />
                  Planned {task.plannedDate}
                </span>
              )}
              {area && <Badge tone="neutral">{area.name}</Badge>}
              {task.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="font-mono text-[11px] text-[#3659C5]">
                  #{tag}
                </span>
              ))}
              {project && (
                <Link href={`/projects/${project.id}`} className="hover:underline text-[#456DE5]">
                  {project.title}
                </Link>
              )}
              {task.provenance.dueDate === "extracted" && <Badge tone="accent">Extracted</Badge>}
            </div>
          </div>

          {task.status === "archived" ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => actions.restoreTask(task.id)}
            >
              Restore
            </Button>
          ) : !isDone && (
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setActiveFocusTaskId(task.id);
                  router.push("/focus");
                }}
                aria-label={`Start focus on ${task.title}`}
              >
                <Play className="h-3 w-3 text-[#456DE5]" />
                <span className="hidden sm:inline">Start</span>
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setPostponeOpen(true)}>
                Move
              </Button>
              <Link
                href={`/tasks/${task.id}`}
                aria-label={`Open ${task.title}`}
                className="rounded-lg p-2 text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F]"
              >
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {postponeOpen && (
        <PostponeDialog
          task={task}
          defaultNewDate={tomorrowIso}
          onClose={() => setPostponeOpen(false)}
          onConfirm={(newDate, reason, note) => {
            actions.postponeTask(task.id, newDate, reason, note);
            setPostponeOpen(false);
          }}
        />
      )}
    </>
  );
}
