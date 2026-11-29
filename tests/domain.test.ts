import { describe, expect, it } from "vitest";
import { computeDailyCapacity, findWindowFittingTasks } from "@/domain/capacity";
import { parseBrainDumpMock } from "@/domain/mock-parser";
import { evaluatePersonalRules } from "@/domain/rules-engine";
import { buildMinimumViableDay, filterTasksForAdaptiveMode } from "@/domain/adaptive-mode";
import { INITIAL_ANCHOR_SEED, TODAY_ISO } from "@/services/mock/seed";

describe("ANCHOR Hybrid Execution Engine Domain", () => {
  it("calculates realistic capacity accounting for fixed blocks and buffers", () => {
    const report = computeDailyCapacity(
      TODAY_ISO,
      INITIAL_ANCHOR_SEED.profile,
      INITIAL_ANCHOR_SEED.calendarBlocks,
      INITIAL_ANCHOR_SEED.tasks
    );

    expect(report.totalDayWindowMinutes).toBe(720); // 09:00 to 21:00
    expect(report.fixedCommittedMinutes).toBe(45); // Prof Mehta sync
    expect(report.bufferMinutes).toBe(90); // max(90, 30+60)
    expect(report.realisticAvailableMinutes).toBe(585);
    expect(report.status).toBe("comfortable");
  });

  it("finds short tasks fitting available time windows", () => {
    const matches = findWindowFittingTasks(INITIAL_ANCHOR_SEED.tasks, 15);
    expect(matches.length).toBeGreaterThanOrEqual(2);
    expect(matches.every((t) => t.estimatedMinutes <= 15)).toBe(true);
  });

  it("parses multi-intent brain dumps into separate candidates and flags duplicates", () => {
    const raw =
      "I need to submit my assignment by Wednesday, call my friend tomorrow, apply for Zephyr Cloud SWE intern role and work on my portfolio case study this weekend.";
    const candidates = parseBrainDumpMock(raw, INITIAL_ANCHOR_SEED.tasks, TODAY_ISO);

    expect(candidates.length).toBe(4);
    expect(candidates[0].itemType).toBe("deadline");
    expect(candidates[1].itemType).toBe("follow_up");
    expect(candidates[2].itemType).toBe("opportunity");
    expect(candidates[2].possibleDuplicateOf?.id).toBe("task-6");
    expect(candidates[3].provenanceNotes.length).toBeGreaterThan(0);
  });

  it("evaluates personal rules accurately against seed state", () => {
    const findings = evaluatePersonalRules(
      INITIAL_ANCHOR_SEED.rules,
      INITIAL_ANCHOR_SEED.tasks,
      INITIAL_ANCHOR_SEED.projects,
      INITIAL_ANCHOR_SEED.profile,
      TODAY_ISO
    );

    const nextActionRule = findings.find((f) => f.ruleId === "rule-project-next-action");
    const postponeRule = findings.find((f) => f.ruleId === "rule-postpone-breakdown");

    expect(nextActionRule?.triggered).toBe(true);
    expect(nextActionRule?.affectedItems[0]?.id).toBe("proj-3");
    expect(postponeRule?.triggered).toBe(true);
    expect(postponeRule?.affectedItems[0]?.id).toBe("task-2");
  });

  it("filters tasks for Focus mode and builds Minimum Viable Day preserving hard deadlines", () => {
    const focused = filterTasksForAdaptiveMode(INITIAL_ANCHOR_SEED.tasks, "focus", TODAY_ISO);
    expect(focused.length).toBe(1);
    expect(focused[0].id).toBe("task-1");

    const mvd = buildMinimumViableDay(INITIAL_ANCHOR_SEED.tasks, TODAY_ISO);
    expect(mvd.keepToday.length).toBe(2);
    expect(mvd.keepToday[0].id).toBe("task-1");
    expect(mvd.deferSuggested.length).toBeGreaterThan(0);
  });
});
