-- ANCHOR Migration 00002: Core Execution Modules (Full CRUD + Soft Archival + RLS)

-- 4. Brain Inbox Captures
CREATE TABLE IF NOT EXISTS public.inbox_captures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  raw_text text NOT NULL,
  source_type text NOT NULL DEFAULT 'text' CHECK (source_type IN ('text','voice','url','distraction')),
  attachment_label text,
  triage_status text NOT NULL DEFAULT 'unprocessed' CHECK (triage_status IN ('unprocessed','draft_ready','triaged','archived')),
  candidates_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_inbox_owner_status ON public.inbox_captures(owner_id, triage_status, created_at DESC);

-- 5. Projects, Milestones, Checkpoints
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  purpose text NOT NULL DEFAULT '',
  desired_outcome text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','stalled','paused','completed','archived')),
  life_area_id uuid REFERENCES public.life_areas(id) ON DELETE SET NULL,
  target_date date,
  next_action_task_id uuid,
  last_worked_at timestamptz NOT NULL DEFAULT now(),
  blockers jsonb NOT NULL DEFAULT '[]'::jsonb,
  milestones jsonb NOT NULL DEFAULT '[]'::jsonb,
  links jsonb NOT NULL DEFAULT '[]'::jsonb,
  checkpoint jsonb NOT NULL DEFAULT '{}'::jsonb,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_projects_owner_status ON public.projects(owner_id, status);

-- 6. Tasks, Subtasks, Recurring, Dependencies & History
CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  item_type text NOT NULL DEFAULT 'task' CHECK (item_type IN ('task','subtask','event','deadline','recurring','routine','habit','note','idea','promise','follow_up','waiting_on','opportunity')),
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('inbox','planned','in_progress','waiting','completed','cancelled','archived')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','critical')),
  is_top_priority boolean NOT NULL DEFAULT false,
  due_date date,
  due_time text,
  planned_date date,
  planned_time text,
  estimated_minutes integer NOT NULL DEFAULT 25 CHECK (estimated_minutes >= 1),
  actual_minutes integer,
  energy text NOT NULL DEFAULT 'medium' CHECK (energy IN ('low','medium','high')),
  life_area_id uuid REFERENCES public.life_areas(id) ON DELETE SET NULL,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  tags text[] NOT NULL DEFAULT '{}',
  first_move text,
  recurrence_rule jsonb,
  reminder_offsets text[] NOT NULL DEFAULT '{}',
  subtasks jsonb NOT NULL DEFAULT '[]'::jsonb,
  depends_on_ids uuid[] NOT NULL DEFAULT '{}',
  postpone_count integer NOT NULL DEFAULT 0,
  last_slip_reason text,
  provenance jsonb NOT NULL DEFAULT '{"title":"user_entered"}'::jsonb,
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tasks_owner_planned ON public.tasks(owner_id, status, planned_date);
CREATE INDEX IF NOT EXISTS idx_tasks_owner_due ON public.tasks(owner_id, due_date) WHERE due_date IS NOT NULL;

-- 7. Calendar & Time Intelligence Blocks
CREATE TABLE IF NOT EXISTS public.calendar_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('event','hard_deadline','work_session','buffer','commute')),
  block_date date NOT NULL,
  start_time text NOT NULL,
  end_time text NOT NULL,
  life_area_id uuid REFERENCES public.life_areas(id) ON DELETE SET NULL,
  linked_task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  linked_project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  location text,
  is_fixed boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_calendar_owner_date ON public.calendar_blocks(owner_id, block_date);

-- 8. Personal Memory & Decision Vault
CREATE TABLE IF NOT EXISTS public.memory_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('note','decision','link','reference')),
  title text NOT NULL,
  content text NOT NULL,
  rationale text,
  source_label text NOT NULL DEFAULT 'User Entry',
  source_url text,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  life_area_id uuid REFERENCES public.life_areas(id) ON DELETE SET NULL,
  tags text[] NOT NULL DEFAULT '{}',
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_memory_owner_created ON public.memory_records(owner_id, created_at DESC);

