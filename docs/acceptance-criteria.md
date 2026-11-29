# Acceptance Criteria & Phase 1 Test Plan — ANCHOR

## 1. Phase 1 Definition of Done

Phase 1 is complete and ready for user review only when all criteria below are verified:

1. **All 23 Milestone Screens & Flows Implemented & Navigable:**
   - Onboarding (`/onboarding`), Today (`/`, `/today`), Global `+ Add` Studio (Quick Capture, Structured Manual Add, Add-Another, Multi-Item Batch), Inbox Triage (`/inbox`), Tasks & Detail (`/tasks`, `/tasks/[id]`), Projects & Command Center (`/projects`, `/projects/[id]`), Calendar (`/calendar`), Focus & First Move (`/focus`), Open Loops (`/open-loops`), Memory Vault (`/memory`), Opportunities (`/opportunities`, `/opportunities/[id]`), Reviews (`/reviews`), Notifications & Channels (`/notifications`), Adaptive Modes & Recovery (`/recovery` + global switcher), Personal Rules (`/rules`), Goals & Learning (`/goals`), Life Admin (`/life-admin`), Settings, Custom Taxonomy & Privacy (`/settings`), and resilient states (Empty, Loading, Error, Offline, Permission-Denied, Not-Configured).
2. **Real Prototype Interactivity & Non-AI Manual CRUD (Zero Dead Controls):**
   - First-time user can manually create a task, event, note, project, commitment (open loop), goal, and reminder; edit each one; add custom tags or a custom life area; and find the saved records again without using AI.
   - `Save`, `Save & Add Another`, `Complete`, `Archive`, `Restore`, and `Delete` (confirmed) are clearly distinguished and functional.
   - Quick Capture saves raw text immediately and runs Mock AI split/triage.
   - Tasks can be created, edited, duplicated, completed, split into subtasks, snoozed, postponed with slip reason, archived, restored, and deleted.
   - Projects track milestones, blockers, next action, and editable Future Me checkpoints.
   - Calendar switches Day/Week/Month, creates/edits/deletes blocks, and distinguishes Events, Hard Deadlines, and Planned Work Sessions.
   - Focus session timer starts, pauses, resumes, finishes, logs Distraction Parking Lot items directly to Inbox, and saves checkpoints.
   - Personal Rules toggle, edit parameters, and dry-run against current prototype state.
   - Notification settings accurately show `Mock Test Mode` / `Permission Needed` / `Not Configured` and simulate test dispatches into the Delivery Attempt Log.
3. **Quality Gates:**
   - `npm run lint` passes.
   - `npm run typecheck` (`tsc --noEmit`) passes.
   - `npm test` (Vitest domain & parser unit tests) passes.
   - `npm run build` (Next.js production build) passes.
4. **Browser QA:**
   - Live app inspected in a real browser at Desktop (`1440x900`) and Mobile (`390x844`) viewports with zero console/page errors, zero horizontal overflow, verified navigation, and responsive layout checks.

---

## 2. Phase 1 Automated Test Plan (`tests/`)

| Suite | Target Module | Assertions |
| :--- | :--- | :--- |
| `capacity.test.ts` | `domain/capacity.ts` | Available minutes calculation, buffer subtraction, overload detection, short-window task matching |
| `mock-parser.test.ts` | `domain/mock-parser.ts` | Multi-clause brain-dump splitting, due vs planned date separation, duplicate similarity detection, raw text preservation |
| `rules-engine.test.ts` | `domain/rules-engine.ts` | Priority cap rule, missing project next-action alert, 2x postponement breakdown prompt |
| `adaptive-mode.test.ts` | `domain/adaptive-mode.ts` | Focus/Low-Energy/Overload filtering, Minimum Viable Day generation without moving hard deadlines |
