# Product Requirements Document (PRD) — ANCHOR

## 1. Purpose & Scope

This PRD defines the functional and non-functional requirements for **ANCHOR**, a Hybrid Personal Life Operating System. Requirements tagged **[P1]** are implemented interactively with mock data in Phase 1; **[P2+]** require backend/AI/provider implementation in Phases 2–6.

---

## 2. Core Execution Engine Requirements

1. **Personal Execution Engine [P1/P2]:** Maintain authoritative state for Life Areas, Goals, Projects, Milestones, Checkpoints, Tasks, Subtasks, Time Blocks, Open Loops, Memory Records, Opportunities, Reviews, and User Preferences.
2. **Workflow / DAG / Job Execution Engine [P1 UI / P4 Engine]:** Support durable scheduled jobs, multi-step dependencies, idempotency keys, retries with exponential backoff, state re-validation prior to side effects, cancellation on record completion/reschedule, and timezone-aware execution.
3. **AI Agent / Tool Execution Engine [P1 Mock / P3 Live]:** Support brain-dump extraction, multi-item splitting, ambiguity flagging, First-Move breakdown, context recall with source citations, and typed tool execution gated by safety tiers (read-only, low-risk draft, confirm-important, confirm-external).

---

## 3. Functional Requirements by Module

### 3.1 Onboarding & Preferences (`/onboarding`) [P1]
- Configure display name, primary timezone, active hours, buffer defaults, daily priority cap (default 3), and initial Life Areas.
- Choose notification preferences preview and initial Adaptive Mode.
- Allow skipping directly to Today with sensible editable defaults.

### 3.2 Universal Quick Capture & Brain Inbox (`/inbox` + Global Modal) [P1]
- Single low-friction input supporting long natural-language brain dumps, optional attachment/link metadata, and voice-input UI placeholder (with text always primary).
- Save raw input + timestamp immediately before any AI processing.
- Mock/AI parser splits multi-intent text into candidate structured items (tasks, deadlines, open loops, opportunities, notes), tagging each field as `user-entered`, `extracted`, or `AI estimate`.
- Duplicate detection alert proposing merge/link rather than silent overwrite.
- Triage screen allowing edit, accept, discard, or save-as-raw-inbox item without forcing category/date/project.

### 3.3 Today / Daily Command Center (`/today`, `/`) [P1]
- Calm greeting, current date/timezone, active Adaptive Mode indicator, and universal capture bar.
- Capacity meter showing committed hours vs. realistic available window (accounting for buffers/fixed blocks) with clear overload explanation.
- Top Priorities (default cap 3, editable), Next Scheduled Action with direct **Start / First Move** CTA, Today's Sessions & Appointments, Quick Wins fitting short windows (e.g., 10–20 min), Upcoming Deadlines & Risk Flags, Active Projects & Waiting-On highlights, and Daily Reset trigger.

### 3.4 Tasks & Commitments (`/tasks`, `/tasks/[id]`) [P1]
- Types: `task`, `subtask`, `event`, `deadline`, `recurring`, `routine`, `habit`, `note`, `idea`, `promise`, `follow_up`, `waiting_on`, `opportunity`.
- Lifecycle states: `inbox`, `planned`, `in_progress`, `waiting`, `completed`, `cancelled`, `archived`.
- Distinct **Hard Due Date/Time** vs. **Planned Work Date/Time**.
- Attributes: priority, estimated duration, actual duration, energy level (`low` | `medium` | `high`), context tags, life area, project link, dependencies, recurrence rule, reminder offsets, and immutable activity history.
- Actions: complete, split into subtasks, snooze, postpone (recording optional non-judgmental slip reason), reschedule, archive, delete (with confirmation).

### 3.5 Projects & Project Command Center (`/projects`, `/projects/[id]`) [P1]
- Fields: purpose, desired outcome, status, life area, target date, observable health signal (`on_track` | `needs_attention` | `stalled`) with explicit explanation (e.g., "No next action set" or "12 days since last work session").
- Contains Milestones, Tasks, Dependencies/Blockers, Notes/Links/Decisions, Current Next Action, and **Future Me Checkpoint** (what was done, where work stopped, what remains, exact next step).
- Project Revival flow for stalled projects (3-step guided restart).

### 3.6 Time Intelligence & Calendar (`/calendar`) [P1]
- Day, Week, and Month views.
- Visual distinction between **Fixed Events**, **Hard Deadlines**, and **Planned Work Sessions**.
- Availability windows, buffers, commute/prep blocks, conflict detection, and overload warnings.
- Window-fitting suggestions ("You have 25 min free at 16:00 — 2 quick tasks fit here").

### 3.7 First-Move, Focus & Attention Management (`/focus`) [P1]
- **First-Move Engine:** breaks vague/overwhelming task into a concrete micro-step + 5-min or 10-min starter toggle.
- Flexible focus timer (custom duration, pause, resume, finish — not locked to 25-min Pomodoro).
- Session intention input, live **Distraction Parking Lot** (saves captured thoughts directly to Inbox without leaving Focus), **Resume Where I Left** checkpoint display, and calm post-session completion/checkpoint update.

