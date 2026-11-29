# Information Architecture — ANCHOR (V4)

## 1. Core Execution Loop
`UNLOAD → UNDERSTAND → ORGANIZE → PLAN → ACT → REMEMBER → REVIEW → ADAPT`

## 2. Desktop Navigation Shell
Left collapsible rail (`240px` expanded / compact icon rail on toggle):
- **Global Action:** Prominent `+ Add` button (opens Global Add menu & Quick/Full Create dialog) + `Cmd/Ctrl+K` Search / Command Palette + Contextual Assistant (`Ask ANCHOR`)
- **Primary:**
  - `Today` (`/today`) — Daily Command Center (Priorities, Next Action, Timeline, Needs Attention, Capacity rail)
  - `Inbox` (`/inbox`) — Capture & Triage, Gemini Brain Dump Review, URL/Multimodal Capture
  - `My Tasks` (`/tasks`) — Task views (`All active`, `Today`, `Upcoming`, `Overdue`, `Completed`), Task Drawer & `/tasks/[taskId]`
  - `Calendar` (`/calendar`) — Day/Agenda, Week, Month & Google Calendar sync status
- **Workspace:**
  - `Projects` (`/projects`, `/projects/[id]`) — Outcomes, Milestones, Blockers & Future-Me Checkpoint
  - `Focus` (`/focus`) — Active timer, Pause/Resume, Distraction Parking Lot, Session Finish
  - `Open Loops` (`/open-loops`) — Follow-ups, Waiting On, Promises, Replies Owed
  - `Life Admin` (`/life-admin`) — Bills, Errands, Renewals & Appointments
- **Personal:**
  - `Memory` (`/memory`, `/memory/[entryId]`) — Searchable Knowledge Library, Provenance & Natural-Language Recall
  - `Opportunities` (`/opportunities`, `/opportunities/[id]`) — Applications, Interviews, Eligibility & Deadlines
  - `Goals & Learning` (`/goals`, `/learning`) — Long-term Outcomes, Linked Projects, Skills & Neutral Routines
- **Review:**
  - `Insights & Reviews` (`/reviews`, `/reviews/daily`, `/reviews/weekly`, `/insights`) — Daily/Weekly Reset, Factual Insights, Adaptive Mode & Recovery (`/recovery`)
- **Bottom Utility Area:**
  - Integrations Status (`/settings/integrations`)
  - Notifications (`/notifications`)
  - Settings (`/settings`, `/settings/profile`, `/settings/preferences`, `/settings/notifications`, `/settings/personal-rules`, `/settings/privacy`) & Account Menu

## 3. Mobile Navigation Model (< 768px)
- Dedicated fixed bottom bar with safe-area inset padding (`5` slots max):
  - `Today` (`/today`)
  - `Inbox` (`/inbox`)
  - `Plan` (`/tasks` + `/calendar` switcher)
  - `Focus` (`/focus`)
  - `More` (opens full-height sheet grouping Projects, Open Loops, Life Admin, Memory, Opportunities, Goals & Learning, Insights & Reviews, Recovery, Integrations & Settings)
- Reachable floating/header `+ Add` action unobstructed by bottom nav.
