# Technical Architecture — ANCHOR

## 1. Architecture Style

ANCHOR uses a **Modular Monolith** inside Next.js App Router (TypeScript strict mode), paired in later phases with a **Durable Background Worker** for scheduled jobs and multi-channel notifications. We explicitly avoid premature microservices so domain invariants, transactions, and type safety stay unified.

---

## 2. Technology Stack & Verification

Verified installed versions in `anchor/package.json`:

| Layer | Technology | Role & Trade-off Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.4.6` (App Router) + React `19.3.1` + TypeScript `5.8` | Unified full-stack routing, SSR/CSR flexibility, PWA manifest/SW support, strict typing |
| **Styling** | Tailwind CSS `4.3.5` + custom design tokens | Fast responsive utility styling with bespoke calm paper-and-ink theme |
| **Icons** | `lucide-react` `1.84.0` | Crisp, accessible SVG icons with consistent stroke weight |
| **Validation** | `zod` `4.6.7` | Runtime schema validation for forms, AI outputs, and future API/tool contracts |
| **State (Phase 1)** | React `useSyncExternalStore` + typed mock repository + `localStorage` persistence | Zero backend lock-in; clean adapter boundary ready for Supabase swap in Phase 2 |
| **Testing** | Vitest `5.1.2` (unit/domain logic) + Browser QA inspection | Fast verification of scheduling, rule engine, mock parser, and responsive UI |
| **Backend (Phase 2+)** | Supabase (PostgreSQL, GoTrue Auth, RLS, Storage) | Native row-level security, relational integrity, optional `pgvector` for Memory Vault |
| **AI (Phase 3+)** | Server-side Gemini Provider Adapter | Swappable model interface, strict JSON schemas, server-only API keys |
| **Jobs (Phase 4+)** | Durable queue/scheduler (evaluate Trigger.dev / Inngest / Supabase Cron + pgmq in Phase 4) | Reliable retries, backoff, idempotency, independent of browser sessions |
| **PWA** | Web App Manifest + Service Worker | Installability on mobile/desktop + offline shell & Web Push subscription lifecycle |

---

## 3. Modular Monolith Folder Boundaries

```text
anchor/
├── docs/                           # Phase 0–6 living architecture & product specs
├── public/                         # PWA manifest, icons, sw.js (Phase 1 safe offline shell)
├── src/
│   ├── app/                        # Next.js App Router pages (thin route shells)
│   ├── components/
│   │   ├── layout/                 # AppShell, Sidebar, MobileNav, TopBar, CommandPalette
│   │   └── ui/                     # Reusable accessible UI primitives & state banners
│   ├── config/
│   │   └── brand.ts                # Configurable branding (ANCHOR name, tagline, theme)
│   ├── domain/                     # Pure TypeScript models, invariants & business rules
│   │   ├── models.ts               # Core entity types (Task, Project, Loop, Rule, etc.)
│   │   ├── capacity.ts             # Capacity & window-fitting calculations
│   │   ├── rules-engine.ts         # Deterministic personal rules evaluation
│   │   ├── adaptive-mode.ts        # Mode filtering & recovery plan generator
│   │   └── mock-parser.ts          # Deterministic rule-based brain-dump parser (Phase 1)
│   ├── services/                   # Typed service interfaces + Phase 1 mock adapters
│   │   ├── interfaces.ts           # Contracts (ITaskService, IAIService, INotificationService...)
│   │   ├── mock/                   # LocalStorage-backed mock implementations + seed data
│   │   └── state/                  # React Store / Context provider wrapping service contracts
│   └── features/                   # Feature UI modules mapped to domain views
└── tests/                          # Domain unit tests & UI checks
```

---

## 4. Adapter Swap Strategy (Phase 1 → Phase 2–4)

UI components **never** read `localStorage`, Supabase SDKs, Gemini SDKs, or WhatsApp APIs directly. Every interaction flows through `services/interfaces.ts`:
- `IAIOrganizerService` → `MockAIOrganizerService` (Phase 1, clearly labeled mock) → `ServerGeminiOrganizerService` (Phase 3).
- `IPersistenceService` → `MockLocalStoreService` (Phase 1) → `SupabaseRepositoryService` (Phase 2).
- `INotificationService` → `MockNotificationService` (Phase 1) → `DurableNotificationWorkflowService` (Phase 4).
