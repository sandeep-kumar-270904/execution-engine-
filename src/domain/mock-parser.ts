import type { ExtractedCandidate, ItemType, PriorityLevel, Task } from "./models";

function addDaysISO(baseDate: string, days: number): string {
  const d = new Date(`${baseDate}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const word of setA) {
    if (setB.has(word)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function cleanClause(raw: string): string {
  return raw
    .trim()
    .replace(/^(i need to|need to|have to|must|remember to|also|and|then)\s+/i, "")
    .replace(/^[•\-*]\s*/, "")
    .trim();
}

function capitalize(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Deterministic Phase 1 Mock AI Brain-Dump Parser.
 * Preserves raw text, splits multi-intent prose into structured candidates,
 * distinguishes extracted dates from estimated durations, and flags possible duplicates.
 */
export function parseBrainDumpMock(
  rawText: string,
  existingTasks: Task[],
  referenceDate: string
): ExtractedCandidate[] {
  const normalized = rawText.trim();
  if (!normalized) return [];

  const clauses = normalized
    .split(/\n|;|(?:\.\s+)|(?:,\s+(?:and\s+)?)|(?:\s+and\s+)/i)
    .map(cleanClause)
    .filter((c) => c.length >= 3);

  const uniqueClauses = clauses.length > 0 ? clauses : [cleanClause(normalized)];

  return uniqueClauses.map((clause, idx) => {
    const lower = clause.toLowerCase();

    let itemType: ItemType = "task";
    let lifeAreaId = "area-personal";
    let estimatedMinutes = 25;
    let priority: PriorityLevel = "medium";
    let dueDate: string | undefined;
    let plannedDate: string | undefined = referenceDate;
    let firstMove = `Open notes and spend 5 minutes scoping: "${capitalize(clause)}"`;
    const provenanceNotes: string[] = [];

    if (/intern|job|scholarship|placement|apply|hackathon|competition/i.test(lower)) {
      itemType = "opportunity";
      lifeAreaId = "area-career";
      estimatedMinutes = 45;
      priority = "high";
      firstMove = "Open the posting URL, verify eligibility criteria, and list required documents.";
      provenanceNotes.push("Item type extracted from opportunity keywords");
    } else if (/call|reply|email|message|follow up|follow-up|text|ask|waiting/i.test(lower)) {
      itemType = "follow_up";
      lifeAreaId = "area-relationships";
      estimatedMinutes = 10;
      firstMove = "Draft a 2-sentence message or dial directly.";
      provenanceNotes.push("Follow-up detected from communication verb");
    } else if (/submit|assignment|exam|deadline|bill|pay|renew|due/i.test(lower)) {
      itemType = "deadline";
      lifeAreaId = /bill|pay|renew/i.test(lower) ? "area-admin" : "area-academics";
      estimatedMinutes = 40;
      priority = "high";
      firstMove = "Check exact submission requirements and current draft state.";
      provenanceNotes.push("Deadline urgency inferred from submission/due wording");
    } else if (/portfolio|project|build|refactor|design|study|learn/i.test(lower)) {
      itemType = "task";
      lifeAreaId = "area-career";
      estimatedMinutes = 45;
      firstMove = "Set a 10-minute starter timer and complete one small section.";
    } else if (/idea|note|read|remember/i.test(lower)) {
      itemType = "note";
      estimatedMinutes = 10;
      firstMove = "Save reference summary to Memory Vault.";
    }

    if (/tomorrow/i.test(lower)) {
      plannedDate = addDaysISO(referenceDate, 1);
      if (itemType === "deadline") dueDate = plannedDate;
      provenanceNotes.push("Date extracted from 'tomorrow'");
    } else if (/weekend|saturday|sunday/i.test(lower)) {
      plannedDate = addDaysISO(referenceDate, 2);
      provenanceNotes.push("Planned window inferred from 'this weekend'");
    } else if (/wednesday|friday|monday|tuesday|thursday/i.test(lower)) {
      const target = addDaysISO(referenceDate, 3);
      dueDate = target;
      plannedDate = addDaysISO(referenceDate, 1);
      provenanceNotes.push("Hard due date inferred from weekday mention; planned earlier");
    } else if (/today|tonight|evening/i.test(lower)) {
      plannedDate = referenceDate;
      provenanceNotes.push("Planned for today");
    }

    provenanceNotes.push("Duration & priority are Mock AI estimates (editable)");

    let possibleDuplicateOf: ExtractedCandidate["possibleDuplicateOf"];
    for (const task of existingTasks) {
      const sim = jaccardSimilarity(clause, task.title);
      if (sim >= 0.4) {
        possibleDuplicateOf = { id: task.id, title: task.title, similarity: Math.round(sim * 100) };
        break;
      }
    }

    return {
      id: `cand-${Date.now()}-${idx}`,
      title: capitalize(clause),
      itemType,
      lifeAreaId,
      dueDate,
      plannedDate,
      estimatedMinutes,
      priority,
      firstMove,
      reminderSuggestion: dueDate ? "Remind 1 day before + 2 hours before" : "Optional morning nudge",
      selected: !possibleDuplicateOf,
      possibleDuplicateOf,
      provenanceNotes,
    };
  });
}