### 3.8 Adaptive Modes & Recovery Engine (Global Switcher + `/recovery`) [P1]
- Five modes: `Normal`, `Focus`, `Low-Energy`, `Overload`, `Recovery`.
- Each mode dynamically adapts the Today view density, task filtering, and recommended actions.
- Slippage & Recovery flow: captures optional reason (`forgot`, `not_enough_time`, `did_not_know_how_to_start`, `too_large`, `waiting_on_someone`, `higher_priority_came_up`, `no_longer_needed`, `other`) and constructs a **Minimum Viable Day** or realistic reschedule plan without shaming.

### 3.9 Open Loops & Relationship Commitments (`/open-loops`) [P1]
- Dedicated tracking for promises owed, messages/emails to reply to, follow-ups after interviews/meetings, and `waiting-on` items (person/org, expected response date, next nudge/follow-up action) plus optional birthdays/occasions.

### 3.10 Personal Memory & Knowledge Vault (`/memory`) [P1]
- Stores notes, ideas, reference links, and **Decision Records** (date, context, decision, rationale, linked project/goal).
- Instant exact & filtered search across records, displaying provenance/source and timestamps. User-editable, exportable, and deletable.

### 3.11 Opportunity Tracker (`/opportunities`, `/opportunities/[id]`) [P1]
- Tracks jobs, internships, placements, scholarships, competitions, and events.
- Fields: organization, role/title, location, source URL, captured date, stage (`saved` | `preparing` | `applied` | `interviewing` | `offer` | `closed`), hard deadline, unverified-until-reviewed eligibility checklist, required documents, prep tasks, and follow-ups.

### 3.12 Insights & Reviews (`/reviews`) [P1]
- Interactive Daily Reset and Weekly Review checklists.
- Displays completed work, repeatedly postponed items (linked to actual records), deadline radar, planned vs. actual time, and non-judgmental pattern observations. Can be hidden/disabled in Privacy & Preferences.

### 3.13 Notification Center & Multi-Channel Settings (`/notifications`) [P1 UI / P4 Engine]
- In-app notification inbox with snooze/complete/open/reschedule actions.
- Channel configuration & honest status badges (`Not Configured`, `Mock Test Mode`, `Permission Needed`, `Opted In`) for In-App, Browser/PWA Push, Email, Official WhatsApp Business API, and Optional SMS.
- Controls for verified email/phone placeholder, explicit opt-in consent log, primary/fallback order, per-type routing, reminder offsets, quiet hours, frequency caps, pause-all switch, mock test dispatch, and delivery attempt log.

### 3.14 Personal Rules & Automation (`/rules`) [P1]
- Deterministic, transparent, toggleable, editable, and testable rules (e.g., priority cap, Sunday weekly review protection, missing next-action alert, 2x-postpone breakdown prompt, quiet hours).
- Displays rule condition, action, approval policy, and dry-run test preview against current mock data.

### 3.15 Goals, Skills & Learning (`/goals`) [P1]
- Long-term goals mapped to Life Areas, active Projects, Milestones, and Skills/Learning items (courses, reading, practice logs) plus anchor-linked routines/habits (without punitive streak counters) and a Goal Connection Map.

### 3.16 Life Administration (`/life-admin`) [P1 Scoped Preview]
- Errands/shopping, appointments, bills & subscription renewals (manual amounts, explicitly non-banking), document expiry reminders, travel packing, and home maintenance. No passwords, card numbers, or government IDs stored.

### 3.17 Settings, Profile, Privacy & Integrations (`/settings`) [P1]
- Profile & configurable branding preview, timezone/availability, AI transparency & opt-out controls, data export (JSON mock download), account deletion confirmation dialog, integration cards (Google Calendar, Email, WhatsApp Business — clearly marked `Not Connected` in Phase 1), custom Life Areas & Tags management, and a **Prototype State Inspector** to preview Empty, Loading, Error, Offline, Permission-Denied, and Not-Configured states cleanly.

### 3.18 Universal Add / Create / Edit / Customize Capability (Non-Negotiable) [P1]
- Persistent global **+ Add / Create** entry point in Desktop Sidebar, Top Bar, and thumb-friendly Mobile Bottom Navigation.
- Global chooser covering supported current-release types: Task / Deadline, Calendar Event / Work Session, Reminder, Project, Note / Idea / Decision, Open Loop (Promise / Reply / Follow-Up / Waiting-On), Goal / Routine, Opportunity, and Life Admin Reminder (Bill / Subscription / Purchase / Document Expiry / Errand).
- Three explicit input paths: **Quick Capture** (raw text/voice), **Add Specific Item** (title-first minimal structured form with expandable optional fields + `Save` and `Save & Add Another` + unsaved draft preservation), and **Add Multiple Items** (batch manual entry without AI).
- Full **Edit, Duplicate, Complete, Archive, Restore, and Delete (with confirmation)** lifecycle across tasks, events, projects, memories, open loops, goals/routines, opportunities, reminders, and life admin items.
- Custom **Life Areas** and **Tags** creation and management usable everywhere without AI.
