export type AdaptiveMode = "normal" | "focus" | "low_energy" | "overload" | "recovery";

export type ItemType =
  | "task"
  | "subtask"
  | "event"
  | "deadline"
  | "recurring"
  | "routine"
  | "habit"
  | "note"
  | "idea"
  | "promise"
  | "follow_up"
  | "waiting_on"
  | "opportunity";

export type TaskStatus =
  | "inbox"
  | "planned"
  | "in_progress"
  | "waiting"
  | "completed"
  | "cancelled"
  | "archived";

export type EnergyLevel = "low" | "medium" | "high";
export type PriorityLevel = "low" | "medium" | "high" | "critical";
export type FieldProvenance = "user_entered" | "extracted" | "ai_estimate";

export type SlipReason =
  | "forgot"
  | "not_enough_time"
  | "did_not_know_how_to_start"
  | "too_large"
  | "waiting_on_someone"
  | "higher_priority_came_up"
  | "no_longer_needed"
  | "other";

export type SystemPreviewMode =
  | "live_prototype"
  | "empty"
  | "loading"
  | "error"
  | "offline"
  | "permission_denied"
  | "not_configured";

export interface LifeArea {
  id: string;
  name: string;
  color: string;
  description: string;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
  estimatedMinutes?: number;
}

export interface TaskHistoryEntry {
  id: string;
  timestamp: string;
  actor: "user" | "rule" | "mock_ai";
  summary: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  itemType: ItemType;
  status: TaskStatus;
  priority: PriorityLevel;
  isTopPriority?: boolean;
  dueDate?: string; // Hard due date YYYY-MM-DD
  dueTime?: string; // HH:mm
  plannedDate?: string; // Soft planned work date YYYY-MM-DD
  plannedTime?: string; // HH:mm
  estimatedMinutes: number;
  actualMinutes?: number;
  energy: EnergyLevel;
  lifeAreaId: string;
  projectId?: string;
  tags: string[];
  firstMove?: string;
  recurrenceLabel?: string;
  reminderOffsets: string[]; // e.g. ["-3d", "-1d", "-2h"]
  subtasks: Subtask[];
  postponeCount: number;
  lastSlipReason?: SlipReason;
  dependsOnIds?: string[];
  provenance: {
    title: FieldProvenance;
    dueDate?: FieldProvenance;
    plannedDate?: FieldProvenance;
    estimatedMinutes?: FieldProvenance;
    priority?: FieldProvenance;
  };
  history: TaskHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  targetDate?: string;
  completed: boolean;
}

export interface ProjectCheckpoint {
  whatWasDone: string;
  whereStopped: string;
  whatRemains: string;
  exactNextAction: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  title: string;
  purpose: string;
  desiredOutcome: string;
  status: "active" | "stalled" | "paused" | "completed" | "archived";
  lifeAreaId: string;
  targetDate?: string;
  nextActionTaskId?: string;
  lastWorkedAt: string;
  blockers: string[];
  milestones: Milestone[];
  links: { label: string; url: string }[];
  checkpoint: ProjectCheckpoint;
}

export interface CalendarBlock {
  id: string;
  title: string;
  kind: "event" | "hard_deadline" | "work_session" | "buffer" | "commute";
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  lifeAreaId?: string;
  linkedTaskId?: string;
  linkedProjectId?: string;
  location?: string;
  isFixed: boolean;
}

export interface OpenLoop {
  id: string;
  kind: "promise_owed" | "reply_owed" | "follow_up" | "waiting_on" | "occasion";
  title: string;
  personOrOrg: string;
  context: string;
  expectedDate?: string;
  nextAction: string;
  status: "open" | "nudged" | "resolved" | "archived";
  createdAt: string;
}

