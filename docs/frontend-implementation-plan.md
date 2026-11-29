# Frontend Implementation Plan — ANCHOR (V4)

## Milestones

- **FE-0 (Completed):** Inspected workspace, verified backend endpoints/schemas, installed `geist` and `@tanstack/react-query`, authored V4 Design System, IA, Key Flows, Frontend API Integration Matrix, and this Plan.
- **FE-1 (Design Foundation & Shell):**
  - Load `GeistSans` / `GeistMono` in `src/app/layout.tsx`, apply V4 tokens in `src/app/globals.css`.
  - Build typed API client (`src/lib/api/client.ts`) + React Query provider + Auth/Workspace context replacing hardcoded Phase 1 mock state.
  - Build clean custom ANCHOR SVG brand mark + `src/components/ui/` primitives (Button, Badge, Card, Input, Select, Dialog, Drawer, Skeleton, EmptyState, StateBanner).
  - Build responsive `AppShell` (`DesktopSidebar`, `MobileBottomNav`, `MobileMoreSheet`, `TopBar`, `GlobalAddMenu` + Quick/Full Create modal, `CommandPalette`, `NotificationDrawer`, `AssistantPanel`).
- **FE-2 (Core Capture & Daily Execution):**
  - Upgrade `/auth`, `/onboarding`, `/today`, `/inbox`, `/tasks`, `/tasks/[id]`, `/recovery` to real API + React Query mutations, capacity math, inline lifecycle actions, separate Due vs Planned vs Reminder fields, AI brain-dump confirmation review.
- **FE-3 (Projects, Calendar & Focus):**
  - Upgrade `/projects`, `/projects/[id]`, `/calendar`, `/focus` to real API queries/mutations, Future-Me checkpoints, Week/Day/Month/Agenda views with Google event toggle, calm focus timer + distraction parking.
- **FE-4 (Personal Responsibility, Reviews & Insights):**
  - Upgrade `/open-loops`, `/memory`, add `/memory/[id]`, `/opportunities`, `/opportunities/[id]`, `/goals` + `/learning`, `/life-admin`, `/reviews` (+ `/reviews/daily`, `/reviews/weekly`, `/insights`), `/rules`.
- **FE-5 & FE-6 (Gemini, Google Ecosystem, Notifications & Settings):**
  - Full `Ask ANCHOR` Assistant drawer/panel with Grounded Search, URL Extract, Multimodal capture, Confirmation-Gated Tool Execution & AI Usage telemetry.
  - Dedicated Integrations Hub (`/settings/integrations`) + Settings sub-routes (`/settings/profile`, `/settings/preferences`, `/settings/notifications`, `/settings/privacy`, `/settings/personal-rules`) + `/notifications` delivery center.
- **FE-7 (Verification & Browser QA):**
  - Run `typecheck`, `lint`, `npm test`, `npm run build`.
  - Boot live Next.js server and exercise end-to-end flows across desktop (`1440x900`), tablet (`768x1024`), and mobile (`390x844`) viewports in the browser subagent, capture screenshots, fix any overflow/contrast/UX issues, and report truthful results.
