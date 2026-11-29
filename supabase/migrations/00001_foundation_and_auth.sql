-- ANCHOR Migration 00001: Foundation, Profiles, Preferences, Categories & Auth Triggers
-- All user-owned tables enforce owner_id = auth.uid() via PostgreSQL Row-Level Security (RLS).

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Shared updated_at maintenance trigger
CREATE OR REPLACE FUNCTION public.anchor_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. User Profiles & Preferences
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'ANCHOR User',
  email text NOT NULL,
  email_verified boolean NOT NULL DEFAULT false,
  phone_e164 text,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  work_start_hour smallint NOT NULL DEFAULT 9 CHECK (work_start_hour BETWEEN 0 AND 23),
  work_end_hour smallint NOT NULL DEFAULT 21 CHECK (work_end_hour BETWEEN 0 AND 23),
  buffer_minutes_per_day integer NOT NULL DEFAULT 90 CHECK (buffer_minutes_per_day BETWEEN 0 AND 480),
  daily_priority_cap smallint NOT NULL DEFAULT 3 CHECK (daily_priority_cap BETWEEN 1 AND 10),
  quiet_hours_start text NOT NULL DEFAULT '22:30',
  quiet_hours_end text NOT NULL DEFAULT '07:00',
  max_daily_notifications smallint NOT NULL DEFAULT 6 CHECK (max_daily_notifications BETWEEN 1 AND 50),
  notifications_paused boolean NOT NULL DEFAULT false,
  adaptive_mode text NOT NULL DEFAULT 'normal' CHECK (adaptive_mode IN ('normal','focus','low_energy','overload','recovery')),
  ai_assistance_enabled boolean NOT NULL DEFAULT true,
  analytics_enabled boolean NOT NULL DEFAULT true,
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_user_profiles_updated
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.anchor_set_updated_at();

-- 2. Custom Life Areas (Categories)
CREATE TABLE IF NOT EXISTS public.life_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text NOT NULL DEFAULT '#1B6B82',
  description text NOT NULL DEFAULT '',
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_life_areas_owner ON public.life_areas(owner_id) WHERE archived_at IS NULL;
CREATE TRIGGER trg_life_areas_updated
  BEFORE UPDATE ON public.life_areas
  FOR EACH ROW EXECUTE FUNCTION public.anchor_set_updated_at();

-- 3. Custom User Tags
CREATE TABLE IF NOT EXISTS public.custom_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, name)
);

-- Enable RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.life_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_profiles_owner_all ON public.user_profiles
  FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

CREATE POLICY life_areas_owner_all ON public.life_areas
  FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

CREATE POLICY custom_tags_owner_all ON public.custom_tags
  FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

-- Automatic profile + default life areas bootstrap on auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_anchor_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, owner_id, display_name, email, email_verified)
  VALUES (
    NEW.id,
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.email, ''),
    NEW.email_confirmed_at IS NOT NULL
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.life_areas (owner_id, name, color, description)
  VALUES
    (NEW.id, 'Academics & Learning', '#1B6B82', 'Courses, exams, research & study'),
    (NEW.id, 'Career & Projects', '#2B6E4F', 'Work, internships, portfolio & craft'),
    (NEW.id, 'Relationships', '#B86B1B', 'People, follow-ups & promises'),
    (NEW.id, 'Health & Routines', '#4D6A88', 'Sleep, movement & daily anchors'),
    (NEW.id, 'Life Admin', '#7B6148', 'Bills, renewals, documents & errands')
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_anchor ON auth.users;
CREATE TRIGGER on_auth_user_created_anchor
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_anchor_user();
