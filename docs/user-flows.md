# User Flows & Screen Map — ANCHOR

## 1. Screen Map (All 19 Phase 1 Milestone Screens)

| # | Route | Screen | Core Loop Stage |
| :--- | :--- | :--- | :--- |
| 1 | `/onboarding` | Onboarding & Initial Preferences | Setup / Personalize |
| 2 | `/today` (and `/`) | Today / Daily Command Center | PLAN / ACT |
| 3 | Global Modal + `/inbox` | Universal Quick Capture / Brain Dump | UNLOAD |
| 4 | `/inbox` | Inbox Triage & AI Draft Review | UNDERSTAND / ORGANIZE |
| 5 | `/tasks` & `/tasks/[id]` | Task List, Detail, Subtasks & History | ORGANIZE / ACT |
| 6 | `/projects` & `/projects/[id]` | Projects & Command Center + Checkpoint | REMEMBER / ACT |
| 7 | `/calendar` | Time Intelligence & Calendar (Day/Week/Month) | PLAN |
| 8 | `/focus` | Focus Mode, First Move & Parking Lot | ACT / REMEMBER |
| 9 | `/open-loops` | Open Loops, Promises & Waiting-On | REMEMBER |
| 10 | `/memory` | Memory Vault, Search & Decision History | REMEMBER |
| 11 | `/opportunities` & `/opportunities/[id]` | Opportunity Tracker & Prep Detail | ORGANIZE / ACT |
| 12 | `/reviews` | Daily Reset & Weekly Review | REVIEW |
| 13 | `/notifications` | Notification Center & Channel Settings | ACT / REMEMBER |
| 14 | Global Switcher + `/recovery` | Adaptive Modes & Recovery Planner | ADAPT |
| 15 | `/rules` | Personal Rules & Deterministic Automation | ADAPT / PLAN |
| 16 | `/goals` | Goals, Skills, Learning & Routines | ORGANIZE / REVIEW |
| 17 | `/life-admin` | Life Administration Overview (Scoped Preview) | ORGANIZE |
| 18 | `/settings` | Settings, Profile, Privacy & Integrations | System Control |
| 19 | Cross-cutting + `/settings#states` | Empty, Loading, Error, Offline, Permission-Denied, Not-Configured | Resilience |
| 20 | Global `+ Add` Studio | Global Add menu & quick-create chooser for supported record types | UNLOAD / ORGANIZE |
| 21 | Module forms + Global `+ Add` | Manual create/edit forms for tasks, events, reminders, projects, notes, commitments, goals | ORGANIZE / ACT |
| 22 | Global `+ Add` + `/inbox` | Add-another / multi-item manual capture & editable AI extraction review | UNLOAD / UNDERSTAND |
| 23 | `/settings#taxonomy` + inline pickers | Custom life-area, category & tag creation/management | System Control |

---

## 2. Core User Flows

### Flow A: Unload → Understand → Organize (Brain Dump Flow)
```text
[Any Screen: Click "Capture" / Press Ctrl+K or "C"]
   → [Quick Capture Modal / Inbox Input]
   → User enters raw text (or loads sample brain dump) & hits Save
   → Raw Capture persisted immediately in Inbox with timestamp
   → User clicks "Organize with Mock AI" (or keeps raw)
   → [Draft Triage Card List]
       - Shows original raw text alongside extracted items
       - Badges: [Extracted] vs [AI Estimate]
       - Duplicate warning if similar item exists (Merge / Keep Separate)
   → User edits/checks items → Clicks "Confirm Selected"
   → Items routed to Tasks, Open Loops, Opportunities, or Memory Vault
```

### Flow B: Plan → Act → Remember (Focus & First Move Flow)
```text
[Today Command Center]
   → Sees "Next Useful Action" + Capacity Bar (e.g. 4.5h / 6h realistic)
   → Clicks "Start" (or opens /focus)
   → If task is large/vague: [First Move Helper] proposes 5-min or 10-min starter
   → Focus Timer starts (flexible duration) + Intention recorded
   → Unrelated thought arises → Typed into [Distraction Parking Lot] → Saved to Inbox
   → User pauses or finishes → Prompted for [Future Me Checkpoint]
   → Checkpoint saved on Task/Project; actual time logged (optional)
```

### Flow C: Review → Adapt (Slippage & Recovery Flow)
```text
[Task Slips or User Feels Overwhelmed]
   → Clicks "Postpone" or switches Mode to [Overload] / [Recovery]
   → Selects optional non-judgmental reason (e.g., "Too large", "Forgot", "Waiting")
   → System adapts proposal:
       - "Too large" → Offers First-Move split
       - "Waiting" → Converts/links to Open Loop Waiting-On
       - "Not enough time" → Opens Capacity-aware Reschedule / Minimum Viable Day
   → User previews schedule changes (hard deadlines protected) → Confirms
```

### Flow D: Notification Preferences & Consent Flow (Phase 1 Mock / Phase 4 Live)
```text
[Notifications & Channels (/notifications)]
   → Views Channel Cards: In-App, Web Push, Email, WhatsApp Business, SMS
   → Each displays truthful status (Configured Mock / Permission Needed / Not Configured)
   → Clicks Channel → Reviews data/privacy disclosure → Toggles explicit Opt-In (records consent timestamp)
   → Configures quiet hours, reminder offsets (-3d, -1d, -2h), and frequency cap
   → Clicks "Send Mock Test Notification" → Simulates workflow job & logs attempt in Delivery Log
```
