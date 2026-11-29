-- ANCHOR Migration 00003: Durable Workflow Engine, Notification Delivery, Consent & Security Audit

-- 14. Notification Channel Preferences & Explicit Consent Records
CREATE TABLE IF NOT EXISTS public.notification_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('in_app','web_push','email','whatsapp','sms')),
  enabled boolean NOT NULL DEFAULT false,
  opted_in boolean NOT NULL DEFAULT false,
  is_primary boolean NOT NULL DEFAULT false,
  is_fallback boolean NOT NULL DEFAULT false,
  allowed_types text[] NOT NULL DEFAULT '{deadline,escalation,appointment,follow_up}',
  destination_hint text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, channel)
);

CREATE TABLE IF NOT EXISTS public.consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('in_app','web_push','email','whatsapp','sms')),
  action text NOT NULL CHECK (action IN ('opt_in','opt_out')),
  scope text NOT NULL,
  source text NOT NULL DEFAULT 'web_settings',
  recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth_secret text NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, endpoint)
);

-- 15. In-App Notification Feed
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  reason text NOT NULL,
  notif_type text NOT NULL,
  channel text NOT NULL DEFAULT 'in_app',
  linked_route text NOT NULL DEFAULT '/notifications',
  linked_task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  read boolean NOT NULL DEFAULT false,
  snoozed_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_owner_unread ON public.notifications(owner_id, read, created_at DESC);

-- 16. Durable Workflow Runs & Steps
CREATE TABLE IF NOT EXISTS public.workflow_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workflow_name text NOT NULL,
  trigger_source text NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','completed','failed','cancelled')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  error_message text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workflow_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_run_id uuid NOT NULL REFERENCES public.workflow_runs(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  step_key text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','completed','failed','skipped')),
  attempt_count integer NOT NULL DEFAULT 0,
  output_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workflow_run_id, step_key)
);

-- 17. Durable Notification Jobs & Idempotent Delivery Attempts
CREATE TABLE IF NOT EXISTS public.notification_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_kind text NOT NULL CHECK (source_kind IN ('task','custom_reminder','calendar_block','daily_summary','weekly_review')),
  source_id uuid NOT NULL,
  channel text NOT NULL CHECK (channel IN ('in_app','web_push','email','whatsapp','sms')),
  notif_type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  reason text NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  depends_on_job_id uuid REFERENCES public.notification_jobs(id) ON DELETE SET NULL,
  scheduled_for timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','queued','provider_accepted','delivered','deferred_quiet_hours','cancelled','failed_retrying','dead_letter')),
  attempt_count integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 4,
  next_retry_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notif_jobs_due ON public.notification_jobs(status, scheduled_for) WHERE status IN ('scheduled','failed_retrying');
CREATE INDEX IF NOT EXISTS idx_notif_jobs_source ON public.notification_jobs(owner_id, source_kind, source_id);

CREATE TABLE IF NOT EXISTS public.notification_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.notification_jobs(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  idempotency_key text NOT NULL UNIQUE,
  channel text NOT NULL,
  status text NOT NULL CHECK (status IN ('queued','provider_accepted','delivered','not_configured_skipped','cancelled','failed')),
  provider_message_id text,
  detail text NOT NULL DEFAULT '',
  attempted_at timestamptz NOT NULL DEFAULT now()
);

-- 18. Security & Execution Audit Events (metadata only — never logs private content)
CREATE TABLE IF NOT EXISTS public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  actor text NOT NULL CHECK (actor IN ('user','system_rule','workflow_worker','ai_confirmed')),
  safety_tier text NOT NULL CHECK (safety_tier IN ('read','low_write','confirm_important','confirm_external')),
  action_name text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  outcome text NOT NULL CHECK (outcome IN ('allowed','denied','completed','failed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_owner_created ON public.audit_events(owner_id, created_at DESC);

-- Enable RLS across all workflow/notification/security tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'notification_channels','consent_records','push_subscriptions','notifications',
    'workflow_runs','workflow_steps','notification_jobs','notification_attempts','audit_events'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I_owner_all ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY %I_owner_all ON public.%I FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);',
      tbl, tbl
    );
  END LOOP;
END $$;
