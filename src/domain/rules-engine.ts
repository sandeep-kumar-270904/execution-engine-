import type { PersonalRule, Project, Task, UserProfile } from "./models";

export interface RuleEvaluationFinding {
  ruleId: string;
  ruleName: string;
  triggered: boolean;
  severity: "info" | "attention";
  summary: string;
  affectedItems: { id: string; label: string; route: string }[];
  suggestedAction: string;
}

export function evaluatePersonalRules(
  rules: PersonalRule[],
  tasks: Task[],
  projects: Project[],
  profile: UserProfile,
  todayDate: string
): RuleEvaluationFinding[] {
  const activeTasks = tasks.filter(
    (t) => t.status !== "completed" && t.status !== "cancelled" && t.status !== "archived"
  );

  return rules.map((rule) => {
    if (!rule.enabled) {
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        triggered: false,
        severity: "info",
        summary: "Rule is currently paused by user.",
        affectedItems: [],
        suggestedAction: "Enable rule to evaluate automatically.",
      };
    }

    if (rule.id === "rule-priority-cap") {
      const cap = rule.thresholdValue ?? profile.dailyPriorityCap ?? 3;
      const topPriorities = activeTasks.filter((t) => t.isTopPriority && t.plannedDate === todayDate);
      const triggered = topPriorities.length > cap;
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        triggered,
        severity: triggered ? "attention" : "info",
        summary: triggered
          ? `${topPriorities.length} top priorities scheduled today (cap is ${cap}).`
          : `${topPriorities.length} of ${cap} priority slots used today.`,
        affectedItems: topPriorities.map((t) => ({ id: t.id, label: t.title, route: `/tasks/${t.id}` })),
        suggestedAction: triggered
          ? "Demote secondary priorities or move one to tomorrow."
          : "Priority load is within calm threshold.",
      };
    }

    if (rule.id === "rule-project-next-action") {
      const activeProjects = projects.filter((p) => p.status === "active" || p.status === "stalled");
      const missingNext = activeProjects.filter((p) => {
        if (!p.nextActionTaskId) return true;
        const linked = activeTasks.find((t) => t.id === p.nextActionTaskId);
        return !linked;
      });
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        triggered: missingNext.length > 0,
        severity: missingNext.length > 0 ? "attention" : "info",
        summary:
          missingNext.length > 0
            ? `${missingNext.length} project(s) have no active next action.`
            : "Every active project has an explicit next action.",
        affectedItems: missingNext.map((p) => ({ id: p.id, label: p.title, route: `/projects/${p.id}` })),
        suggestedAction:
          missingNext.length > 0
            ? "Define one concrete 10-minute next action on each flagged project."
            : "No missing next actions.",
      };
    }

    if (rule.id === "rule-postpone-breakdown") {
      const threshold = rule.thresholdValue ?? 2;
      const stuck = activeTasks.filter((t) => t.postponeCount >= threshold);
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        triggered: stuck.length > 0,
        severity: stuck.length > 0 ? "attention" : "info",
        summary:
          stuck.length > 0
            ? `${stuck.length} task(s) postponed ${threshold}+ times — likely oversized or unclear.`
            : "No repeatedly postponed tasks detected.",
        affectedItems: stuck.map((t) => ({ id: t.id, label: `${t.title} (${t.postponeCount}x)`, route: `/tasks/${t.id}` })),
        suggestedAction:
          stuck.length > 0
            ? "Use First Move to split into a 5–10 minute starter or reconsider whether it is still needed."
            : "Healthy task flow.",
      };
    }

    if (rule.id === "rule-quiet-hours") {
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        triggered: false,
        severity: "info",
        summary: `Quiet hours active ${profile.quietHoursStart}–${profile.quietHoursEnd} (${profile.timezone}).`,
        affectedItems: [],
        suggestedAction: "Non-urgent notifications automatically defer until quiet hours end.",
      };
    }

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      triggered: false,
      severity: "info",
      summary: "Sunday morning (09:00–10:30) reserved for Weekly Review buffer.",
      affectedItems: [],
      suggestedAction: "Calendar keeps Sunday review window protected.",
    };
  });
}
