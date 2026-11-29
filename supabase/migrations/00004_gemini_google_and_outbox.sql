-- ANCHOR Migration 00004: Gemini Intelligence, Google OAuth & Sync, Semantic Memory & Transactional Outbox

-- 19. Worker Leases & Dead-letter support on Durable Notification Jobs
ALTER TABLE public.notification_jobs
  ADD COLUMN IF NOT EXISTS locked_until timestamptz,
  ADD COLUMN IF NOT EXISTS worker_id text;

CREATE INDEX IF NOT EXISTS idx_notif_jobs_lease
  ON public.notification_jobs(status, scheduled_for, locked_until)
  WHERE status IN ('scheduled', 'failed_retrying');

-- 20. Transactional Outbox Events for reliable async domain side effects
CREATE TABLE IF NOT EXISTS public.outbox_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  aggregate_type text NOT NULL,
  aggregate_id text NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','processed','failed')),
  attempt_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  worker_id text,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_outbox_pending ON public.outbox_events(status, created_at) WHERE status IN ('pending','failed');

-- 21. Per-User Google Workspace OAuth Connections (Encrypted Refresh Tokens)
CREATE TABLE IF NOT EXISTS public.google_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'google',
  google_email text,
  granted_scopes text[] NOT NULL DEFAULT '{}',
  encrypted_refresh_token text NOT NULL,
  status text NOT NULL DEFAULT 'connected' CHECK (status IN ('connected','revoked','error')),
  last_sync_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, provider)
);

CREATE TABLE IF NOT EXISTS public.google_sync_cursors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  connector text NOT NULL CHECK (connector IN ('calendar','gmail','drive','tasks')),
  cursor_value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, connector)
);

-- 22. Gemini AI Conversations, Usage Metering & Memory Semantic Index
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'ANCHOR Assistant',
  messages jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_usage_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  conversation_id uuid REFERENCES public.ai_conversations(id) ON DELETE SET NULL,
  feature text NOT NULL,
  model_role text NOT NULL CHECK (model_role IN ('fast_capture_model','reasoning_model','multimodal_model','embedding_model')),
  model_id text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('provider','fallback')),
  input_tokens_est integer NOT NULL DEFAULT 0,
  output_tokens_est integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_owner_created ON public.ai_usage_events(owner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.memory_embeddings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  memory_item_id uuid NOT NULL REFERENCES public.memory_items(id) ON DELETE CASCADE,
  model_id text NOT NULL,
  vector_json jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, memory_item_id)
);

-- Enable RLS across all new tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'outbox_events','google_connections','google_sync_cursors',
    'ai_conversations','ai_usage_events','memory_embeddings'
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
