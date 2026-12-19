-- =============================================================================
-- AQUENTYRA — Final Hardened Database Schema, RLS, Grants & Private Storage
-- File: supabase/migrations/0001_initial_schema.sql
--
-- Free-tier Supabase compatible. Safe to run in the Supabase SQL Editor.
-- Designed for projects where automatic Data API access for new tables is
-- DISABLED: anonymous (`anon`) users receive ZERO access to health records,
-- and `authenticated` receives explicit, minimal per-table privileges guarded
-- by strict Row-Level Security (RLS).
--
-- Security Reminder:
--   * Never expose SUPABASE_SERVICE_ROLE_KEY in frontend code or .env.local.
--   * Do not claim GDPR/HIPAA/COPPA compliance without independent verification.
--   * Collect real children's data only after appropriate guardian consent and
--     legal/security safeguards have been verified.
-- =============================================================================

begin;

-- Required extension for gen_random_uuid()
create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Helper Trigger Functions (hardened search_path)
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

-- Safe UUID parser for storage path checks (never throws on malformed text)
create or replace function public.is_valid_uuid(input text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    input ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
    false
  );
$$;

-- -----------------------------------------------------------------------------
-- 2. Normalized Tables (19 tables)
-- -----------------------------------------------------------------------------

-- 2.1 User profiles (account owners linked 1:1 with auth.users)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  date_of_birth date check (
    date_of_birth is null
    or (date_of_birth >= date '1900-01-01' and date_of_birth <= current_date)
  ),
  preferred_units text not null default 'metric' check (preferred_units in ('metric', 'imperial')),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.2 Dependent & family profiles (strictly separated records per person)
create table if not exists public.family_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  relationship text not null check (relationship in ('self', 'child', 'teen', 'parent', 'spouse', 'other')),
  date_of_birth date not null check (
    date_of_birth >= date '1900-01-01' and date_of_birth <= current_date
  ),
  avatar_color text not null default '#0891b2' check (avatar_color ~ '^#[0-9a-fA-F]{6}$'),
  guardian_managed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_family_profiles_owner on public.family_profiles(owner_user_id);

-- 2.3 Health profiles (optional sensitive context; separable & deletable)
create table if not exists public.health_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.family_profiles(id) on delete cascade,
  height_cm numeric(5,2) check (height_cm is null or (height_cm between 30 and 270)),
  weight_kg numeric(5,2) check (weight_kg is null or (weight_kg between 1 and 350)),
  health_conditions text[] not null default '{}',
  allergies text[] not null default '{}',
  wellness_goals text[] not null default '{}',
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.4 Privacy consents (explicit audit trail for data, minor, photo, voice, caregiver)
create table if not exists public.privacy_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  consent_type text not null check (
    consent_type in ('health_data', 'guardian_minor', 'photo_storage', 'caregiver_sharing', 'voice_reminders')
  ),
  granted boolean not null,
  note text check (note is null or char_length(note) <= 500),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (profile_id, consent_type)
);
create index if not exists idx_privacy_consents_user on public.privacy_consents(user_id);

-- 2.5 Guardian permissions (explicit minor safeguards & delegated guardian access)
create table if not exists public.guardian_permissions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  guardian_user_id uuid not null references auth.users(id) on delete cascade,
  can_manage_routines boolean not null default true,
  can_view_logs boolean not null default true,
  consent_verified_at timestamptz not null default timezone('utc', now()),
  revoked_at timestamptz,
  unique (profile_id, guardian_user_id)
);
create index if not exists idx_guardian_permissions_user on public.guardian_permissions(guardian_user_id);

-- 2.6 Water goals (user-defined or doctor-advised only — never auto-prescribed)
create table if not exists public.water_goals (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.family_profiles(id) on delete cascade,
  goal_ml integer check (goal_ml is null or (goal_ml between 100 and 6000)),
  goal_source text not null default 'not_set' check (goal_source in ('not_set', 'user_defined', 'doctor_advised')),
  fluid_restriction_note text check (fluid_restriction_note is null or char_length(fluid_restriction_note) <= 400),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint chk_water_goal_consistency check (
    (goal_source = 'not_set' and goal_ml is null)
    or (goal_source in ('user_defined', 'doctor_advised') and goal_ml is not null)
  )
);

-- 2.7 Water intake logs (scoped idempotency key prevents cross-user probing)
create table if not exists public.water_intake_logs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  amount_ml integer not null check (amount_ml between 10 and 3000),
  source text not null check (source in ('quick_add', 'custom', 'photo_supported')),
  container_capacity_ml integer check (
    container_capacity_ml is null or (container_capacity_ml between 50 and 5000)
  ),
  note text check (note is null or char_length(note) <= 300),
  idempotency_key text check (idempotency_key is null or char_length(idempotency_key) <= 128),
  logged_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  unique (id, profile_id),
  unique (profile_id, idempotency_key)
);
create index if not exists idx_water_logs_profile_time on public.water_intake_logs(profile_id, logged_at desc);

