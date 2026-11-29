# Deployment, Backup & Recovery Plan — ANCHOR

## 1. Local Development

```bash
cd anchor
npm install
cp .env.example .env.local
npm run dev
```

- Without `.env.local` cloud credentials, the backend runs cleanly using the owner-isolated `InMemoryBackendRepository` and deterministic AI fallback for local API testing.
- Run verification gates:
  ```bash
  npm run typecheck
  npm run lint
  npm test
  npm run build
  ```

---

## 2. Supabase Database Migration Deployment

1. Create a Supabase project and obtain `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
2. Apply migrations in strict numerical order (`supabase db push` or Supabase SQL Editor):
   - `supabase/migrations/00001_foundation_and_auth.sql`
   - `supabase/migrations/00002_core_execution_modules.sql`
   - `supabase/migrations/00003_workflow_notification_security.sql`
3. Verify RLS is enabled on all 27 user-owned tables via:
   ```sql
   SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';
   ```

---

## 3. Application & Durable Worker Deployment

- **Web & API Monolith:** Deploy `anchor/` to Vercel (`vercel.json` configures a 5-minute cron trigger to `/api/workflows/tick`).
- **Required Server Secrets:** Set `CRON_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`, and official WhatsApp Business credentials (`WHATSAPP_CLOUD_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`) in the host secret manager. Never expose them in `NEXT_PUBLIC_*` variables.
- **High-Throughput Alternative:** If reminder volume exceeds serverless cron intervals, run a dedicated Node worker polling `processDueJobsTick()` every 30–60s against the same PostgreSQL `notification_jobs` table (`SKIP LOCKED` semantics).

---

## 4. Backup, Retention & Recovery Plan

1. **Automated Database Backups:** Enable Supabase automated daily backups and Point-in-Time Recovery (PITR) on production PostgreSQL before onboarding real users.
2. **Soft-Archival Recovery:** Accidental deletes or cleanup are mitigated by `archived_at` soft-archival across core tables (`tasks`, `projects`, `inbox_captures`, `calendar_blocks`, `memory_records`, `open_loops`, `opportunities`, `life_admin_items`, `goals`, `routines`, `custom_reminders`) with single-click `/restore` API support.
3. **User Data Portability:** Users can download a full JSON snapshot anytime via `GET /api/export`.
4. **Incident & Schema Rollback:** Migrations are additive; backward-incompatible changes require forward-fix migrations or PITR restore to pre-deploy timestamp. Pending notification jobs remain idempotent (`UNIQUE(idempotency_key)`), preventing duplicate sends during recovery restarts.
