"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Sliders } from "lucide-react";
import { evaluatePersonalRules } from "@/domain/rules-engine";
import { Badge, Card, EmptyState } from "@/components/ui/Primitives";
import { useAnchor } from "@/services/state/AnchorProvider";

export default function RulesPage() {
  const { state, actions } = useAnchor();

  const findings = useMemo(
    () =>
      evaluatePersonalRules(
        state.rules,
        state.tasks,
        state.projects,
        state.profile,
        state.todayDate
      ),
    [state.rules, state.tasks, state.projects, state.profile, state.todayDate]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#18283F] tracking-tight">Personal Rules &amp; Automation</h1>
        <p className="text-sm text-[#5F6F84] mt-0.5">
          Deterministic, transparent, reversible rules. Every rule shows its live dry-run evaluation against your workspace.
        </p>
      </div>

      {state.rules.length === 0 ? (
        <EmptyState
          icon={<Sliders className="h-5 w-5" />}
          title="No personal rules configured"
          description="Personal rules evaluate overload, stalled projects, and postponement thresholds transparently."
        />
      ) : (
        <div className="space-y-4">
          {state.rules.map((rule) => {
            const finding = findings.find((f) => f.ruleId === rule.id);

            return (
              <Card key={rule.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Sliders className="h-4 w-4 text-[#456DE5]" />
                      <h2 className="text-base font-semibold text-[#18283F]">{rule.name}</h2>
                      <Badge tone="neutral">{rule.approvalPolicy.replace(/_/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-[#5F6F84]">{rule.description}</p>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#18283F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={() => actions.toggleRule(rule.id)}
                      className="h-4 w-4 accent-[#456DE5]"
                    />
                    {rule.enabled ? "Enabled" : "Paused"}
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] p-3 text-xs">
                  <div>
                    <span className="font-semibold text-[#18283F] block">Condition</span>
                    <span className="font-mono text-[#5F6F84]">{rule.conditionSummary}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#18283F] block">Action</span>
                    <span className="text-[#5F6F84]">{rule.actionSummary}</span>
                  </div>
                </div>

                {typeof rule.thresholdValue === "number" && (
                  <div className="flex items-center gap-2 text-xs">
                    <label htmlFor={`thresh-${rule.id}`} className="font-medium text-[#18283F]">
                      Threshold:
                    </label>
                    <input
                      id={`thresh-${rule.id}`}
                      type="number"
                      min={1}
                      max={10}
                      value={rule.thresholdValue}
                      onChange={(e) => actions.updateRuleThreshold(rule.id, Number(e.target.value))}
                      className="w-16 rounded-lg border border-[#CBD5E1] bg-white px-2 py-1 font-mono tabular-nums text-[#18283F]"
                    />
                  </div>
                )}

                {finding && (
                  <div
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      finding.triggered
                        ? "border-[#EBD29D] bg-[#FFF4DE] text-[#8F5A12]"
                        : "border-[#E2E8F0] bg-white text-[#5F6F84]"
                    }`}
                  >
                    <strong>Live Evaluation:</strong> {finding.summary}{" "}
                    {finding.affectedItems.length > 0 && (
                      <span className="inline-flex flex-wrap gap-2 ml-1">
                        {finding.affectedItems.map((item) => (
                          <Link
                            key={item.id}
                            href={item.route}
                            className="font-medium text-[#456DE5] hover:underline"
                          >
                            {item.label}
                          </Link>
                        ))}
                      </span>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