-- 2.8 Water photo records (metadata only; binaries stored in private bucket)
-- Composite FK guarantees photo profile_id matches its parent water_intake_logs.profile_id.
create table if not exists public.water_photo_records (
  id uuid primary key default gen_random_uuid(),
  water_log_id uuid not null,
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  photo_type text not null check (photo_type in ('single', 'before', 'after')),
  storage_path text not null unique check (
    storage_path ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/[^/]+$'
  ),
  size_bytes integer not null check (size_bytes between 1 and 5242880),
  metadata_stripped boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  constraint fk_water_photo_log_profile
    foreign key (water_log_id, profile_id)
    references public.water_intake_logs(id, profile_id)
    on delete cascade
);
create index if not exists idx_water_photos_profile on public.water_photo_records(profile_id);

-- Helper validator for HH:mm arrays (must be immutable for CHECK constraint)
create or replace function public.all_valid_hhmm(times text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    bool_and(t ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
    true
  )
  from unnest(times) as t;
$$;

-- Helper validator for weekday arrays (integers 0=Sun..6=Sat)
create or replace function public.all_valid_weekdays(days integer[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    bool_and(d between 0 and 6),
    true
  )
  from unnest(days) as d;
$$;

-- 2.9 Medicine schedules
create table if not exists public.medicine_schedules (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  dosage text not null check (char_length(trim(dosage)) between 1 and 80),
  frequency text not null check (frequency in ('daily', 'specific_days', 'as_needed')),
  reminder_times text[] not null default '{}' check (public.all_valid_hhmm(reminder_times)),
  weekdays integer[] not null default '{0,1,2,3,4,5,6}' check (public.all_valid_weekdays(weekdays)),
  start_date date not null default current_date,
  end_date date,
  instructions text check (instructions is null or char_length(instructions) <= 500),
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (id, profile_id),
  constraint chk_med_dates check (end_date is null or end_date >= start_date),
  constraint chk_med_times_required check (
    frequency = 'as_needed' or coalesce(array_length(reminder_times, 1), 0) >= 1
  ),
  constraint chk_med_weekdays_required check (
    frequency <> 'specific_days' or coalesce(array_length(weekdays, 1), 0) >= 1
  )
);
create index if not exists idx_medicine_schedules_profile on public.medicine_schedules(profile_id);

-- 2.10 Medicine dose events (composite FK enforces same profile)
create table if not exists public.medicine_dose_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  schedule_id uuid not null,
  scheduled_date date not null,
  scheduled_time text not null check (scheduled_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  status text not null check (status in ('taken', 'pending', 'skipped', 'missed', 'snoozed')),
  snoozed_until timestamptz,
  note text check (note is null or char_length(note) <= 300),
  recorded_at timestamptz not null default timezone('utc', now()),
  unique (schedule_id, scheduled_date, scheduled_time),
  constraint fk_dose_schedule_profile
    foreign key (schedule_id, profile_id)
    references public.medicine_schedules(id, profile_id)
    on delete cascade
);
create index if not exists idx_dose_events_profile_date on public.medicine_dose_events(profile_id, scheduled_date desc);

-- 2.11 Medicine inventory (composite FK enforces same profile)
create table if not exists public.medicine_inventory (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null unique,
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  stock_quantity numeric(10,2) not null default 0 check (stock_quantity >= 0 and stock_quantity <= 100000),
  stock_unit text not null default 'tablets' check (char_length(trim(stock_unit)) between 1 and 30),
  refill_threshold numeric(10,2) not null default 7 check (refill_threshold >= 0 and refill_threshold <= 10000),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint fk_inventory_schedule_profile
    foreign key (schedule_id, profile_id)
    references public.medicine_schedules(id, profile_id)
    on delete cascade
);

-- 2.12 Medicine refill logs (manual inventory history; composite FK enforces same profile)
create table if not exists public.medicine_refill_logs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  schedule_id uuid not null,
  delta_quantity numeric(10,2) not null check (delta_quantity <> 0 and delta_quantity between -10000 and 10000),
  resulting_stock numeric(10,2) not null check (resulting_stock >= 0),
  reason text not null check (char_length(trim(reason)) between 1 and 200),
  recorded_at timestamptz not null default timezone('utc', now()),
  constraint fk_refill_schedule_profile
    foreign key (schedule_id, profile_id)
    references public.medicine_schedules(id, profile_id)
    on delete cascade
);
create index if not exists idx_refill_logs_profile_time on public.medicine_refill_logs(profile_id, recorded_at desc);

-- 2.13 Activity records (estimated_kcal & met_value strictly blocked for users < 18 via trigger)
create table if not exists public.activity_records (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  activity_type text not null check (
    activity_type in ('walking','running','cycling','gym','yoga','swimming','sports','dancing','movement','other')
  ),
  duration_minutes integer not null check (duration_minutes between 1 and 720),
  intensity text not null check (intensity in ('light', 'moderate', 'vigorous')),
  notes text check (notes is null or char_length(notes) <= 300),
  met_value numeric(4,2) check (met_value is null or (met_value between 1.0 and 20.0)),
  estimated_kcal integer check (estimated_kcal is null or (estimated_kcal between 0 and 10000)),
  source text not null default 'manual' check (source in ('manual', 'csv_import')),
  idempotency_key text check (idempotency_key is null or char_length(idempotency_key) <= 128),
  performed_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  unique (profile_id, idempotency_key)
);
create index if not exists idx_activity_records_profile_time on public.activity_records(profile_id, performed_at desc);

-- 2.14 Notification preferences
create table if not exists public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.family_profiles(id) on delete cascade,
  water_enabled boolean not null default true,
  water_interval_minutes integer not null default 120 check (water_interval_minutes between 30 and 480),
  medicine_enabled boolean not null default true,
  refill_enabled boolean not null default true,
  activity_enabled boolean not null default true,
  weekly_summary_enabled boolean not null default true,
  caregiver_alerts_enabled boolean not null default false,
  snooze_minutes integer not null default 15 check (snooze_minutes between 5 and 60),
  quiet_hours_start text not null default '22:00' check (quiet_hours_start ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  quiet_hours_end text not null default '07:00' check (quiet_hours_end ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  timezone text not null default 'UTC' check (char_length(trim(timezone)) between 1 and 80),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.15 Notification history
create table if not exists public.notification_history (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  category text not null check (category in ('water', 'medicine', 'refill', 'activity', 'summary', 'caregiver')),
  title text not null check (char_length(trim(title)) between 1 and 150),
  body text not null check (char_length(body) <= 500),
  channel text not null check (channel in ('browser', 'voice', 'in_app', 'email')),
  verified_delivery boolean not null default false,
  delivered_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_notif_history_profile_time on public.notification_history(profile_id, delivered_at desc);

-- 2.16 Caregiver relationships (explicit consent, granular scopes & instant revocation)
create table if not exists public.caregiver_relationships (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null references public.family_profiles(id) on delete cascade,
  caregiver_user_id uuid references auth.users(id) on delete set null,
  caregiver_name text not null check (char_length(trim(caregiver_name)) between 2 and 120),
  caregiver_email text not null check (
    caregiver_email = lower(trim(caregiver_email))
    and caregiver_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  relationship text not null check (char_length(trim(relationship)) between 2 and 60),
  status text not null default 'pending' check (status in ('pending', 'active', 'revoked')),
  can_view_water boolean not null default false,
  can_view_medicines boolean not null default false,
  receive_missed_dose_alerts boolean not null default false,
  can_view_activity boolean not null default false,
  can_manage_reminders boolean not null default false,
  invited_at timestamptz not null default timezone('utc', now()),
  accepted_at timestamptz,
  revoked_at timestamptz,
  last_access_at timestamptz,
  constraint chk_caregiver_status_timestamps check (
    (status = 'pending' and revoked_at is null)
    or (status = 'active' and accepted_at is not null and revoked_at is null)
    or (status = 'revoked' and revoked_at is not null)
  )
);
create index if not exists idx_caregiver_owner on public.caregiver_relationships(owner_profile_id);
create index if not exists idx_caregiver_user on public.caregiver_relationships(caregiver_user_id);
create unique index if not exists idx_caregiver_unique_active_invite
  on public.caregiver_relationships(owner_profile_id, caregiver_email)
  where status in ('pending', 'active');

-- 2.17 Accessibility preferences
create table if not exists public.accessibility_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  dark_mode boolean not null default false,
  large_text boolean not null default false,
  high_contrast boolean not null default false,
  reduced_motion boolean not null default false,
  voice_reminders boolean not null default false,
  hide_sensitive_voice_details boolean not null default true,
  ui_mode text not null default 'standard' check (ui_mode in ('standard', 'simplified')),
  rewards_enabled boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.18 Language preferences
create table if not exists public.language_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  language_code text not null default 'en' check (language_code in ('en', 'te', 'hi')),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.19 Wellness achievements (non-competitive, optional)
create table if not exists public.wellness_achievements (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  badge_key text not null check (char_length(trim(badge_key)) between 1 and 60),
  title text not null check (char_length(trim(title)) between 1 and 120),
  earned_at timestamptz not null default timezone('utc', now()),
  unique (profile_id, badge_key)
);

-- -----------------------------------------------------------------------------
-- 3. Age-Related Privacy Safeguards & Updated-At Triggers
-- -----------------------------------------------------------------------------

-- Ensure children (0–12) are always marked guardian_managed = true
create or replace function public.enforce_child_profile_guardrail()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.date_of_birth > (current_date - interval '13 years')::date then
    new.guardian_managed := true;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_family_profiles_child_guardrail on public.family_profiles;
create trigger trg_family_profiles_child_guardrail
  before insert or update on public.family_profiles
  for each row execute function public.enforce_child_profile_guardrail();

-- Block calorie/MET estimates for minors (under 18) even on direct API writes
create or replace function public.enforce_minor_no_calories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_dob date;
begin
  select fp.date_of_birth into profile_dob
  from public.family_profiles fp
  where fp.id = new.profile_id;

  if profile_dob is null then
    raise exception 'Referenced family profile does not exist.';
  end if;

  if profile_dob > (current_date - interval '18 years')::date
     and (new.estimated_kcal is not null or new.met_value is not null) then
    raise exception 'Calorie expenditure and MET estimates are disabled for profiles under age 18.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_activity_minor_no_calories on public.activity_records;
create trigger trg_activity_minor_no_calories
  before insert or update on public.activity_records
  for each row execute function public.enforce_minor_no_calories();

-- updated_at triggers (re-runnable)
drop trigger if exists trg_user_profiles_updated on public.user_profiles;
create trigger trg_user_profiles_updated before update on public.user_profiles for each row execute function public.set_updated_at();

drop trigger if exists trg_family_profiles_updated on public.family_profiles;
create trigger trg_family_profiles_updated before update on public.family_profiles for each row execute function public.set_updated_at();

drop trigger if exists trg_health_profiles_updated on public.health_profiles;
create trigger trg_health_profiles_updated before update on public.health_profiles for each row execute function public.set_updated_at();

drop trigger if exists trg_privacy_consents_updated on public.privacy_consents;
create trigger trg_privacy_consents_updated before update on public.privacy_consents for each row execute function public.set_updated_at();

drop trigger if exists trg_water_goals_updated on public.water_goals;
create trigger trg_water_goals_updated before update on public.water_goals for each row execute function public.set_updated_at();

drop trigger if exists trg_medicine_schedules_updated on public.medicine_schedules;
create trigger trg_medicine_schedules_updated before update on public.medicine_schedules for each row execute function public.set_updated_at();

drop trigger if exists trg_medicine_inventory_updated on public.medicine_inventory;
create trigger trg_medicine_inventory_updated before update on public.medicine_inventory for each row execute function public.set_updated_at();

drop trigger if exists trg_notification_preferences_updated on public.notification_preferences;
create trigger trg_notification_preferences_updated before update on public.notification_preferences for each row execute function public.set_updated_at();

drop trigger if exists trg_accessibility_preferences_updated on public.accessibility_preferences;
create trigger trg_accessibility_preferences_updated before update on public.accessibility_preferences for each row execute function public.set_updated_at();

drop trigger if exists trg_language_preferences_updated on public.language_preferences;
create trigger trg_language_preferences_updated before update on public.language_preferences for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Authorization Helper Functions (SECURITY DEFINER + empty search_path)
-- -----------------------------------------------------------------------------

create or replace function public.owns_profile(target_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.family_profiles fp
    where fp.id = target_profile_id
      and fp.owner_user_id = auth.uid()
  );
$$;

create or replace function public.guardian_can_access(target_profile_id uuid, need_manage boolean default false)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.guardian_permissions gp
    where gp.profile_id = target_profile_id
      and gp.guardian_user_id = auth.uid()
      and gp.revoked_at is null
      and (
        (need_manage and gp.can_manage_routines)
        or (not need_manage and gp.can_view_logs)
      )
  );
$$;

create or replace function public.caregiver_can_access(target_profile_id uuid, scope text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.caregiver_relationships cr
    where cr.owner_profile_id = target_profile_id
      and cr.caregiver_user_id = auth.uid()
      and cr.status = 'active'
      and cr.revoked_at is null
      and (
        (scope = 'any' and (cr.can_view_water or cr.can_view_medicines or cr.can_view_activity or cr.can_manage_reminders))
        or (scope = 'water' and cr.can_view_water)
        or (scope = 'medicines' and cr.can_view_medicines)
        or (scope = 'activity' and cr.can_view_activity)
        or (scope = 'manage_reminders' and cr.can_manage_reminders)
      )
  );
$$;

-- -----------------------------------------------------------------------------
-- 5. Enable Row-Level Security on EVERY Table
-- -----------------------------------------------------------------------------

alter table public.user_profiles enable row level security;
alter table public.family_profiles enable row level security;
alter table public.health_profiles enable row level security;
alter table public.privacy_consents enable row level security;
alter table public.guardian_permissions enable row level security;
alter table public.water_goals enable row level security;
alter table public.water_intake_logs enable row level security;
alter table public.water_photo_records enable row level security;
alter table public.medicine_schedules enable row level security;
alter table public.medicine_dose_events enable row level security;
alter table public.medicine_inventory enable row level security;
alter table public.medicine_refill_logs enable row level security;
alter table public.activity_records enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.notification_history enable row level security;
alter table public.caregiver_relationships enable row level security;
alter table public.accessibility_preferences enable row level security;
alter table public.language_preferences enable row level security;
alter table public.wellness_achievements enable row level security;

-- -----------------------------------------------------------------------------
-- 6. Strict RLS Policies (TO authenticated ONLY — anon gets ZERO access)
-- -----------------------------------------------------------------------------

-- user_profiles
drop policy if exists "user_profiles_select" on public.user_profiles;
drop policy if exists "user_profiles_insert" on public.user_profiles;
drop policy if exists "user_profiles_update" on public.user_profiles;
drop policy if exists "user_profiles_delete" on public.user_profiles;
drop policy if exists "user_profiles_self" on public.user_profiles;
create policy "user_profiles_select" on public.user_profiles for select to authenticated using (auth.uid() = id);
create policy "user_profiles_insert" on public.user_profiles for insert to authenticated with check (auth.uid() = id);
create policy "user_profiles_update" on public.user_profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "user_profiles_delete" on public.user_profiles for delete to authenticated using (auth.uid() = id);

-- family_profiles (owner full control; active guardian/caregiver read-only for shared profile)
drop policy if exists "family_profiles_owner" on public.family_profiles;
drop policy if exists "family_profiles_select" on public.family_profiles;
drop policy if exists "family_profiles_insert" on public.family_profiles;
drop policy if exists "family_profiles_update" on public.family_profiles;
drop policy if exists "family_profiles_delete" on public.family_profiles;
create policy "family_profiles_select" on public.family_profiles for select to authenticated
  using (owner_user_id = auth.uid() or public.guardian_can_access(id, false) or public.caregiver_can_access(id, 'any'));
create policy "family_profiles_insert" on public.family_profiles for insert to authenticated
  with check (owner_user_id = auth.uid());
create policy "family_profiles_update" on public.family_profiles for update to authenticated
  using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());
create policy "family_profiles_delete" on public.family_profiles for delete to authenticated
  using (owner_user_id = auth.uid());

-- health_profiles (owner ONLY — never shared automatically with caregivers)
drop policy if exists "health_profiles_owner" on public.health_profiles;
drop policy if exists "health_profiles_select" on public.health_profiles;
drop policy if exists "health_profiles_insert" on public.health_profiles;
drop policy if exists "health_profiles_update" on public.health_profiles;
drop policy if exists "health_profiles_delete" on public.health_profiles;
create policy "health_profiles_select" on public.health_profiles for select to authenticated using (public.owns_profile(profile_id));
create policy "health_profiles_insert" on public.health_profiles for insert to authenticated with check (public.owns_profile(profile_id));
create policy "health_profiles_update" on public.health_profiles for update to authenticated using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "health_profiles_delete" on public.health_profiles for delete to authenticated using (public.owns_profile(profile_id));

-- privacy_consents (FIXED: must own BOTH user_id AND profile_id)
drop policy if exists "privacy_consents_owner" on public.privacy_consents;
drop policy if exists "privacy_consents_select" on public.privacy_consents;
drop policy if exists "privacy_consents_insert" on public.privacy_consents;
drop policy if exists "privacy_consents_update" on public.privacy_consents;
drop policy if exists "privacy_consents_delete" on public.privacy_consents;
create policy "privacy_consents_select" on public.privacy_consents for select to authenticated
  using (user_id = auth.uid() and public.owns_profile(profile_id));
create policy "privacy_consents_insert" on public.privacy_consents for insert to authenticated
  with check (user_id = auth.uid() and public.owns_profile(profile_id));
create policy "privacy_consents_update" on public.privacy_consents for update to authenticated
  using (user_id = auth.uid() and public.owns_profile(profile_id))
  with check (user_id = auth.uid() and public.owns_profile(profile_id));
create policy "privacy_consents_delete" on public.privacy_consents for delete to authenticated
  using (user_id = auth.uid() and public.owns_profile(profile_id));

-- guardian_permissions (FIXED: only profile owner can INSERT/UPDATE/DELETE; guardian can SELECT own grant)
drop policy if exists "guardian_permissions_owner" on public.guardian_permissions;
drop policy if exists "guardian_permissions_select" on public.guardian_permissions;
drop policy if exists "guardian_permissions_insert" on public.guardian_permissions;
drop policy if exists "guardian_permissions_update" on public.guardian_permissions;
drop policy if exists "guardian_permissions_delete" on public.guardian_permissions;
create policy "guardian_permissions_select" on public.guardian_permissions for select to authenticated
  using (public.owns_profile(profile_id) or guardian_user_id = auth.uid());
create policy "guardian_permissions_insert" on public.guardian_permissions for insert to authenticated
  with check (public.owns_profile(profile_id));
create policy "guardian_permissions_update" on public.guardian_permissions for update to authenticated
  using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "guardian_permissions_delete" on public.guardian_permissions for delete to authenticated
  using (public.owns_profile(profile_id));

-- water_goals
drop policy if exists "water_goals_owner" on public.water_goals;
drop policy if exists "water_goals_select" on public.water_goals;
drop policy if exists "water_goals_insert" on public.water_goals;
drop policy if exists "water_goals_update" on public.water_goals;
drop policy if exists "water_goals_delete" on public.water_goals;
create policy "water_goals_select" on public.water_goals for select to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, false) or public.caregiver_can_access(profile_id, 'water'));
create policy "water_goals_insert" on public.water_goals for insert to authenticated
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "water_goals_update" on public.water_goals for update to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true))
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "water_goals_delete" on public.water_goals for delete to authenticated
  using (public.owns_profile(profile_id));

