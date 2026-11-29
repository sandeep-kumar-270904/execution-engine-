"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  FolderKanban,
  Home,
  ListPlus,
  Mic,
  Paperclip,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { apiClient } from "@/lib/api/client";
import type {
  CalendarBlock,
  ItemType,
  LifeAdminItem,
  MemoryRecord,
  NotificationChannelId,
  OpenLoop,
  PriorityLevel,
} from "@/domain/models";
import { Badge, Button } from "@/components/ui/Primitives";
import { TagPicker } from "@/components/ui/TagPicker";
import {
  type GlobalAddRecordType,
  type GlobalAddTab,
  useAnchor,
} from "@/services/state/AnchorProvider";

const RECORD_TYPES: {
  id: GlobalAddRecordType;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: "task", label: "Task / Deadline", icon: CheckSquare },
  { id: "event", label: "Event / Session", icon: Calendar },
  { id: "reminder", label: "Reminder", icon: Bell },
  { id: "project", label: "Project", icon: FolderKanban },
  { id: "note", label: "Note / Decision", icon: BookOpen },
  { id: "open_loop", label: "Commitment / Loop", icon: RefreshCw },
  { id: "goal", label: "Goal", icon: Target },
  { id: "routine", label: "Habit / Routine", icon: Sparkles },
  { id: "opportunity", label: "Opportunity", icon: Briefcase },
  { id: "life_admin", label: "Bill / Purchase / Admin", icon: Home },
];

