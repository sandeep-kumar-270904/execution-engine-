"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LifeBuoy } from "lucide-react";
import { ADAPTIVE_MODE_META, buildMinimumViableDay } from "@/domain/adaptive-mode";
import type { AdaptiveMode } from "@/domain/models";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function RecoveryPage() {
  const router = useRouter();
  const { state, actions } = useAnchor();

  const mvd = useMemo(
    () => buildMinimumViableDay(state.tasks, state.todayDate),
    [state.tasks, state.todayDate]
  );

  const [selectedKeepIds, setSelectedKeepIds] = useState<string[]>(
    mvd.keepToday.map((t) => t.id)
  );

  const nextDay = new Date(`${state.todayDate}T00:00:00`);
  nextDay.setDate(nextDay.getDate() + 1);
  const [moveToDate, setMoveToDate] = useState(nextDay.toISOString().slice(0, 10));
  const [applied, setApplied] = useState(false);

  const toggleKeep = (id: string) => {
    setSelectedKeepIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Adaptive Modes &amp; Recovery</h1>
          <Badge tone="accent">ADAPT</Badge>
        </div>
        <p className="text-sm text-[#5F6F84] mt-1">
          Plans break when energy drops or unexpected things happen. Adapt cleanly without guilt or losing hard deadlines.
        </p>
      </div>

      {/* 5 Adaptive Modes */}
      <section className="space-y-3">
        <SectionHeader title="Choose Your Current Operating Mode" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {(Object.keys(ADAPTIVE_MODE_META) as AdaptiveMode[]).map((modeKey) => {
            const meta = ADAPTIVE_MODE_META[modeKey];
            const active = state.profile.adaptiveMode === modeKey;
            return (
              <button
                key={modeKey}
                type="button"
                onClick={() => actions.setAdaptiveMode(modeKey)}
                className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  active
                    ? "border-[#456DE5] bg-[#EAF0FF] shadow-xs"
                    : "border-[#E2E8F0] bg-white hover:bg-[#EEF2F7]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#18283F]">{meta.label}</span>
                  {active && <Badge tone="ink">Active</Badge>}
                </div>
                <p className="mt-1 text-xs font-medium text-[#3659C5]">{meta.headline}</p>
                <p className="mt-1 text-[11px] text-[#5F6F84]">{meta.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Minimum Viable Day Builder */}
      <Card className="space-y-4">
        <div className="flex items-start gap-2.5">
          <LifeBuoy className="h-5 w-5 text-[#456DE5] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-[#18283F]">
              Build a Minimum Viable Day (Difficult / Disrupted Days)
            </h2>
            <p className="text-xs text-[#5F6F84] mt-0.5">
              Keep only 1–2 essential items for today and move everything else to a realistic date. Hard deadlines remain visible and protected.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Today&apos;s Active Commitments — Select What Stays Today
          </p>
          {[...mvd.keepToday, ...mvd.deferSuggested].length === 0 ? (
            <p className="text-xs text-[#64748B]">No active tasks planned for today.</p>
          ) : (
            [...mvd.keepToday, ...mvd.deferSuggested].map((task) => {
              const kept = selectedKeepIds.includes(task.id);
              return (
                <label
                  key={task.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-sm cursor-pointer transition-colors ${
                    kept ? "border-[#CBD9FC] bg-[#EAF0FF]" : "border-[#E2E8F0] bg-[#F5F7FA]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={kept}
                      onChange={() => toggleKeep(task.id)}
                      className="h-4 w-4 accent-[#456DE5]"
                    />
                    <span className="font-medium text-[#18283F]">{task.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {task.dueDate && <Badge tone="warm">Due {task.dueDate}</Badge>}
                    <Badge tone={kept ? "accent" : "neutral"}>
                      {kept ? "Keep Today" : `Move to ${moveToDate}`}
                    </Badge>
                  </div>
                </label>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
          <div className="flex items-center gap-2">
            <label htmlFor="mvd-target-date" className="text-xs font-medium text-[#18283F]">
              Reschedule deferred items to:
            </label>
            <input
              id="mvd-target-date"
              type="date"
              value={moveToDate}
              onChange={(e) => setMoveToDate(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-mono text-[#18283F]"
            />
          </div>

          <div className="flex items-center gap-2">
            {applied && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#27877D]">
                <CheckCircle2 className="h-4 w-4" /> Minimum Viable Day Applied
              </span>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                actions.applyMinimumViableDay(selectedKeepIds, moveToDate);
                setApplied(true);
                setTimeout(() => router.push("/today"), 600);
              }}
            >
              Confirm Recovery Plan
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