-- water_intake_logs
drop policy if exists "water_logs_select" on public.water_intake_logs;
drop policy if exists "water_logs_write" on public.water_intake_logs;
drop policy if exists "water_logs_insert" on public.water_intake_logs;
drop policy if exists "water_logs_update" on public.water_intake_logs;
drop policy if exists "water_logs_delete" on public.water_intake_logs;
create policy "water_logs_select" on public.water_intake_logs for select to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, false) or public.caregiver_can_access(profile_id, 'water'));
create policy "water_logs_insert" on public.water_intake_logs for insert to authenticated
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "water_logs_update" on public.water_intake_logs for update to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true))
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "water_logs_delete" on public.water_intake_logs for delete to authenticated
  using (public.owns_profile(profile_id));

-- water_photo_records (strictly owner only; no caregiver photo exposure by default)
drop policy if exists "water_photos_owner" on public.water_photo_records;
drop policy if exists "water_photos_select" on public.water_photo_records;
drop policy if exists "water_photos_insert" on public.water_photo_records;
drop policy if exists "water_photos_delete" on public.water_photo_records;
create policy "water_photos_select" on public.water_photo_records for select to authenticated
  using (public.owns_profile(profile_id));
create policy "water_photos_insert" on public.water_photo_records for insert to authenticated
  with check (
    public.owns_profile(profile_id)
    and split_part(storage_path, '/', 1) = auth.uid()::text
    and split_part(storage_path, '/', 2) = profile_id::text
  );