export function QuickCaptureModal() {
  const router = useRouter();
  const {
    state,
    actions,
    quickCaptureOpen,
    setQuickCaptureOpen,
    addModalTab,
    setAddModalTab,
    addModalRecordType,
    setAddModalRecordType,
    preservedDraftTitle,
    setPreservedDraftTitle,
  } = useAnchor();

  // Quick Capture state
  const [quickText, setQuickText] = useState("");
  const [attachmentLabel, setAttachmentLabel] = useState("");
  const [voiceActive, setVoiceActive] = useState(false);

  // Manual Structured Add state
  const [title, setTitle] = useState(preservedDraftTitle);
  const [showOptional, setShowOptional] = useState(false);
  const [lifeAreaId, setLifeAreaId] = useState(state.lifeAreas[0]?.id ?? "area-personal");
  const [newLifeAreaName, setNewLifeAreaName] = useState("");
  const [showNewAreaInput, setShowNewAreaInput] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [notes, setNotes] = useState("");

  // Type-specific fields
  const [taskSubtype, setTaskSubtype] = useState<ItemType>("task");
  const [priority, setPriority] = useState<PriorityLevel>("medium");
  const [plannedDate, setPlannedDate] = useState(state.todayDate);
  const [dueDate, setDueDate] = useState("");
  const [estMinutes, setEstMinutes] = useState(25);
  const [firstMove, setFirstMove] = useState("");

  const [eventKind, setEventKind] = useState<CalendarBlock["kind"]>("event");
  const [startTime, setStartTime] = useState("16:00");
  const [endTime, setEndTime] = useState("17:00");
  const [reminderChannel, setReminderChannel] = useState<NotificationChannelId>("in_app");

  const [noteKind, setNoteKind] = useState<MemoryRecord["kind"]>("note");
  const [loopKind, setLoopKind] = useState<OpenLoop["kind"]>("promise_owed");
  const [personOrOrg, setPersonOrOrg] = useState("");
  const [adminCategory, setAdminCategory] = useState<LifeAdminItem["category"]>("purchase");
  const [amountLabel, setAmountLabel] = useState("");
  const [anchorCue, setAnchorCue] = useState("");

  // Batch Manual Add state
  const [batchLines, setBatchLines] = useState("");
  const [batchType, setBatchType] = useState<ItemType>("task");
  const [batchAreaId, setBatchAreaId] = useState(state.lifeAreas[0]?.id ?? "area-personal");

  const [error, setError] = useState("");
  const [savedBanner, setSavedBanner] = useState("");

  if (!quickCaptureOpen) return null;

  const currentTitle = title || preservedDraftTitle;

  const resetManualFieldsOnly = () => {
    setTitle("");
    setPreservedDraftTitle("");
    setNotes("");
    setFirstMove("");
    setPersonOrOrg("");
    setAmountLabel("");
    setAnchorCue("");
    setSelectedTags([]);
    setDueDate("");
    setError("");
  };

  const handleClose = () => {
    if (currentTitle.trim()) {
      setPreservedDraftTitle(currentTitle);
    }
    setError("");
    setSavedBanner("");
    setQuickCaptureOpen(false);
  };

  const handleQuickSave = async (parseImmediately: boolean) => {
    if (!quickText.trim()) {
      setError("Write a thought, task, deadline, or reminder first.");
      return;
    }
    setError("");
    const sourceType = voiceActive ? "voice" : "text";
    if (!parseImmediately) {
      actions.captureThought(quickText, sourceType, attachmentLabel.trim() || undefined);
    } else {
      try {
        const saved = await apiClient.post<{ id: string }>("/api/inbox", {
          rawText: quickText.trim(),
          sourceType,
          attachmentLabel: attachmentLabel.trim() || undefined,
        });
        await apiClient.post("/api/ai/organize", {
          rawText: quickText.trim(),
          referenceDate: state.todayDate,
          captureId: saved.id,
        }).catch(() => undefined);
        actions.resetDemoState();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save capture.");
        return;
      }
    }
    setQuickText("");
    setAttachmentLabel("");
    setVoiceActive(false);
    setQuickCaptureOpen(false);
    router.push("/inbox");
  };

  const saveStructuredRecord = (addAnother: boolean) => {
    const cleanTitle = currentTitle.trim();
    if (!cleanTitle) {
      setError("Please enter a title before saving.");
      return;
    }
    setError("");

    switch (addModalRecordType) {
      case "task":
        actions.addTask({
          title: cleanTitle,
          description: notes.trim() || undefined,
          itemType: taskSubtype,
          status: "planned",
          priority,
          energy: "medium",
          lifeAreaId,
          plannedDate: plannedDate || undefined,
          dueDate: dueDate || undefined,
          estimatedMinutes: Math.max(5, estMinutes),
          tags: selectedTags,
          firstMove: firstMove.trim() || undefined,
          reminderOffsets: dueDate ? ["-1d", "-2h"] : [],
          subtasks: [],
          dependsOnIds: [],
          provenance: {
            title: "user_entered",
            dueDate: dueDate ? "user_entered" : undefined,
            plannedDate: plannedDate ? "user_entered" : undefined,
            estimatedMinutes: "user_entered",
          },
        });
        break;
      case "event":
        actions.addCalendarBlock({
          title: cleanTitle,
          kind: eventKind,
          date: plannedDate || state.todayDate,
          startTime,
          endTime: eventKind === "hard_deadline" ? startTime : endTime,
          lifeAreaId,
          location: notes.trim() || undefined,
          isFixed: eventKind === "event" || eventKind === "hard_deadline",
        });
        break;
      case "reminder":
        actions.addCustomReminder({
          title: cleanTitle,
          dueDate: plannedDate || state.todayDate,
          dueTime: startTime,
          channel: reminderChannel,
          notes: notes.trim() || undefined,
          status: "scheduled",
        });
        break;
      case "project":
        actions.addProject({
          title: cleanTitle,
          purpose: notes.trim() || "User-created project.",
          desiredOutcome: firstMove.trim() || "Define key milestones and next action.",
          status: "active",
          lifeAreaId,
          targetDate: dueDate || undefined,
          lastWorkedAt: new Date().toISOString(),
          blockers: [],
          milestones: [],
          links: [],
          checkpoint: {
            whatWasDone: "Project created manually.",
            whereStopped: "Ready for first step.",
            whatRemains: "Define next concrete action.",
            exactNextAction: firstMove.trim() || "Outline 3 milestones.",
            updatedAt: new Date().toISOString(),
          },
        });
        break;
      case "note":
        actions.addMemoryRecord({
          kind: noteKind,
          title: cleanTitle,
          content: notes.trim() || cleanTitle,
          rationale: noteKind === "decision" ? firstMove.trim() || undefined : undefined,
          sourceLabel: "Manual Entry",
          lifeAreaId,
          tags: selectedTags.length > 0 ? selectedTags : [noteKind],
        });
        break;
      case "open_loop":
        actions.addOpenLoop({
          kind: loopKind,
          title: cleanTitle,
          personOrOrg: personOrOrg.trim() || "Self / Contact TBD",
          context: notes.trim() || "Manually added commitment.",
          expectedDate: plannedDate || undefined,
          nextAction: firstMove.trim() || "Follow up as planned.",
          status: "open",
        });
        break;
      case "goal":
        actions.addGoal({
          title: cleanTitle,
          horizon: "quarter",
          lifeAreaId,
          whyItMatters: notes.trim() || "Personal priority.",
          linkedProjectIds: [],
          progressPercent: 0,
        });
        break;
      case "routine":
        actions.addRoutine({
          title: cleanTitle,
          anchorCue: anchorCue.trim() || "Connect to an existing daily anchor.",
          cadence: "Daily",
          estimatedMinutes: Math.max(5, estMinutes),
          completedToday: false,
          lifeAreaId,
        });
        break;
      case "opportunity":
        actions.addOpportunity({
          category: "internship",
          organization: personOrOrg.trim() || "Organization TBD",
          roleTitle: cleanTitle,
          location: "TBD",
          deadlineDate: dueDate || plannedDate || state.todayDate,
          stage: "saved",
          eligibilityNotes: [{ text: "Verify eligibility criteria", verifiedByUser: false }],
          requiredDocs: [{ name: "Resume", ready: false }],
          nextStep: firstMove.trim() || "Review requirements and prepare docs.",
          notes: notes.trim() || undefined,
        });
        break;
      case "life_admin":
        actions.addLifeAdminItem({
          category: adminCategory,
          title: cleanTitle,
          dueDate: dueDate || plannedDate || state.todayDate,
          amountLabel: amountLabel.trim() || undefined,
          isManualEstimate: Boolean(amountLabel.trim()),
          status: "upcoming",
          notes: notes.trim() || undefined,
        });
        break;
    }

    if (addAnother) {
      resetManualFieldsOnly();
      setSavedBanner(`Saved "${cleanTitle}". Ready for the next item.`);
      setTimeout(() => setSavedBanner(""), 3500);
    } else {
      resetManualFieldsOnly();
      setSavedBanner("");
      setQuickCaptureOpen(false);
    }
  };

  const handleBatchSave = () => {
    const lines = batchLines
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setError("Enter at least one line item to add.");
      return;
    }
    actions.batchAddTasks(
      lines.map((line) => ({
        title: line,
        itemType: batchType,
        lifeAreaId: batchAreaId,
        plannedDate: state.todayDate,
      }))
    );
    setBatchLines("");
    setError("");
    setQuickCaptureOpen(false);
    router.push("/tasks");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#18283F]/40 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-add-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-[#E2E8F0] bg-[#F5F7FA] p-5 shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="global-add-title" className="text-lg font-semibold text-[#18283F]">
                Add or Capture
              </h2>
              <Badge tone="accent">Works Without AI</Badge>
            </div>
            <p className="text-xs text-[#5F6F84] mt-0.5">
              Choose structured manual entry, fast brain-dump capture, or multi-item batch add.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Add dialog"
            className="rounded-lg p-1.5 text-[#5F6F84] hover:bg-[#EEF2F7] hover:text-[#18283F] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5 rounded-xl border border-[#E2E8F0] bg-white p-1">
          {(
            [
              { id: "manual", label: "Add Specific Item", icon: Plus },
              { id: "quick", label: "Quick Capture (Brain Dump)", icon: Sparkles },
              { id: "batch", label: "Add Multiple Items", icon: ListPlus },
            ] as { id: GlobalAddTab; label: string; icon: React.ElementType }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = addModalTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setAddModalTab(tab.id);
                  setError("");
                }}
                className={`flex flex-1 min-w-[140px] min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active ? "bg-[#18283F] text-white" : "text-[#5F6F84] hover:bg-[#EEF2F7]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {savedBanner && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#BFE2DB] bg-[#E7F4F1] px-3 py-2 text-xs font-medium text-[#19564F]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedBanner}</span>
          </div>
        )}

        {preservedDraftTitle && addModalTab === "manual" && !title && (
          <p className="mt-2 text-[11px] text-[#3659C5]">
            Restored your unsaved draft title automatically.
          </p>
        )}

        {/* TAB 1: STRUCTURED MANUAL FORM */}
        {addModalTab === "manual" && (
          <div className="mt-4 space-y-4">
            {/* Record Type Chooser */}
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                What would you like to add?
              </span>
              <div className="flex flex-wrap gap-1.5">
                {RECORD_TYPES.map((rt) => {
                  const Icon = rt.icon;
                  const active = addModalRecordType === rt.id;
                  return (
                    <button
                      key={rt.id}
                      type="button"
                      onClick={() => setAddModalRecordType(rt.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "border-[#456DE5] bg-[#EAF0FF] text-[#18283F]"
                          : "border-[#E2E8F0] bg-white text-[#5F6F84] hover:bg-[#EEF2F7]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 text-[#456DE5]" />
                      {rt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Minimal Required Field */}
            <div>
              <label htmlFor="manual-add-title" className="block text-xs font-medium text-[#18283F] mb-1">
                Title *
              </label>
              <input
                id="manual-add-title"
                type="text"
                autoFocus
                value={currentTitle}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setPreservedDraftTitle(e.target.value);
                  if (error) setError("");
                }}
                placeholder={
                  addModalRecordType === "event"
                    ? "e.g. Mentor check-in"
                    : addModalRecordType === "reminder"
                    ? "e.g. Submit scholarship form at 5 PM"
                    : addModalRecordType === "note"
                    ? "e.g. API pagination decision"
                    : addModalRecordType === "project"
                    ? "e.g. Summer Research Paper"
                    : "Enter a clear title (details are optional)..."
                }
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#18283F] placeholder:text-[#64748B] focus:border-[#456DE5] focus:outline-none"
              />
              {error && <p className="mt-1 text-xs text-[#9F3D45]">{error}</p>}
            </div>

            {/* Essential type-specific quick row */}
            {addModalRecordType === "reminder" && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="rem-date" className="block text-xs font-medium text-[#18283F] mb-1">
                    Reminder Date
                  </label>
                  <input
                    id="rem-date"
                    type="date"
                    value={plannedDate}
                    onChange={(e) => setPlannedDate(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#18283F]"
                  />
                </div>
                <div>
                  <label htmlFor="rem-time" className="block text-xs font-medium text-[#18283F] mb-1">
                    Time
                  </label>
                  <input
                    id="rem-time"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm font-mono text-[#18283F]"
                  />
                </div>
                <div>
                  <label htmlFor="rem-ch" className="block text-xs font-medium text-[#18283F] mb-1">
                    Channel
                  </label>
                  <select
                    id="rem-ch"
                    value={reminderChannel}
                    onChange={(e) => setReminderChannel(e.target.value as NotificationChannelId)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#18283F]"
                  >
                    <option value="in_app">In-App</option>
                    <option value="email">Email</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="web_push">Browser Web Push</option>
                  </select>
                </div>
              </div>
            )}

            {addModalRecordType === "event" && (
              <div className="grid gap-3 sm:grid-cols-4">
                <select
                  aria-label="Event kind"
                  value={eventKind}
                  onChange={(e) => setEventKind(e.target.value as CalendarBlock["kind"])}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#18283F]"
                >
                  <option value="event">Fixed Event</option>
                  <option value="work_session">Planned Session</option>
                  <option value="hard_deadline">Hard Deadline</option>
                  <option value="buffer">Buffer / Break</option>
                </select>
                <input
                  type="date"
                  aria-label="Event date"
                  value={plannedDate}
                  onChange={(e) => setPlannedDate(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#18283F]"
                />
                <input
                  type="time"
                  aria-label="Start time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm font-mono text-[#18283F]"
                />
                <input
                  type="time"
                  aria-label="End time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm font-mono text-[#18283F]"
                />
              </div>
            )}

            {(addModalRecordType === "open_loop" || addModalRecordType === "opportunity") && (
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={personOrOrg}
                  onChange={(e) => setPersonOrOrg(e.target.value)}
                  placeholder={
                    addModalRecordType === "open_loop"
                      ? "Person or organization..."
                      : "Organization / Company..."
                  }
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                />
                {addModalRecordType === "open_loop" ? (
                  <select
                    aria-label="Loop kind"
                    value={loopKind}
                    onChange={(e) => setLoopKind(e.target.value as OpenLoop["kind"])}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                  >
                    <option value="promise_owed">Promise Owed</option>
                    <option value="reply_owed">Reply Owed</option>
                    <option value="follow_up">Follow-Up</option>
                    <option value="waiting_on">Waiting On</option>
                    <option value="occasion">Occasion / Birthday</option>
                  </select>
                ) : (
                  <input
                    type="date"
                    aria-label="Opportunity deadline"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                  />
                )}
              </div>
            )}

            {addModalRecordType === "life_admin" && (
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  aria-label="Life admin category"
                  value={adminCategory}
                  onChange={(e) => setAdminCategory(e.target.value as LifeAdminItem["category"])}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                >
                  <option value="purchase">Purchase</option>
                  <option value="bill">Bill Reminder</option>
                  <option value="subscription">Subscription</option>
                  <option value="document_expiry">Document Expiry</option>
                  <option value="errand">Errand</option>
                  <option value="appointment">Appointment</option>
                </select>
                <input
                  type="date"
                  aria-label="Due date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                />
                <input
                  type="text"
                  value={amountLabel}
                  onChange={(e) => setAmountLabel(e.target.value)}
                  placeholder="Manual estimate note..."
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                />
              </div>
            )}

            {addModalRecordType === "note" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  aria-label="Memory record kind"
                  value={noteKind}
                  onChange={(e) => setNoteKind(e.target.value as MemoryRecord["kind"])}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                >
                  <option value="note">Note / Idea</option>
                  <option value="decision">Decision Record</option>
                  <option value="link">Link / Reference</option>
                </select>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Details or context..."
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
                />
              </div>
            )}

            {addModalRecordType === "routine" && (
              <input
                type="text"
                value={anchorCue}
                onChange={(e) => setAnchorCue(e.target.value)}
                placeholder="Anchor cue (e.g. Right after morning tea...)"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              />
            )}

            {/* Expandable Optional Details */}
            <button
              type="button"
              onClick={() => setShowOptional((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#456DE5] hover:underline cursor-pointer"
            >
              {showOptional ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              {showOptional ? "Hide optional details" : "Add optional details (dates, life area, tags, notes)"}
            </button>

            {showOptional && (
              <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
                {addModalRecordType === "task" && (
                  <div className="grid gap-2.5 sm:grid-cols-4 text-xs">
                    <select
                      aria-label="Task subtype"
                      value={taskSubtype}
                      onChange={(e) => setTaskSubtype(e.target.value as ItemType)}
                      className="rounded-lg border border-[#CBD5E1] bg-[#F5F7FA] px-2.5 py-1.5 text-[#18283F]"
                    >
                      <option value="task">Task</option>
                      <option value="deadline">Hard Deadline</option>
                      <option value="follow_up">Follow-Up</option>
                      <option value="waiting_on">Waiting On</option>
                      <option value="promise">Promise</option>
                    </select>
                    <select
                      aria-label="Priority"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                      className="rounded-lg border border-[#CBD5E1] bg-[#F5F7FA] px-2.5 py-1.5 text-[#18283F]"
                    >
                      <option value="low">Low priority</option>
                      <option value="medium">Medium priority</option>
                      <option value="high">High priority</option>
                      <option value="critical">Critical</option>
                    </select>
                    <input
                      type="date"
                      aria-label="Planned date"
                      value={plannedDate}
                      onChange={(e) => setPlannedDate(e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] bg-[#F5F7FA] px-2.5 py-1.5 text-[#18283F]"
                    />
                    <input
                      type="date"
                      aria-label="Hard due date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] bg-[#F5F7FA] px-2.5 py-1.5 text-[#18283F]"
                    />
                  </div>
                )}

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="opt-area" className="text-xs font-medium text-[#18283F]">
                        Life Area
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowNewAreaInput((v) => !v)}
                        className="text-[11px] font-medium text-[#456DE5] hover:underline cursor-pointer"
                      >
                        + New Life Area
                      </button>
                    </div>
                    <select
                      id="opt-area"
                      value={lifeAreaId}
                      onChange={(e) => setLifeAreaId(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F5F7FA] px-2.5 py-1.5 text-xs text-[#18283F]"
                    >
                      {state.lifeAreas.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    {showNewAreaInput && (
                      <div className="mt-1.5 flex gap-1.5">
                        <input
                          type="text"
                          value={newLifeAreaName}
                          onChange={(e) => setNewLifeAreaName(e.target.value)}
                          placeholder="Area name..."
                          className="flex-1 rounded-lg border border-[#CBD5E1] px-2 py-1 text-xs text-[#18283F]"
                        />
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            if (!newLifeAreaName.trim()) return;
                            const area = actions.addLifeArea({
                              name: newLifeAreaName.trim(),
                              color: "#456DE5",
                              description: "Custom life area",
                            });
                            setLifeAreaId(area.id);
                            setNewLifeAreaName("");
                            setShowNewAreaInput(false);
                          }}
                        >
                          Add
                        </Button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="opt-est" className="block text-xs font-medium text-[#18283F] mb-1">
                      Duration (min) / First Move
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="opt-est"
                        type="number"
                        min={5}
                        step={5}
                        value={estMinutes}
                        onChange={(e) => setEstMinutes(Number(e.target.value))}
                        className="w-20 rounded-lg border border-[#CBD5E1] bg-[#F5F7FA] px-2 py-1.5 text-xs font-mono text-[#18283F]"
                      />
                      <input
                        type="text"
                        value={firstMove}
                        onChange={(e) => setFirstMove(e.target.value)}
                        placeholder="First small step..."
                        className="flex-1 rounded-lg border border-[#CBD5E1] bg-[#F5F7FA] px-2.5 py-1.5 text-xs text-[#18283F]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#18283F] mb-1">Custom Tags</span>
                  <TagPicker selectedTags={selectedTags} onChange={setSelectedTags} />
                </div>

                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional notes, context, or link..."
                  className="w-full rounded-lg border border-[#CBD5E1] bg-[#F5F7FA] px-3 py-2 text-xs text-[#18283F]"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E2E8F0] pt-4">
              <Button variant="ghost" size="sm" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => saveStructuredRecord(true)}
              >
                Save &amp; Add Another
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => saveStructuredRecord(false)}
              >
                Save
              </Button>
            </div>
          </div>
        )}

        {/* TAB 2: QUICK CAPTURE (BRAIN DUMP) */}
        {addModalTab === "quick" && (
          <div className="mt-4 space-y-3">
            <textarea
              value={quickText}
              onChange={(e) => {
                setQuickText(e.target.value);
                if (error) setError("");
              }}
              rows={4}
              autoFocus
              placeholder="e.g. I need to submit my assignment by Wednesday, call my friend tomorrow, apply for that internship and work on my portfolio this weekend."
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-3 text-sm text-[#18283F] placeholder:text-[#64748B] focus:border-[#456DE5] focus:outline-none"
            />
            {error && <p className="text-xs text-[#9F3D45]">{error}</p>}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setVoiceActive((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                  voiceActive
                    ? "border-[#456DE5] bg-[#EAF0FF] text-[#3659C5]"
                    : "border-[#CBD5E1] bg-white text-[#5F6F84] hover:bg-[#EEF2F7]"
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                {voiceActive ? "Source: Voice Note" : "Mark as Voice Note"}
              </button>

              <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                <Paperclip className="h-3.5 w-3.5 text-[#5F6F84] shrink-0" />
                <input
                  type="text"
                  value={attachmentLabel}
                  onChange={(e) => setAttachmentLabel(e.target.value)}
                  placeholder="Optional link or reference label..."
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#18283F]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E2E8F0] pt-4">
              <Button variant="secondary" size="sm" onClick={() => handleQuickSave(false)}>
                Save Raw to Inbox
              </Button>
              <Button variant="primary" size="sm" onClick={() => handleQuickSave(true)}>
                <Sparkles className="h-3.5 w-3.5" />
                Save &amp; Organize Drafts
              </Button>
            </div>
          </div>
        )}

        {/* TAB 3: BATCH MANUAL ADD */}
        {addModalTab === "batch" && (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-[#5F6F84]">
              Enter multiple items manually (one per line). Saved straight to your plan with zero AI dependency.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                aria-label="Batch item type"
                value={batchType}
                onChange={(e) => setBatchType(e.target.value as ItemType)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              >
                <option value="task">Tasks</option>
                <option value="deadline">Hard Deadlines</option>
                <option value="follow_up">Follow-Ups</option>
              </select>
              <select
                aria-label="Batch life area"
                value={batchAreaId}
                onChange={(e) => setBatchAreaId(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#18283F]"
              >
                {state.lifeAreas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={5}
              value={batchLines}
              onChange={(e) => {
                setBatchLines(e.target.value);
                if (error) setError("");
              }}
              placeholder={"Email mentor about thesis outline\nBuy replacement USB-C cable\nPrepare 2 behavioral STAR stories"}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#18283F]"
            />
            {error && <p className="text-xs text-[#9F3D45]">{error}</p>}
            <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
              <Button variant="ghost" size="sm" onClick={handleClose}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleBatchSave}>
                Add All Items
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
