# Database Entity-Relationship Diagram (ERD) — ANCHOR

```mermaid
erDiagram
    user_profiles ||--o{ life_areas : owns
    user_profiles ||--o{ custom_tags : owns
    user_profiles ||--o{ inbox_items : owns
    user_profiles ||--o{ tasks : owns
    user_profiles ||--o{ projects : owns
    user_profiles ||--o{ calendar_blocks : owns
    user_profiles ||--o{ memory_items : owns
    user_profiles ||--o{ open_loops : owns
    user_profiles ||--o{ life_admin_items : owns
    user_profiles ||--o{ opportunities : owns
    user_profiles ||--o{ goals : owns
    user_profiles ||--o{ routines : owns
    user_profiles ||--o{ skills : owns
    user_profiles ||--o{ focus_sessions : owns
    user_profiles ||--o{ personal_rules : owns
    user_profiles ||--o{ reviews : owns
    user_profiles ||--o{ custom_reminders : owns
    user_profiles ||--o{ notification_channels : configures
    user_profiles ||--o{ consent_records : logs
    user_profiles ||--o{ push_subscriptions : registers
    user_profiles ||--o{ notifications : receives
    user_profiles ||--o{ workflow_runs : triggers
    user_profiles ||--o{ notification_jobs : schedules
    user_profiles ||--o{ outbox_events : emits
    user_profiles ||--o{ google_connections : links
    user_profiles ||--o{ google_sync_cursors : tracks
    user_profiles ||--o{ ai_conversations : owns
    user_profiles ||--o{ ai_usage_events : meters
    user_profiles ||--o{ memory_embeddings : indexes

    projects ||--o{ tasks : contains
    projects ||--o{ open_loops : references
    tasks ||--o{ focus_sessions : focused_on
    tasks ||--o{ notification_jobs : reminds
    notification_jobs ||--o| notification_jobs : depends_on_job_id
    notification_jobs ||--o{ notification_attempts : dispatches
    ai_conversations ||--o{ ai_usage_events : records
    memory_items ||--o| memory_embeddings : embeds
```

## Key Invariants

1. **Tenant Isolation:** Every user-owned table carries `owner_id UUID NOT NULL` referencing `auth.users(id)` and enforces PostgreSQL Row Level Security (`auth.uid() = owner_id`).
2. **Idempotent Scheduling:** `notification_jobs` enforces a partial/unique `idempotency_key` constraint so duplicate webhook/worker ticks never double-send reminders.
3. **Worker Leases & Outbox:** `notification_jobs` includes `locked_until` and `worker_id` leases; `outbox_events` provides transactional event durability across domain commits and workflow execution.
4. **Encrypted External Credentials:** `google_connections.encrypted_refresh_token` stores AES-256-GCM ciphertext (`iv:tag:ciphertext`), never plaintext OAuth secrets.