create policy "water_photos_delete" on public.water_photo_records for delete to authenticated
  using (public.owns_profile(profile_id));

-- medicine_schedules
drop policy if exists "med_schedules_select" on public.medicine_schedules;
drop policy if exists "med_schedules_write" on public.medicine_schedules;
drop policy if exists "med_schedules_insert" on public.medicine_schedules;
drop policy if exists "med_schedules_update" on public.medicine_schedules;
drop policy if exists "med_schedules_delete" on public.medicine_schedules;
create policy "med_schedules_select" on public.medicine_schedules for select to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, false) or public.caregiver_can_access(profile_id, 'medicines'));
create policy "med_schedules_insert" on public.medicine_schedules for insert to authenticated
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "med_schedules_update" on public.medicine_schedules for update to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true))
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "med_schedules_delete" on public.medicine_schedules for delete to authenticated
  using (public.owns_profile(profile_id));

-- medicine_dose_events
drop policy if exists "dose_events_select" on public.medicine_dose_events;
drop policy if exists "dose_events_write" on public.medicine_dose_events;
drop policy if exists "dose_events_insert" on public.medicine_dose_events;
drop policy if exists "dose_events_update" on public.medicine_dose_events;
drop policy if exists "dose_events_delete" on public.medicine_dose_events;
create policy "dose_events_select" on public.medicine_dose_events for select to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, false) or public.caregiver_can_access(profile_id, 'medicines'));
create policy "dose_events_insert" on public.medicine_dose_events for insert to authenticated
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "dose_events_update" on public.medicine_dose_events for update to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true))
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "dose_events_delete" on public.medicine_dose_events for delete to authenticated
  using (public.owns_profile(profile_id));

