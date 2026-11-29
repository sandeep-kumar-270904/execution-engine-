# Data Model Draft & ERD — ANCHOR

## 1. Entity-Relationship Overview

Every user-owned entity enforces an `owner_id` boundary (`user_id` FK to `auth.users` in Phase 2), `created_at`, `updated_at`, and `archived_at` where soft-archival applies.

```mermaid
erDiagram
    USER_PROFILE ||--o{ LIFE_AREA : defines
    USER_PROFILE ||--o{ NOTIFICATION_PREF : configures
    USER_PROFILE ||--o{ CONSENT_RECORD : grants
    USER_PROFILE ||--o{ INBOX_ITEM : captures
    USER_PROFILE ||--o{ PROJECT : owns
    USER_PROFILE ||--o{ TASK : owns
    USER_PROFILE ||--o{ OPEN_LOOP : tracks
    USER_PROFILE ||--o{ OPPORTUNITY : tracks
    USER_PROFILE ||--o{ MEMORY_RECORD : stores
    USER_PROFILE ||--o{ GOAL : pursues
    USER_PROFILE ||--o{ PERSONAL_RULE : sets

    LIFE_AREA ||--o{ PROJECT : groups
    LIFE_AREA ||--o{ TASK : groups
    LIFE_AREA ||--o{ GOAL : frames

    PROJECT ||--o{ MILESTONE : contains
    PROJECT ||--o{ TASK : contains
    PROJECT ||--o{ PROJECT_CHECKPOINT : preserves
    PROJECT ||--o{ MEMORY_RECORD : links

    TASK ||--o{ SUBTASK : decomposes
    TASK ||--o{ FOCUS_SESSION : logs
    TASK ||--o{ NOTIFICATION_JOB : schedules

    WORKFLOW_RUN ||--o{ WORKFLOW_STEP : executes
    NOTIFICATION_JOB ||--o{ NOTIFICATION_ATTEMPT : dispatches
```

---

## 2. Core Domain Entities & Key Fields

| Domain | Entities | Key Fields & Trade-offs |
| :--- | :--- | :--- |
| **Identity & Config** | `user_profiles`, `user_preferences`, `life_areas` | `timezone`, `work_hours_start/end`, `buffer_minutes`, `daily_priority_cap`, `adaptive_mode`, `analytics_enabled` |
| **Capture & Triage** | `inbox_items` | `raw_text`, `source_type` (`text` \| `voice` \| `url`), `triage_status` (`unprocessed` \| `draft_ready` \| `triaged` \| `archived`), `extracted_candidates_json` |
| **Execution Core** | `tasks`, `subtasks`, `task_dependencies`, `recurrence_rules` | `item_type`, `status`, `due_at` (hard), `planned_for` (soft), `estimated_minutes`, `actual_minutes`, `energy_level`, `first_move`, `postpone_count`, `last_slip_reason`, `provenance_map` |
| **Projects** | `projects`, `milestones`, `project_checkpoints` | `purpose`, `desired_outcome`, `status`, `target_date`, `next_action_task_id`, `last_worked_at`, `checkpoint_done`, `checkpoint_stopped_at`, `checkpoint_next_step` |
| **Time & Focus** | `calendar_blocks`, `focus_sessions`, `distraction_captures` | `block_kind` (`event` \| `hard_deadline` \| `work_session` \| `buffer`), `start_at`, `end_at`, `intention`, `duration_minutes`, `parked_text` |
| **Commitments & Growth** | `open_loops`, `opportunities`, `memory_records`, `goals`, `skills`, `routines`, `life_admin_items` | Open loop `person_or_org`, `expected_response_at`; Opportunity `stage`, `eligibility_verified`; Memory `record_kind` (`note` \| `decision` \| `link`), `rationale`, `source_label` |
| **Reviews & Rules** | `reviews`, `personal_rules`, `audit_events` | `review_kind` (`daily` \| `weekly`), `rule_condition`, `rule_action`, `approval_policy`, `actor` (`user` \| `rule` \| `ai_confirmed`) |
| **Workflow & Notifications** | `notification_preferences`, `consent_records`, `workflow_runs`, `workflow_steps`, `notification_jobs`, `notification_attempts` | `idempotency_key` (unique), `channel`, `scheduled_for`, `job_status`, `provider_message_id`, `consent_scope`, `consented_at`, `revoked_at` |

---

## 3. Modeling Trade-offs & Indexing Strategy

1. **Unified `tasks` vs. Separate Tables:** Commitments that represent schedulable actions (`task`, `deadline`, `routine`, `follow_up`) share the `tasks` table with `item_type` discrimination so Today, Calendar, Focus, and Reminder workflows query one uniform interface without excessive joins. Distinct entities (`projects`, `opportunities`, `memory_records`, `open_loops`) get dedicated tables because their lifecycles and schemas differ meaningfully.
2. **Provenance Metadata:** A structured `field_provenance` JSONB map records whether `due_at`, `estimated_minutes`, or `priority` was `user_entered`, `extracted`, or `ai_suggested`.
3. **Key Indexes (Phase 2):**
   - `(owner_id, status, planned_for)` on `tasks` for fast Daily Command Center loading.
   - `(owner_id, due_at)` where `due_at IS NOT NULL` for Deadline Radar.
   - `UNIQUE (idempotency_key)` on `notification_jobs` and `notification_attempts` to guarantee duplicate-send prevention.
   - `(job_status, scheduled_for)` for durable worker polling.
4. **Retention & Deletion:** Soft-archive (`archived_at`) preserves review history while hiding clutter; user-initiated deletion cascades cleanly or purges permanently on explicit account deletion.
