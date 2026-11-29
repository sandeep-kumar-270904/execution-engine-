import type { AdaptiveMode, SlipReason, Task } from "./models";

export interface ModeGuidance {
  mode: AdaptiveMode;
  label: string;
  headline: string;
  description: string;
  maxVisibleTasks: number;
}

export const ADAPTIVE_MODE_META: Record<AdaptiveMode, ModeGuidance> = {
  normal: {
    mode: "normal",
    label: "Normal",
    headline: "Balanced daily command center",
    description: "Shows your top priorities, capacity meter, today's sessions, and gentle deadline radar.",
    maxVisibleTasks: 12,
  },
  focus: {
    mode: "focus",
    label: "Focus",
    headline: "One commitment at a time",
    description: "Hides secondary lists and highlights only your active next action with a quick starter.",
    maxVisibleTasks: 1,
  },
  low_energy: {
    mode: "low_energy",
    label: "Low-Energy",
    headline: "Gentle, low-friction wins",
    description: "Surfaces low-energy, short-duration tasks and defers heavy cognitive work without guilt.",
    maxVisibleTasks: 4,
  },
  overload: {
    mode: "overload",
    label: "Overload",
    headline: "Choice reduction active",
    description: "Sorts commitments into hard deadlines vs. deferrable items so you can shed load safely.",
    maxVisibleTasks: 3,
  },
  recovery: {
    mode: "recovery",
    label: "Recovery",
    headline: "Rebuilding a realistic plan",
    description: "Focuses on a Minimum Viable Day after missed tasks or disruption, protecting hard deadlines.",
    maxVisibleTasks: 3,
  },
};

export function filterTasksForAdaptiveMode(tasks: Task[], mode: AdaptiveMode, todayDate: string): Task[] {
  const active = tasks.filter(
    (t) => t.status !== "completed" && t.status !== "cancelled" && t.status !== "archived"
  );

  if (mode === "focus") {
    const inProgress = active.find((t) => t.status === "in_progress");
    const top = active.find((t) => t.isTopPriority && t.plannedDate === todayDate);
    const chosen = inProgress || top || active[0];
    return chosen ? [chosen] : [];
  }

  if (mode === "low_energy") {
    return active
      .filter((t) => t.energy === "low" || t.estimatedMinutes <= 20)
      .slice(0, 5);
  }

  if (mode === "overload" || mode === "recovery") {
    // Hard deadlines today/soon + top priorities only
    return active
      .filter((t) => Boolean(t.dueDate) || t.isTopPriority)
      .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"))
      .slice(0, 4);
  }

  return active;
}

export const SLIP_REASON_OPTIONS: { value: SlipReason; label: string; suggestion: string }[] = [
  {
    value: "forgot",
    label: "I forgot",
    suggestion: "Add an earlier reminder offset or attach to a daily routine anchor.",
  },
  {
    value: "not_enough_time",
    label: "I did not have enough time",
    suggestion: "Move planned work date to an open capacity window without changing any hard deadline.",
  },
  {
    value: "did_not_know_how_to_start",
    label: "I did not know how to start",
    suggestion: "Define a 5-minute First Move micro-step right now.",
  },
  {
    value: "too_large",
    label: "The task was too large",
    suggestion: "Split into 2–3 smaller subtasks of 15–30 minutes each.",
  },
  {
    value: "waiting_on_someone",
    label: "I was waiting for someone",
    suggestion: "Move status to Waiting and create an Open Loop follow-up.",
  },
  {
    value: "higher_priority_came_up",
    label: "Something more important came up",
    suggestion: "Reschedule cleanly for tomorrow or trim today's list to a Minimum Viable Day.",
  },
  {
    value: "no_longer_needed",
    label: "I no longer need this",
    suggestion: "Archive cleanly so it stops consuming mental bandwidth.",
  },
  {
    value: "other",
    label: "Other",
    suggestion: "Pick a realistic new work slot or pause it for Weekly Review.",
  },
];

export function buildMinimumViableDay(tasks: Task[], todayDate: string): {
  keepToday: Task[];
  deferSuggested: Task[];
} {
  const todayTasks = tasks.filter(
    (t) =>
      (t.plannedDate === todayDate || t.dueDate === todayDate) &&
      t.status !== "completed" &&
      t.status !== "cancelled" &&
      t.status !== "archived"
  );

  const keepToday = todayTasks
    .filter((t) => t.dueDate === todayDate || t.priority === "critical" || t.isTopPriority)
    .slice(0, 2);

  const keepIds = new Set(keepToday.map((t) => t.id));
  const deferSuggested = todayTasks.filter((t) => !keepIds.has(t.id));

  return { keepToday, deferSuggested };
}
