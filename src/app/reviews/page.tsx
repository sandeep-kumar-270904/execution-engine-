"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Compass } from "lucide-react";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function ReviewsPage() {
  const { state, actions } = useAnchor();
  const [kind, setKind] = useState<"daily" | "weekly">("daily");
  const [winInput, setWinInput] = useState("");
  const [unfinished, setUnfinished] = useState("");
  const [adjustment, setAdjustment] = useState("");
  const [energyRating, setEnergyRating] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [savedFlag, setSavedFlag] = useState(false);

  const completedTasks = state.tasks.filter((t) => t.status === "completed");
  const postponedTasks = state.tasks.filter(
    (t) => t.postponeCount > 0 && t.status !== "completed"
  );
  const activeDeadlines = state.tasks.filter((t) => t.dueDate && t.status !== "completed");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    actions.addReview({
      kind,
      date: state.todayDate,
      wins: winInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      unfinishedSummary: unfinished.trim() || "Reviewed open tasks honestly.",
      adjustmentNote: adjustment.trim() || "Keep tomorrow realistic.",
      energyRating,
    });
    setWinInput("");
    setUnfinished("");
    setAdjustment("");
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 3500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Daily &amp; Weekly Reviews</h1>
            <Badge tone="accent">REVIEW → ADAPT</Badge>
          </div>
          <p className="text-sm text-[#5F6F84] mt-0.5">
            Factual reflection linked to real records — zero arbitrary productivity scores or guilt.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/insights">
            <Button variant="secondary" size="sm">Execution Insights</Button>
          </Link>
          <div className="flex rounded-xl border border-[#E2E8F0] bg-white p-1">
            {(["daily", "weekly"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded-lg px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  kind === k ? "bg-[#18283F] text-white" : "text-[#5F6F84] hover:text-[#18283F]"
                }`}
              >
                {k} Reset
              </button>
            ))}
          </div>
        </div>
      </div>

      {!state.profile.analyticsEnabled ? (
        <Card>
          <p className="text-sm text-[#5F6F84]">
            Insights summaries are currently hidden by your preference in{" "}
            <Link href="/settings" className="text-[#456DE5] underline">
              Settings
            </Link>
            .
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <span className="text-xs text-[#64748B]">Completed Commitments</span>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#27877D]">
              {completedTasks.length}
            </p>
            <div className="mt-2 space-y-1 text-xs">
              {completedTasks.map((t) => (
                <Link key={t.id} href={`/tasks/${t.id}`} className="block truncate text-[#456DE5] hover:underline">
                  • {t.title}
                </Link>
              ))}
            </div>
          </Card>

          <Card>
            <span className="text-xs text-[#64748B]">Repeatedly Moved Items</span>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#A66C19]">
              {postponedTasks.length}
            </p>
            <div className="mt-2 space-y-1 text-xs">
              {postponedTasks.map((t) => (
                <Link key={t.id} href={`/tasks/${t.id}`} className="block truncate text-[#8F5A12] hover:underline">
                  • {t.title} ({t.postponeCount}x)
                </Link>
              ))}
            </div>
          </Card>

          <Card>
            <span className="text-xs text-[#64748B]">Active Hard Deadlines</span>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#18283F]">
              {activeDeadlines.length}
            </p>
            <div className="mt-2 space-y-1 text-xs">
              {activeDeadlines.slice(0, 3).map((t) => (
                <Link key={t.id} href={`/tasks/${t.id}`} className="block truncate text-[#5F6F84] hover:underline">
                  • {t.dueDate}: {t.title}
                </Link>
              ))}
            </div>
          </Card>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#456DE5]" />
              <h2 className="text-base font-semibold text-[#18283F] capitalize">
                Log {kind} Review
              </h2>
            </div>

            <div>
              <label htmlFor="rev-wins" className="block text-xs font-medium text-[#18283F] mb-1">
                Meaningful progress or wins (comma separated)
              </label>
              <input
                id="rev-wins"
                type="text"
                value={winInput}
                onChange={(e) => setWinInput(e.target.value)}
                placeholder="e.g. Cleared stale repo branches, outlined Lab 4 recovery section"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
            </div>

            <div>
              <label htmlFor="rev-unfinished" className="block text-xs font-medium text-[#18283F] mb-1">
                What remained unresolved, and why?
              </label>
              <textarea
                id="rev-unfinished"
                rows={2}
                value={unfinished}
                onChange={(e) => setUnfinished(e.target.value)}
                placeholder="Observed patterns without self-criticism..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
            </div>

            <div>
              <label htmlFor="rev-adjust" className="block text-xs font-medium text-[#18283F] mb-1">
                One practical adjustment for next period
              </label>
              <input
                id="rev-adjust"
                type="text"
                value={adjustment}
                onChange={(e) => setAdjustment(e.target.value)}
                placeholder="e.g. Start morning with 10-minute First Move before opening email"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F] placeholder:text-[#64748B]"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-[#18283F] mb-1">
                Self-reported Energy / Bandwidth (1–5)
              </span>
              <div className="flex gap-2">
                {([1, 2, 3, 4, 5] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setEnergyRating(n)}
                    className={`h-8 w-8 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer ${
                      energyRating === n
                        ? "bg-[#456DE5] text-white"
                        : "border border-[#E2E8F0] bg-[#EEF2F7] text-[#5F6F84] hover:text-[#18283F]"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {savedFlag ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#27877D]">
                  <CheckCircle2 className="h-4 w-4" /> Review Saved
                </span>
              ) : (
                <span />
              )}
              <Button type="submit" variant="primary" size="sm">
                Save {kind} Review
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-3">
          <SectionHeader title="Past Reflections" />
          {state.reviews.length === 0 ? (
            <Card>
              <p className="text-xs text-[#5F6F84]">No reflections logged yet. Save your first daily or weekly reset above.</p>
            </Card>
          ) : (
            state.reviews.map((rev) => (
              <Card key={rev.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge tone="neutral">{rev.kind} review</Badge>
                  <span className="font-mono text-xs tabular-nums text-[#64748B]">
                    {rev.date} · Energy {rev.energyRating}/5
                  </span>
                </div>
                {rev.wins.length > 0 && (
                  <p className="text-xs text-[#27877D]">
                    <strong>Progress:</strong> {rev.wins.join(" · ")}
                  </p>
                )}
                <p className="text-xs text-[#5F6F84]">{rev.unfinishedSummary}</p>
                <p className="text-xs font-medium text-[#18283F]">
                  Next adjustment: {rev.adjustmentNote}
                </p>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