-- medicine_inventory
drop policy if exists "med_inventory_owner" on public.medicine_inventory;
drop policy if exists "med_inventory_select" on public.medicine_inventory;
drop policy if exists "med_inventory_insert" on public.medicine_inventory;
drop policy if exists "med_inventory_update" on public.medicine_inventory;
drop policy if exists "med_inventory_delete" on public.medicine_inventory;
create policy "med_inventory_select" on public.medicine_inventory for select to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, false) or public.caregiver_can_access(profile_id, 'medicines'));
create policy "med_inventory_insert" on public.medicine_inventory for insert to authenticated
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "med_inventory_update" on public.medicine_inventory for update to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true))
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "med_inventory_delete" on public.medicine_inventory for delete to authenticated
  using (public.owns_profile(profile_id));

-- medicine_refill_logs
drop policy if exists "refill_logs_select" on public.medicine_refill_logs;
drop policy if exists "refill_logs_insert" on public.medicine_refill_logs;
drop policy if exists "refill_logs_delete" on public.medicine_refill_logs;
create policy "refill_logs_select" on public.medicine_refill_logs for select to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, false) or public.caregiver_can_access(profile_id, 'medicines'));
create policy "refill_logs_insert" on public.medicine_refill_logs for insert to authenticated
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "refill_logs_delete" on public.medicine_refill_logs for delete to authenticated
  using (public.owns_profile(profile_id));

