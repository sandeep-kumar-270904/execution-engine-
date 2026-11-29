# Delivery Roadmap — ANCHOR

## Phase Overview & Milestone Gates

| Phase | Name | Goal | Gate / Approval |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Workspace Audit & Planning | Inspect repo, author all 16 product/architecture specs, define boundaries & test plan | Feeds directly into Phase 1 |
| **Phase 1** | Interactive UI/UX Prototype | Build full responsive PWA-ready frontend with mock adapters, synthetic data & browser QA | **MANDATORY STOP — User review & approval required** |
| **Phase 2** | Backend, DB & Auth | Supabase schema/migrations, RLS, Auth, replace mock repositories, cross-user isolation tests, export/delete | User review before AI/Worker wiring |
| **Phase 3** | AI Organizer & Tool Engine | Server-side Gemini adapter, schema-validated extraction, source-cited context recall, 4-tier tool safety | Verified fallback without AI |
| **Phase 4** | Durable Workflow & Notifications | Server-side job runner, idempotency, retries, In-App, Email, Web Push, official WhatsApp Cloud API, optional SMS | Verified real test delivery & quiet hours |
| **Phase 5** | Integrations & Advanced Modules | OAuth Calendar sync, optional email triage, URL opportunity extraction, `pgvector` search, richer rules/life-admin | Explicit OAuth consent per provider |
| **Phase 6** | Production Hardening & Release | E2E/security/reliability suites, backup/recovery, monitoring, PWA install verification, deployment & rollback | Final release checklist |

---

## First-Release (v1) vs. Later Scope Summary

- **In v1 (Phases 2–4):** Auth + RLS, Today Command Center, Brain Inbox + AI Triage, Tasks + Subtasks, Projects + Future Me Checkpoints, Calendar Time Intelligence, Focus + First Move, Adaptive Modes & Recovery, Open Loops, Memory Vault (keyword/filter search), Daily/Weekly Reviews, Personal Rules (deterministic), Multi-Channel Reminders (In-App, Push, Email, Official WhatsApp where configured).
- **Deferred to Later (Phase 5+):** Two-way Google/Outlook Calendar OAuth, Email inbox triage integration, semantic `pgvector` embeddings, automated opportunity scraping/parsing, expanded Life Admin & Voice Assistant pipeline.
