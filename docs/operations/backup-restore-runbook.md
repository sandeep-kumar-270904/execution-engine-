# ANCHOR Backup & Restore Runbook

**Scope:** Supabase PostgreSQL primary datastore + encrypted Google OAuth token columns + versioned migrations (`supabase/migrations/00001`–`00004`).

---

## 1. Backup Policy (Target Production Baseline)

1. **Automated Daily Snapshots & PITR:** Enable Supabase Point-in-Time Recovery (PITR) and daily encrypted backups in the target Supabase production project.
2. **Pre-Migration Mandatory Dump:** Before applying any SQL migration change to production:
   ```bash
   pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-acl -f "anchor-pre-mig-$(date +%Y%m%d-%H%M%S).dump"
   ```
3. **Key Escrow Notice:** `GOOGLE_TOKEN_ENCRYPTION_KEY` is required to decrypt `google_connections.encrypted_refresh_token` after restore. Store `GOOGLE_TOKEN_ENCRYPTION_KEY` securely in the password/secrets manager separately from database dumps.

## 2. Restore Procedure

1. Put maintenance notice on frontend or temporarily pause cron ticks (`CRON_SECRET` disabled / Vercel cron paused).
2. Restore to isolated staging database first (never overwrite prod without schema/row-count validation):
   ```bash
   pg_restore --dbname="$STAGING_DB_URL" --clean --if-exists --no-owner anchor-backup.dump
   ```
3. Run migration & RLS verification checks against staging:
   - Verify RLS enabled on all `owner_id` tables (`00002_rls_and_security.sql`).
   - Verify `GET /api/health` returns `repositoryMode: "supabase"`.
   - Verify cross-user isolation smoke test passes before promoting restored DB.

## 3. User-Initiated Data Portability & Erasure

- **User Export:** `GET /api/export` exports complete user-owned workspace JSON.
- **User Account Deletion:** `DELETE /api/profile` purges owned records across collections.
