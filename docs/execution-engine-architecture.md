# Hybrid Execution Engine Architecture — ANCHOR

## 1. Classification & Core Thesis

ANCHOR is a **Hybrid Personal Execution Engine / Productivity OS**. It is **not** a user-code sandbox or container runner. Instead, it fuses three distinct execution engines plus six specialized subsystems under strict responsibility boundaries.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                         UI / PWA / Command Layer                        │
└───────────────┬─────────────────────────────┬───────────────────────────┘
                │                             │
                ▼                             ▼
┌───────────────────────────────┐   ┌─────────────────────────────────────┐
│ 1. PERSONAL EXECUTION ENGINE  │   │ 3. AI AGENT / TOOL EXECUTION ENGINE │
│    (Domain Truth & State)     │◄──┤    (NL Parsing & Safe Tooling)      │
│ • Tasks, Projects, Checkpoints│   │ • Brain-dump extraction             │
│ • Goals, Loops, Memory Vault  │   │ • First-Move decomposition          │
│ • Daily Capacity & Modes      │   │ • Context recall (with citations)   │
└───────────────┬───────────────┘   │ • 4-tier safety & confirmation gate │
                │                   └─────────────────────────────────────┘
                │ Emits domain events / schedule requests
                ▼
┌───────────────────────────────────────────────────────────────┐
│ 2. DURABLE WORKFLOW / DAG / JOB EXECUTION ENGINE              │
│    (Server-Side Reliability & Time Layer)                     │
│ • Timezone-aware reminder scheduling & recurrence generation  │
│ • Multi-step DAGs with idempotency keys & exponential backoff │
│ • State re-validation before side effects                     │
│ • Cancellation/rescheduling when source records mutate        │
└───────────────────────────────────────────────────────────────┘
```

---

## 2. Responsibilities & Strict Boundaries

### 2.1 Personal Execution Engine (The Core)
- **Owns:** Authoritative state of life areas, goals, tasks, subtasks, projects, milestones, Future Me checkpoints, calendar time blocks, capacity windows, open loops, memory records, reviews, and preferences.
- **Boundary:** Pure deterministic domain rules; does not depend on AI availability or browser timers.

### 2.2 Durable Workflow / DAG / Job Execution Engine (The Reliability Layer)
- **Owns:** Persistent background jobs, multi-step reminder workflows, recurring task spawning, deadline escalation DAGs, retries, dead-letter states, and idempotent dispatch.
- **Boundary:** Runs server-side (Phase 4) completely independent of open browser tabs or AI sessions. Always re-reads authoritative Personal Engine state before executing an external side effect.

### 2.3 AI Agent / Tool Execution Engine (The Intelligence Layer)
- **Owns:** Natural-language brain-dump parsing, ambiguity detection, draft plan creation, First-Move suggestions, semantic/filtered retrieval, and multi-step assistant orchestration via typed, schema-validated internal tools.
- **Boundary:** Never acts as the durable scheduler or database. Never mutates critical deadlines or triggers external communications without passing through the **Execution Safety Model**.

---

## 3. Six Specialized Supporting Subsystems

1. **Intelligent Planning & Scheduling Engine (`domain/capacity.ts`):** Computes realistic daily capacity (`availableMinutes - fixedEvents - buffers`), detects overload, fits short tasks into open windows, and works backward from hard deadlines.
2. **Personal Context & Memory Engine:** Tracks notes, links, decisions with rationale, and Future Me checkpoints with explicit provenance (`user-entered` vs `extracted` vs `AI suggestion`).
3. **Notification Delivery Engine:** Abstracts In-App, Web Push, Email, Official WhatsApp Business Cloud API, and optional SMS behind consent checks, quiet hours, frequency caps, and provider delivery status tracking.
4. **Adaptive Execution & Recovery Engine (`domain/adaptive-mode.ts`):** Drives `Normal`, `Focus`, `Low-Energy`, `Overload`, and `Recovery` modes, captures non-judgmental slip reasons, and builds Minimum Viable Day plans.
5. **Personal Rules & Automation Engine (`domain/rules-engine.ts`):** Evaluates transparent deterministic rules (e.g., max 3 priorities, flag projects lacking a next action, prompt breakdown after 2 postponements) with dry-run testing.
6. **Accountability & Insights Engine:** Aggregates factual progress, slippage counts, planned-vs-actual durations, and review prompts linked directly to source records (no arbitrary scores).

---

## 4. Execution Safety Model (4-Tier Action Governance)

| Tier | Examples | Required Gate |
| :--- | :--- | :--- |
| **Tier 1: Read-Only** | Search memory, summarize week, list stalled projects | Authorized user session |
| **Tier 2: Low-Risk Internal Write** | Save raw inbox capture, create draft note, park distraction | Immediate save or user capture policy |
| **Tier 3: Important State Mutation** | Change hard deadline, move multiple calendar blocks, edit recurring rule | Structured preview + explicit user confirmation |
| **Tier 4: External / Destructive** | Send WhatsApp/Email/SMS, permanent delete, connect OAuth, export/share | Explicit confirmation + verified consent + server audit log |
