# Product Brief — ANCHOR

## 1. Executive Summary

**ANCHOR** (configurable working name) is a **Hybrid Personal Life Operating System** built as a mobile-first responsive web application and installable Progressive Web App (PWA).

It solves a pervasive human problem: **cognitive overload and fragmented follow-through**. Most people do not fail because they lack a to-do list; they struggle because commitments, deadlines, half-finished projects, messages owed, career opportunities, life administration, and mental worries are scattered across notebooks, chat apps, calendars, and memory.

**Product Promise:**  
> *Get everything out of your head. Understand what matters. Know the next useful step. Follow through. Recover when life changes.*

---

## 2. The Five Questions ANCHOR Answers

Every primary view and intelligence workflow in ANCHOR is designed to answer five concrete questions:

1. **What is happening across my life right now?**
2. **What needs my attention, and when?**
3. **What am I at risk of forgetting or leaving unresolved?**
4. **What can I realistically do with the time and energy I have?**
5. **What is the smallest useful next action I can take now?**

---

## 3. Core Product Loop

ANCHOR makes eight cohesive modes recognizable across the experience:

```text
UNLOAD → UNDERSTAND → ORGANIZE → PLAN → ACT → REMEMBER → REVIEW → ADAPT
```

| Mode | User Intent | System Behavior |
| :--- | :--- | :--- |
| **UNLOAD** | Get thoughts/worries out fast | Frictionless text/voice inbox; preserves raw input before structuring |
| **UNDERSTAND** | Clarify meaning & stakes | Mock/AI extraction separates multiple items, flags ambiguities, distinguishes facts vs estimates |
| **ORGANIZE** | Connect to context | Links items to life areas, projects, goals, people, and hard vs soft dates |
| **PLAN** | Build a realistic day/week | Capacity-aware scheduling respecting buffers, commutes, and energy |
| **ACT** | Start without friction | First-Move decomposition, 5/10-min starter sessions, Distraction Parking Lot |
| **REMEMBER** | Preserve continuity | Future Me checkpoints, decision history, Open Loops, Memory Vault |
| **REVIEW** | Learn without judgment | Daily/weekly resets highlighting movement, slippage patterns, and unresolved items |
| **ADAPT** | Recover when plans break | Normal, Focus, Low-Energy, Overload, and Recovery modes + Minimum Viable Day |

---

## 4. Behavioral & Ethical Guardrails

- **Reduce Cognitive Load:** Capture is always faster than organizing. No mandatory fields on quick capture.
- **Make Starting Easier:** Large/vague tasks convert into concrete "First Moves" and low-pressure 5–10 minute starters.
- **No Shame / No Dark Patterns:** Missed tasks are treated as planning information, never moral failures. Zero guilt copy, punitive streaks, fake urgency, or arbitrary productivity scores.
- **User Autonomy & Transparent AI:** AI suggests; the user decides. Explicitly distinguish user-entered facts, extracted fields, and AI inferences. Destructive, external, or major schedule mutations always require explicit confirmation.
- **Offline & AI-Resilient Core:** Core capture, task management, calendar, focus sessions, and deterministic reminders work cleanly even if AI is unavailable.

---

## 5. First-Release Scope (v1) vs. Later Feature Universe

### Phase 1 (Current UI/UX Frontend Prototype)
- Complete responsive PWA-ready frontend shell (mobile bottom nav + desktop sidebar + global Quick Capture + `Ctrl/Cmd+K` Command Palette).
- All 19 required interactive screens powered by typed mock adapters (`LocalStorage` + synthetic seed state) and clearly labeled mock AI extraction/planning.
- Full state coverage: empty, loading, error, offline, permission-denied, and not-configured states.

### v1 Production Release (Phases 2–4 + Core Hardening)
- Supabase PostgreSQL + Auth + Row-Level Security (RLS).
- Server-side Gemini adapter for natural-language brain dump parsing, task decomposition, and context-grounded assistant Q&A.
- Durable background workflow engine for timezone-aware reminders, recurring responsibilities, retries, and idempotency.
- Multi-channel notifications: In-App Center, Web Push (PWA), Transactional Email, and Official WhatsApp Business Cloud API (subject to business verification & explicit user opt-in), with SMS architecturally supported where regional compliance/credentials exist.
- Core modules: Onboarding, Today Command Center, Capture & Inbox Triage, Tasks, Projects + Future Me Checkpoints, Calendar/Time Intelligence, Focus + First Move, Adaptive Modes & Recovery, Open Loops, Memory Vault, Daily/Weekly Reviews, Personal Rules, Notification Settings, Privacy/Export/Delete.

### Later Feature Universe (Phase 5+)
- Two-way Google/Outlook Calendar OAuth sync (read/write with explicit consent).
- Optional Email/Messaging triage integration with strict minimum-scope OAuth.
- Rich Opportunity Extraction (URL parsing with explicit user verification of eligibility claims).
- Semantic vector search across Memory Vault (`pgvector`).
- Expanded Life Administration modules (detailed maintenance logs, travel packing templates, bill/subscription dashboards).
- Advanced Personal Automation Rule builder and Voice Assistant workflows.
