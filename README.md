# ANCHOR — Hybrid Personal Life Operating System

> *Get everything out of your head. Understand what matters. Know the next useful step. Follow through. Recover when life changes.*

**Status:** Phase 0 (Planning & Architecture) & Phase 1 (Interactive Frontend Prototype with Mock Data)  
**Working Name:** ANCHOR (provisional; branding configurable via `src/config/brand.ts`)  
**Product Form:** Responsive Web App & Installable Progressive Web App (PWA), mobile-first and desktop-ready  

---

## What Is ANCHOR?

ANCHOR is a private, intelligent personal life operating system powered by a **Hybrid Personal Execution Engine**. It combines:

1. **Personal Execution Engine / Productivity OS (Core)** — Owns user goals, life areas, tasks, projects, checkpoints, routines, open loops, memory, daily capacity, and adaptive modes.
2. **Durable Workflow / DAG / Job Execution Engine (Reliability Layer)** — Owns timezone-aware scheduled reminders, recurring task generation, multi-step background workflows, idempotent notification dispatch, retries, and cancellation/rescheduling.
3. **AI Agent / Tool Execution Engine (Intelligence Layer)** — Owns natural-language brain-dump parsing, structured draft extraction, semantic/filtered context recall, next-action decomposition, and schema-validated tool execution with explicit user confirmation.

These are integrated subsystems inside a single modular monolith + durable worker architecture — **not** separate products and **not** a user-code execution sandbox.

---

## Current Milestone & Scope

- **Phase 0 (Complete):** Workspace audit, product strategy, PRD, UX flows, information architecture, design system, hybrid execution-engine design, draft ERD, notification architecture, security/privacy model, roadmap, assumptions, acceptance criteria, and integrations inventory.
- **Phase 1 (Complete & Verified):** Complete interactive UI/UX frontend prototype across 23 milestone screens/flows, including the Global `+ Add / Create` studio, full manual CRUD, custom tags/life areas, and responsive QA.
- **Complete Backend & Integration (Implemented & Tested):**
  - **PostgreSQL + Supabase Auth + RLS Migrations:** [00001_foundation_and_auth.sql](supabase/migrations/00001_foundation_and_auth.sql), [00002_core_execution_modules.sql](supabase/migrations/00002_core_execution_modules.sql), [00003_workflow_notification_security.sql](supabase/migrations/00003_workflow_notification_security.sql).
  - **24 Modular Monolith Backend Modules & Full CRUD REST APIs:** Auth (`/api/auth/*`), Profile & Export (`/api/profile`, `/api/export`), Categories (`/api/categories/*`), Brain Inbox, Tasks (lifecycle + bulk), Projects, Calendar, Memory, Commitments, Life Admin, Opportunities, Personal Development, Focus, Planning, AI Agent (`/api/ai/*`), Memory Recall, Durable Workflow Engine (`/api/workflows/*` + `vercel.json` cron), Multi-Channel Notification Engine (In-App, Resend Email, Official Meta WhatsApp Cloud API + HMAC Webhook, Web Push VAPID, SMS adapter), Adaptive Modes & Recovery, Reviews, Personal Rules Evaluation, Security Audit, and OpenAPI 3.1 (`/api/docs`).
  - **Dual Repository Adapter:** Uses live Supabase PostgreSQL (`SupabaseBackendRepository`) when `NEXT_PUBLIC_SUPABASE_URL` + keys are configured in `.env.local`, and strictly owner-isolated `InMemoryBackendRepository` for local development & automated Vitest suites when external credentials are not yet supplied.

---

## Documentation Index

| Document | Purpose |
| :--- | :--- |
| [Product Brief](docs/product-brief.md) | Vision, problem statement, core loop, behavioral principles, release scope |
| [PRD](docs/prd.md) | Functional & non-functional requirements across all 19+ modules |
| [Personas & Use Cases](docs/personas-and-use-cases.md) | Target personas, real-world scenarios, and edge cases |
| [User Flows](docs/user-flows.md) | End-to-end journeys, screen map, and state transitions |
| [Information Architecture](docs/information-architecture.md) | Navigation hierarchy, route map, progressive disclosure rules |
| [Design System](docs/design-system.md) | Visual tokens, typography, spacing, component inventory, accessibility |
| [Technical Architecture](docs/technical-architecture.md) | Stack selection, modular monolith boundaries, PWA & testing strategy |
| [Execution Engine Architecture](docs/execution-engine-architecture.md) | Deep dive on the 3 core engines + 6 supporting subsystems & safety model |
| [Data Model Draft](docs/data-model-draft.md) | Entity-relationship diagram, core tables, indexes, retention & trade-offs |
| [Notification Architecture](docs/notification-architecture.md) | Multi-channel delivery (In-App, Push, Email, WhatsApp, SMS), idempotency, consent |
| [Security & Privacy](docs/security-and-privacy.md) | RLS, prompt-injection defense, consent audit, data export/deletion |
| [Roadmap](docs/roadmap.md) | Phased delivery plan (Phases 0–6) and v1 vs later scope |
| [Assumptions](docs/assumptions.md) | Reversible engineering & product assumptions recorded during Phase 0/1 |
| [Acceptance Criteria](docs/acceptance-criteria.md) | Phase 1 test plan, verification gates, and Definition of Done |
| [Integrations & Credentials](docs/integrations-and-credentials.md) | External providers, credential requirements, cost assumptions & risks |

---

## Running & Verifying Locally (Phase 1 Prototype)

```bash
cd anchor
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Quality Gates

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint (Next.js core-web-vitals + typescript)
npm test            # vitest run (domain & mock-parser unit tests)
npm run build       # next build (production static + dynamic routes)
```