-- activity_records
drop policy if exists "activity_select" on public.activity_records;
drop policy if exists "activity_write" on public.activity_records;
drop policy if exists "activity_insert" on public.activity_records;
drop policy if exists "activity_update" on public.activity_records;
drop policy if exists "activity_delete" on public.activity_records;
create policy "activity_select" on public.activity_records for select to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, false) or public.caregiver_can_access(profile_id, 'activity'));
create policy "activity_insert" on public.activity_records for insert to authenticated
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "activity_update" on public.activity_records for update to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true))
  with check (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, true));
create policy "activity_delete" on public.activity_records for delete to authenticated
  using (public.owns_profile(profile_id));

-- notification_preferences (owner full control; caregiver with manage_reminders can read & update)
drop policy if exists "notif_prefs_owner" on public.notification_preferences;
drop policy if exists "notif_prefs_select" on public.notification_preferences;
drop policy if exists "notif_prefs_insert" on public.notification_preferences;
drop policy if exists "notif_prefs_update" on public.notification_preferences;
drop policy if exists "notif_prefs_delete" on public.notification_preferences;
create policy "notif_prefs_select" on public.notification_preferences for select to authenticated
  using (public.owns_profile(profile_id) or public.guardian_can_access(profile_id, false) or public.caregiver_can_access(profile_id, 'manage_reminders'));
