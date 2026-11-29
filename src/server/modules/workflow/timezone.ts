function getLocalTimeParts(isoUtc: string, timezone: string): { hour: number; minute: number; hhmm: string } {
  const date = new Date(isoUtc);
  try {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
    return {
      hour,
      minute,
      hhmm: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
    };
  } catch {
    return {
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      hhmm: `${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}`,
    };
  }
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Checks whether `isoUtc` falls inside [quietStart, quietEnd] in the user's timezone,
 * correctly supporting overnight ranges like 22:30 -> 07:00.
 */
export function isWithinQuietHours(
  isoUtc: string,
  timezone: string,
  quietStart: string,
  quietEnd: string
): boolean {
  const local = getLocalTimeParts(isoUtc, timezone);
  const nowMin = local.hour * 60 + local.minute;
  const startMin = toMinutes(quietStart);
  const endMin = toMinutes(quietEnd);

  if (startMin === endMin) return false;
  if (startMin < endMin) {
    return nowMin >= startMin && nowMin < endMin;
  }
  // Overnight quiet window (e.g., 22:30 to 07:00)
  return nowMin >= startMin || nowMin < endMin;
}

/**
 * Computes the next UTC ISO timestamp when quiet hours end.
 */
export function computeQuietHoursResumeUtc(
  isoUtc: string,
  timezone: string,
  quietEnd: string
): string {
  const endMin = toMinutes(quietEnd);
  const local = getLocalTimeParts(isoUtc, timezone);
  const nowMin = local.hour * 60 + local.minute;
  let deltaMinutes = endMin - nowMin;
  if (deltaMinutes <= 0) {
    deltaMinutes += 24 * 60;
  }
  const resume = new Date(new Date(isoUtc).getTime() + deltaMinutes * 60 * 1000);
  return resume.toISOString();
}

/**
 * Converts a local YYYY-MM-DD + HH:mm in a named IANA timezone to an approximate UTC ISO string,
 * then applies an offset tag like "-2d", "-1d", "-3h", "-30m", or "0m".
 */
export function computeTriggerUtc(
  dateStr: string,
  timeStr: string,
  timezone: string,
  offsetTag = "0m"
): string {
  const approxUtc = new Date(`${dateStr}T${timeStr}:00Z`);
  // Determine timezone offset at approxUtc via Intl
  let tzOffsetMs = 0;
  try {
    const utcStr = approxUtc.toLocaleString("en-US", { timeZone: "UTC" });
    const tzStr = approxUtc.toLocaleString("en-US", { timeZone: timezone });
    tzOffsetMs = new Date(tzStr).getTime() - new Date(utcStr).getTime();
  } catch {
    tzOffsetMs = 0;
  }

  let triggerMs = approxUtc.getTime() - tzOffsetMs;

  const match = offsetTag.match(/^(-?\d+)([dhm])$/);
  if (match) {
    const val = Number(match[1]);
    const unit = match[2];
    const mult = unit === "d" ? 86400_000 : unit === "h" ? 3600_000 : 60_000;
    triggerMs += val * mult;
  }

  return new Date(triggerMs).toISOString();
}

export function computeExponentialBackoffSeconds(attemptNumber: number): number {
  return Math.min(3600, 30 * Math.pow(2, Math.max(0, attemptNumber - 1)));
}
