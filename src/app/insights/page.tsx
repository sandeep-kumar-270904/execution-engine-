"use client";

import React from "react";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { Badge, Button, Card, EmptyState, SectionHeader } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function InsightsPage() {
  const { state } = useAnchor();

  const completed = state.tasks.filter((t) => t.status === "completed");
  const postponed = state.tasks.filter((t) => t.postponeCount > 0 && t.status !== "completed" && t.status !== "archived");
  const deadlinesApproaching = state.tasks.filter(
    (t) => t.dueDate && t.status !== "completed" && t.status !== "archived"
  );
  const focusMinutes = Math.round(
    state.focusSessions.reduce((acc, s) => acc + s.elapsedSeconds, 0) / 60
  );
  const stalledProjects = state.projects.filter((p) => p.status === "stalled");

  const hasEnoughData = state.tasks.length > 0 || state.focusSessions.length > 0 || state.projects.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Execution Insights</h1>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Direct, traceable counts from your saved workspace records — zero synthetic scores.
          </p>
        </div>
        <Link href="/reviews">
          <Button variant="secondary" size="sm">Open Reviews</Button>
        </Link>
      </div>

      {!hasEnoughData ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="Not enough data yet"
          description="Add tasks, log focus sessions, or track projects to surface factual execution patterns here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="space-y-1">
            <p className="text-xs font-medium text-[#5F6F84]">Completed Tasks</p>
            <p className="text-2xl font-semibold text-[#27877D] tabular-nums">{completed.length}</p>
            <p className="text-[11px] text-[#5F6F84]">Out of {state.tasks.length} total tasks</p>
          </Card>

          <Card className="space-y-1">
            <p className="text-xs font-medium text-[#5F6F84]">Moved / Postponed</p>
            <p className="text-2xl font-semibold text-[#8F5A12] tabular-nums">{postponed.length}</p>
            <p className="text-[11px] text-[#5F6F84]">Active tasks moved at least once</p>
          </Card>

          <Card className="space-y-1">
            <p className="text-xs font-medium text-[#5F6F84]">Recorded Focus Time</p>
            <p className="text-2xl font-semibold text-[#456DE5] tabular-nums">{focusMinutes}m</p>
            <p className="text-[11px] text-[#5F6F84]">Across {state.focusSessions.length} session(s)</p>
          </Card>

          <Card className="space-y-1">
            <p className="text-xs font-medium text-[#5F6F84]">Notification Attempts</p>
            <p className="text-2xl font-semibold text-[#18283F] tabular-nums">{state.deliveryAttempts.length}</p>
            <p className="text-[11px] text-[#5F6F84]">Logged dispatches &amp; skips</p>
          </Card>
        </div>
      )}

      {postponed.length > 0 && (
        <Card className="space-y-3">
          <SectionHeader
            title="Repeatedly Deferred Work"
            subtitle="Inspect these items to split, delegate, or remove friction"
          />
          <div className="divide-y divide-[#EEF2F7]">
            {postponed.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <Link href={`/tasks/${t.id}`} className="font-medium text-[#18283F] hover:text-[#456DE5]">
                  {t.title}
                </Link>
                <Badge tone="warm">Moved {t.postponeCount}x</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {(deadlinesApproaching.length > 0 || stalledProjects.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-2.5">
            <h2 className="text-sm font-semibold text-[#18283F]">Upcoming Deadlines</h2>
            {deadlinesApproaching.length === 0 ? (
              <p className="text-xs text-[#5F6F84]">None scheduled.</p>
            ) : (
              deadlinesApproaching.slice(0, 6).map((t) => (
                <div key={t.id} className="flex items-center justify-between text-xs py-1 border-b border-[#EEF2F7] last:border-0">
                  <Link href={`/tasks/${t.id}`} className="text-[#18283F] hover:text-[#456DE5] truncate">{t.title}</Link>
                  <span className="font-mono text-[#8F5A12] tabular-nums shrink-0">{t.dueDate}</span>
                </div>
              ))
            )}
          </Card>

          <Card className="space-y-2.5">
            <h2 className="text-sm font-semibold text-[#18283F]">Projects Needing Attention</h2>
            {stalledProjects.length === 0 ? (
              <p className="text-xs text-[#5F6F84]">No stalled projects detected.</p>
            ) : (
              stalledProjects.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-xs py-1 border-b border-[#EEF2F7] last:border-0">
                  <Link href={`/projects/${p.id}`} className="text-[#18283F] hover:text-[#456DE5] truncate">{p.title}</Link>
                  <Badge tone="warm">stalled</Badge>
                </div>
              ))
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