create policy "notif_prefs_insert" on public.notification_preferences for insert to authenticated
  with check (public.owns_profile(profile_id));
create policy "notif_prefs_update" on public.notification_preferences for update to authenticated
  using (public.owns_profile(profile_id) or public.caregiver_can_access(profile_id, 'manage_reminders'))
  with check (public.owns_profile(profile_id) or public.caregiver_can_access(profile_id, 'manage_reminders'));
create policy "notif_prefs_delete" on public.notification_preferences for delete to authenticated
  using (public.owns_profile(profile_id));

-- notification_history (owner only)
drop policy if exists "notif_history_owner" on public.notification_history;
drop policy if exists "notif_history_select" on public.notification_history;
drop policy if exists "notif_history_insert" on public.notification_history;
drop policy if exists "notif_history_delete" on public.notification_history;
create policy "notif_history_select" on public.notification_history for select to authenticated
  using (public.owns_profile(profile_id));
create policy "notif_history_insert" on public.notification_history for insert to authenticated
  with check (public.owns_profile(profile_id));
create policy "notif_history_delete" on public.notification_history for delete to authenticated
  using (public.owns_profile(profile_id));

-- caregiver_relationships (FIXED: caregiver cannot DELETE or escalate permissions)
drop policy if exists "caregiver_rel_access" on public.caregiver_relationships;
drop policy if exists "caregiver_rel_select" on public.caregiver_relationships;
drop policy if exists "caregiver_rel_insert" on public.caregiver_relationships;
drop policy if exists "caregiver_rel_update" on public.caregiver_relationships;
drop policy if exists "caregiver_rel_delete" on public.caregiver_relationships;
create policy "caregiver_rel_select" on public.caregiver_relationships for select to authenticated
  using (public.owns_profile(owner_profile_id) or caregiver_user_id = auth.uid());
create policy "caregiver_rel_insert" on public.caregiver_relationships for insert to authenticated
  with check (public.owns_profile(owner_profile_id));
create policy "caregiver_rel_update" on public.caregiver_relationships for update to authenticated
  using (public.owns_profile(owner_profile_id))
  with check (public.owns_profile(owner_profile_id));
create policy "caregiver_rel_delete" on public.caregiver_relationships for delete to authenticated
  using (public.owns_profile(owner_profile_id));

-- accessibility_preferences
drop policy if exists "a11y_prefs_self" on public.accessibility_preferences;
drop policy if exists "a11y_prefs_select" on public.accessibility_preferences;
drop policy if exists "a11y_prefs_insert" on public.accessibility_preferences;
drop policy if exists "a11y_prefs_update" on public.accessibility_preferences;
drop policy if exists "a11y_prefs_delete" on public.accessibility_preferences;
create policy "a11y_prefs_select" on public.accessibility_preferences for select to authenticated using (user_id = auth.uid());
create policy "a11y_prefs_insert" on public.accessibility_preferences for insert to authenticated with check (user_id = auth.uid());
create policy "a11y_prefs_update" on public.accessibility_preferences for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "a11y_prefs_delete" on public.accessibility_preferences for delete to authenticated using (user_id = auth.uid());