-- 9. Open Loops & Relationship Commitments
CREATE TABLE IF NOT EXISTS public.open_loops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('promise_owed','reply_owed','follow_up','waiting_on','occasion')),
  title text NOT NULL,
  person_or_org text NOT NULL,
  context text NOT NULL DEFAULT '',
  expected_date date,
  next_action text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','nudged','resolved','archived')),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Opportunities
CREATE TABLE IF NOT EXISTS public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('internship','job','placement','scholarship','competition','event')),
  organization text NOT NULL,
  role_title text NOT NULL,
  location text NOT NULL DEFAULT 'TBD',
  source_url text,
  captured_at timestamptz NOT NULL DEFAULT now(),
  deadline_date date NOT NULL,
  stage text NOT NULL DEFAULT 'saved' CHECK (stage IN ('saved','preparing','applied','interviewing','offer','closed')),
  eligibility_notes jsonb NOT NULL DEFAULT '[]'::jsonb,
  required_docs jsonb NOT NULL DEFAULT '[]'::jsonb,
  next_step text NOT NULL DEFAULT '',
  interview_date date,
  notes text,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 11. Life Administration & Manual Financial Reminders (No bank/card/gov-ID storage)
CREATE TABLE IF NOT EXISTS public.life_admin_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('errand','bill','purchase','subscription','document_expiry','appointment','maintenance','travel')),
  title text NOT NULL,
  due_date date NOT NULL,
  amount_label text,
  is_manual_estimate boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming','done')),
  notes text,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 12. Personal Development: Goals, Routines, Skills
CREATE TABLE IF NOT EXISTS public.goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  horizon text NOT NULL CHECK (horizon IN ('quarter','year','long_term')),
  life_area_id uuid REFERENCES public.life_areas(id) ON DELETE SET NULL,
  why_it_matters text NOT NULL DEFAULT '',
  linked_project_ids uuid[] NOT NULL DEFAULT '{}',
  progress_percent smallint NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.routines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  anchor_cue text NOT NULL,
  cadence text NOT NULL DEFAULT 'Daily',
  estimated_minutes integer NOT NULL DEFAULT 15,
  completed_today boolean NOT NULL DEFAULT false,
  life_area_id uuid REFERENCES public.life_areas(id) ON DELETE SET NULL,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  goal_id uuid REFERENCES public.goals(id) ON DELETE SET NULL,
  current_focus text NOT NULL DEFAULT '',
  practice_minutes_this_week integer NOT NULL DEFAULT 0,
  resource_label text NOT NULL DEFAULT '',
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 13. Focus Sessions, Reviews, Personal Rules, Custom Reminders
CREATE TABLE IF NOT EXISTS public.focus_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  task_title text NOT NULL,
  intention text NOT NULL DEFAULT '',
  planned_minutes integer NOT NULL,
  elapsed_seconds integer NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL,
  ended_at timestamptz,
  completion_note text,
  parked_distractions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('daily','weekly','monthly')),
  review_date date NOT NULL,
  wins jsonb NOT NULL DEFAULT '[]'::jsonb,
  unfinished_summary text NOT NULL DEFAULT '',
  adjustment_note text NOT NULL DEFAULT '',
  energy_rating smallint NOT NULL CHECK (energy_rating BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.personal_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rule_key text NOT NULL,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  condition_summary text NOT NULL,
  action_summary text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  approval_policy text NOT NULL DEFAULT 'automatic_notice' CHECK (approval_policy IN ('automatic_notice','ask_before_changing','hard_guardrail')),
  threshold_value integer,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.custom_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  due_date date NOT NULL,
  due_time text NOT NULL DEFAULT '09:00',
  channel text NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app','web_push','email','whatsapp','sms')),
  linked_task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  notes text,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','archived')),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS & Owner Isolation Policies on Every Core Table
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'inbox_captures','projects','tasks','calendar_blocks','memory_records',
    'open_loops','opportunities','life_admin_items','goals','routines',
    'skills','focus_sessions','reviews','personal_rules','custom_reminders'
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
