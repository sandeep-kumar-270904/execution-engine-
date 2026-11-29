import type { CalendarBlock, Task, UserProfile } from "./models";

export interface CapacityReport {
  date: string;
  totalDayWindowMinutes: number;
  fixedCommittedMinutes: number;
  bufferMinutes: number;
  realisticAvailableMinutes: number;
  plannedTaskMinutes: number;
  remainingMinutes: number;
  utilizationPercent: number;
  status: "comfortable" | "full" | "overloaded";
  explanation: string;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function computeBlockMinutes(block: CalendarBlock): number {
  const diff = parseMinutes(block.endTime) - parseMinutes(block.startTime);
  return Math.max(0, diff);
}

export function computeDailyCapacity(
  date: string,
  profile: UserProfile,
  blocks: CalendarBlock[],
  tasks: Task[]
): CapacityReport {
  const totalDayWindowMinutes = Math.max(60, (profile.workEndHour - profile.workStartHour) * 60);

  const dayBlocks = blocks.filter((b) => b.date === date);
  const fixedCommittedMinutes = dayBlocks
    .filter((b) => b.kind === "event" || b.kind === "commute")
    .reduce((acc, b) => acc + computeBlockMinutes(b), 0);

  const explicitBuffers = dayBlocks
    .filter((b) => b.kind === "buffer")
    .reduce((acc, b) => acc + computeBlockMinutes(b), 0);

  const bufferMinutes = Math.max(profile.bufferMinutesPerDay, explicitBuffers);
  const realisticAvailableMinutes = Math.max(
    30,
    totalDayWindowMinutes - fixedCommittedMinutes - bufferMinutes
  );

  const activeDayTasks = tasks.filter(
    (t) =>
      t.plannedDate === date &&
      t.status !== "completed" &&
      t.status !== "cancelled" &&
      t.status !== "archived"
  );

  const plannedTaskMinutes = activeDayTasks.reduce((acc, t) => acc + (t.estimatedMinutes || 0), 0);
  const remainingMinutes = realisticAvailableMinutes - plannedTaskMinutes;
  const utilizationPercent = Math.round((plannedTaskMinutes / realisticAvailableMinutes) * 100);

  let status: CapacityReport["status"] = "comfortable";
  let explanation = `You have ${Math.max(0, remainingMinutes)} min of unscheduled breathing room after protecting ${bufferMinutes} min of buffers.`;

  if (utilizationPercent > 100) {
    status = "overloaded";
    explanation = `Planned work (${plannedTaskMinutes}m) exceeds realistic capacity (${realisticAvailableMinutes}m) by ${Math.abs(
      remainingMinutes
    )}m once ${fixedCommittedMinutes}m of fixed events and ${bufferMinutes}m of buffers are respected.`;
  } else if (utilizationPercent >= 82) {
    status = "full";
    explanation = `Your day is near realistic capacity (${utilizationPercent}%). Avoid adding unscheduled tasks unless something else moves.`;
  }

  return {
    date,
    totalDayWindowMinutes,
    fixedCommittedMinutes,
    bufferMinutes,
    realisticAvailableMinutes,
    plannedTaskMinutes,
    remainingMinutes,
    utilizationPercent,
    status,
    explanation,
  };
}

export function findWindowFittingTasks(tasks: Task[], windowMinutes: number): Task[] {
  return tasks
    .filter(
      (t) =>
        t.status !== "completed" &&
        t.status !== "cancelled" &&
        t.status !== "archived" &&
        t.status !== "waiting" &&
        t.estimatedMinutes > 0 &&
        t.estimatedMinutes <= windowMinutes
    )
    .sort((a, b) => a.estimatedMinutes - b.estimatedMinutes);
}