-- language_preferences
drop policy if exists "lang_prefs_self" on public.language_preferences;
drop policy if exists "lang_prefs_select" on public.language_preferences;
drop policy if exists "lang_prefs_insert" on public.language_preferences;
drop policy if exists "lang_prefs_update" on public.language_preferences;
drop policy if exists "lang_prefs_delete" on public.language_preferences;
create policy "lang_prefs_select" on public.language_preferences for select to authenticated using (user_id = auth.uid());
create policy "lang_prefs_insert" on public.language_preferences for insert to authenticated with check (user_id = auth.uid());
create policy "lang_prefs_update" on public.language_preferences for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "lang_prefs_delete" on public.language_preferences for delete to authenticated using (user_id = auth.uid());

-- wellness_achievements
drop policy if exists "achievements_owner" on public.wellness_achievements;
drop policy if exists "achievements_select" on public.wellness_achievements;
drop policy if exists "achievements_insert" on public.wellness_achievements;
drop policy if exists "achievements_delete" on public.wellness_achievements;
create policy "achievements_select" on public.wellness_achievements for select to authenticated using (public.owns_profile(profile_id));
create policy "achievements_insert" on public.wellness_achievements for insert to authenticated with check (public.owns_profile(profile_id));
create policy "achievements_delete" on public.wellness_achievements for delete to authenticated using (public.owns_profile(profile_id));

-- -----------------------------------------------------------------------------
-- 7. Explicit Data API Grants (REQUIRED when auto-API access is disabled)
--    Zero privileges granted to `public` or `anon`.
-- -----------------------------------------------------------------------------

revoke all on all tables in schema public from public, anon;
revoke all on all sequences in schema public from public, anon;
revoke all on all functions in schema public from public, anon;

grant usage on schema public to authenticated;

-- Explicit per-table grants (least privilege for each table)
grant select, insert, update, delete on table public.user_profiles to authenticated;
grant select, insert, update, delete on table public.family_profiles to authenticated;
grant select, insert, update, delete on table public.health_profiles to authenticated;
grant select, insert, update, delete on table public.privacy_consents to authenticated;
grant select, insert, update, delete on table public.guardian_permissions to authenticated;
grant select, insert, update, delete on table public.water_goals to authenticated;
grant select, insert, update, delete on table public.water_intake_logs to authenticated;
grant select, insert, delete on table public.water_photo_records to authenticated;
grant select, insert, update, delete on table public.medicine_schedules to authenticated;
grant select, insert, update, delete on table public.medicine_dose_events to authenticated;
grant select, insert, update, delete on table public.medicine_inventory to authenticated;
grant select, insert, delete on table public.medicine_refill_logs to authenticated;
grant select, insert, update, delete on table public.activity_records to authenticated;
grant select, insert, update, delete on table public.notification_preferences to authenticated;
grant select, insert, delete on table public.notification_history to authenticated;
grant select, insert, update, delete on table public.caregiver_relationships to authenticated;
grant select, insert, update, delete on table public.accessibility_preferences to authenticated;
grant select, insert, update, delete on table public.language_preferences to authenticated;
grant select, insert, delete on table public.wellness_achievements to authenticated;

-- Allow authenticated role to execute RLS helper & validation functions only
grant execute on function public.is_valid_uuid(text) to authenticated;
grant execute on function public.all_valid_hhmm(text[]) to authenticated;
grant execute on function public.all_valid_weekdays(integer[]) to authenticated;
grant execute on function public.owns_profile(uuid) to authenticated;
grant execute on function public.guardian_can_access(uuid, boolean) to authenticated;
grant execute on function public.caregiver_can_access(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 8. Private Supabase Storage Bucket & Policies (`water-photos`)
--    Path format: {owner_user_id}/{profile_id}/{filename}
--    Photos are immutable (select/insert/delete only — no public URLs).
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('water-photos', 'water-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "water_photos_storage_owner_select" on storage.objects;
drop policy if exists "water_photos_storage_owner_insert" on storage.objects;
drop policy if exists "water_photos_storage_owner_delete" on storage.objects;

create policy "water_photos_storage_owner_select"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'water-photos'
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[1] = auth.uid()::text
    and case
      when public.is_valid_uuid((storage.foldername(name))[2])
      then public.owns_profile(((storage.foldername(name))[2])::uuid)
      else false
    end
  );

create policy "water_photos_storage_owner_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'water-photos'
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[1] = auth.uid()::text
    and case
      when public.is_valid_uuid((storage.foldername(name))[2])
      then public.owns_profile(((storage.foldername(name))[2])::uuid)
      else false
    end
  );

create policy "water_photos_storage_owner_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'water-photos'
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[1] = auth.uid()::text
    and case
      when public.is_valid_uuid((storage.foldername(name))[2])
      then public.owns_profile(((storage.foldername(name))[2])::uuid)
      else false
    end
  );

commit;
