import type { CalendarBlock, PriorityLevel, Task, UserProfile } from "@/domain/models";
import { computeDailyCapacity } from "@/domain/capacity";

const PRIORITY_WEIGHT: Record<PriorityLevel, number> = {
  critical: 100,
  high: 70,
  medium: 40,
  low: 15,
};

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function detectCalendarConflicts(blocks: CalendarBlock[]) {
  const conflicts: { date: string; blockA: string; blockB: string }[] = [];
  const byDate = new Map<string, CalendarBlock[]>();
  for (const b of blocks) {
    const arr = byDate.get(b.date) ?? [];
    arr.push(b);
    byDate.set(b.date, arr);
  }
  for (const [date, dayBlocks] of byDate.entries()) {
    const sorted = [...dayBlocks]
      .filter((b) => b.kind !== "hard_deadline")
      .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (toMinutes(a.endTime) > toMinutes(b.startTime)) {
        conflicts.push({ date, blockA: a.id, blockB: b.id });
      }
    }
  }
  return conflicts;
}

export function rankPriorities(tasks: Task[], referenceDate: string) {
  const active = tasks.filter(
    (t) => t.status !== "completed" && t.status !== "cancelled" && t.status !== "archived"
  );
  return active
    .map((task) => {
      let score = PRIORITY_WEIGHT[task.priority] ?? 40;
      const reasons: string[] = [`priority:${task.priority}`];
      if (task.isTopPriority) {
        score += 25;
        reasons.push("user_top_priority");
      }
      if (task.dueDate) {
        const diffDays = Math.ceil(
          (new Date(`${task.dueDate}T00:00:00Z`).getTime() -
            new Date(`${referenceDate}T00:00:00Z`).getTime()) /
            86400_000
        );
        if (diffDays <= 1) {
          score += 60;
          reasons.push("due_within_24h");
        } else if (diffDays <= 3) {
          score += 35;
          reasons.push("due_within_3d");
        }
      }
      if (task.postponeCount >= 2) {
        reasons.push("repeatedly_postponed_needs_first_move");
      }
      return { taskId: task.id, title: task.title, score, reasons };
    })
    .sort((a, b) => b.score - a.score);
}

export function buildBackwardScheduleSuggestion(
  date: string,
  profile: UserProfile,
  blocks: CalendarBlock[],
  tasks: Task[]
) {
  const capacity = computeDailyCapacity(date, profile, blocks, tasks);
  const ranked = rankPriorities(tasks, date);
  const conflicts = detectCalendarConflicts(blocks.filter((b) => b.date === date));

  let remainingBudget = capacity.realisticAvailableMinutes;
  const suggestedSessions: { taskId: string; title: string; minutes: number; reasons: string[] }[] = [];

  for (const item of ranked) {
    const task = tasks.find((t) => t.id === item.taskId);
    if (!task) continue;
    if (suggestedSessions.length >= profile.dailyPriorityCap && !task.dueDate) continue;
    if (task.estimatedMinutes <= remainingBudget) {
      suggestedSessions.push({
        taskId: task.id,
        title: task.title,
        minutes: task.estimatedMinutes,
        reasons: item.reasons,
      });
      remainingBudget -= task.estimatedMinutes;
    }
  }

  return {
    date,
    capacity,
    conflicts,
    rankedPriorities: ranked.slice(0, 10),
    suggestedSessions,
  };
}