export interface MemoryRecord {
  id: string;
  kind: "note" | "decision" | "link" | "reference";
  title: string;
  content: string;
  rationale?: string;
  sourceLabel: string;
  sourceUrl?: string;
  projectId?: string;
  lifeAreaId?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Opportunity {
  id: string;
  category: "internship" | "job" | "placement" | "scholarship" | "competition" | "event";
  organization: string;
  roleTitle: string;
  location: string;
  sourceUrl?: string;
  capturedAt: string;
  deadlineDate: string;
  stage: "saved" | "preparing" | "applied" | "interviewing" | "offer" | "closed";
  eligibilityNotes: { text: string; verifiedByUser: boolean }[];
  requiredDocs: { name: string; ready: boolean }[];
  nextStep: string;
  interviewDate?: string;
  notes?: string;
}

export interface Goal {
  id: string;
  title: string;
  horizon: "quarter" | "year" | "long_term";
  lifeAreaId: string;
  whyItMatters: string;
  linkedProjectIds: string[];
  progressPercent: number;
}

export interface SkillItem {
  id: string;
  name: string;
  goalId?: string;
  currentFocus: string;
  practiceMinutesThisWeek: number;
  resourceLabel: string;
}

export interface RoutineItem {
  id: string;
  title: string;
  anchorCue: string; // Implementation intention cue
  cadence: string;
  estimatedMinutes: number;
  completedToday: boolean;
  lifeAreaId: string;
}

export interface LifeAdminItem {
  id: string;
  category:
    | "errand"
    | "bill"
    | "purchase"
    | "subscription"
    | "document_expiry"
    | "appointment"
    | "maintenance"
    | "travel";
  title: string;
  dueDate: string;
  amountLabel?: string; // User-entered note only, never bank-connected
  isManualEstimate?: boolean;
  status: "upcoming" | "done";
  notes?: string;
}

export interface CustomReminder {
  id: string;
  title: string;
  dueDate: string;
  dueTime: string;
  channel: NotificationChannelId;
  linkedTaskId?: string;
  notes?: string;
  status: "scheduled" | "completed" | "archived";
  createdAt: string;
}

export interface PersonalRule {
  id: string;
  name: string;
  description: string;
  conditionSummary: string;
  actionSummary: string;
  enabled: boolean;
  approvalPolicy: "automatic_notice" | "ask_before_changing" | "hard_guardrail";
  thresholdValue?: number;
}

export type NotificationChannelId = "in_app" | "web_push" | "email" | "whatsapp" | "sms";

export interface NotificationChannelConfig {
  id: NotificationChannelId;
  label: string;
  description: string;
  setupStatus: "mock_ready" | "permission_needed" | "not_configured";
  enabled: boolean;
  optedIn: boolean;
  consentTimestamp?: string;
  consentScope?: string;
  destinationHint?: string;
  isPrimary?: boolean;
  isFallback?: boolean;
  allowedTypes: string[];
  policyNote: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  reason: string;
  type:
    | "deadline"
    | "escalation"
    | "appointment"
    | "follow_up"
    | "daily_plan"
    | "review"
    | "milestone"
    | "rule_notice";
  channel: NotificationChannelId;
  linkedRoute: string;
  linkedTaskId?: string;
  read: boolean;
  createdAt: string;
}

export interface DeliveryAttempt {
  id: string;
  jobId: string;
  idempotencyKey: string;
  notificationTitle: string;
  channel: NotificationChannelId;
  scheduledFor: string;
  status: "scheduled" | "mock_dispatched" | "not_configured_skipped" | "cancelled_completed" | "failed_mock";
  detail: string;
}

export interface FocusSession {
  id: string;
  taskId?: string;
  taskTitle: string;
  intention: string;
  plannedMinutes: number;
  elapsedSeconds: number;
  startedAt: string;
  endedAt?: string;
  completionNote?: string;
  parkedDistractions: string[];
}

export interface ReviewEntry {
  id: string;
  kind: "daily" | "weekly";
  date: string;
  wins: string[];
  unfinishedSummary: string;
  adjustmentNote: string;
  energyRating: 1 | 2 | 3 | 4 | 5;
}

export interface ExtractedCandidate {
  id: string;
  title: string;
  itemType: ItemType;
  lifeAreaId: string;
  dueDate?: string;
  plannedDate?: string;
  estimatedMinutes: number;
  priority: PriorityLevel;
  firstMove: string;
  reminderSuggestion: string;
  selected: boolean;
  possibleDuplicateOf?: { id: string; title: string; similarity: number };
  provenanceNotes: string[];
}

export interface InboxCapture {
  id: string;
  rawText: string;
  sourceType: "text" | "voice" | "url" | "distraction";
  attachmentLabel?: string;
  createdAt: string;
  triageStatus: "unprocessed" | "draft_ready" | "triaged" | "archived";
  candidates: ExtractedCandidate[];
}

export interface UserProfile {
  name: string;
  timezone: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  workStartHour: number;
  workEndHour: number;
  bufferMinutesPerDay: number;
  dailyPriorityCap: number;
  quietHoursStart: string;
  quietHoursEnd: string;
  maxDailyNotifications: number;
  notificationsPaused: boolean;
  adaptiveMode: AdaptiveMode;
  aiAssistanceEnabled: boolean;
  analyticsEnabled: boolean;
  onboardingCompleted: boolean;
}
