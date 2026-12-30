-- ============================================================================
-- Turbo Fit — Complete Supabase Auth & Postgres Schema + Row-Level Security
-- Run this entire script in the Supabase SQL Editor.
-- Tables: profiles, exercises, assigned_workouts, client_targets, daily_logs, submissions
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. PROFILES TABLE (id, email, full_name, role, is_active, coach_id, created_at)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'client' check (role in ('admin', 'coach', 'client')),
  is_active boolean not null default true,
  coach_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Safe migrations if profiles already existed from an earlier version
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists is_active boolean not null default true;
alter table public.profiles add column if not exists coach_id uuid references public.profiles (id) on delete set null;

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_is_active on public.profiles (is_active);
create index if not exists idx_profiles_coach_id on public.profiles (coach_id);

-- ----------------------------------------------------------------------------
-- 2. EXERCISES TABLE (Categorized library with working muscles — NO video columns)
-- ----------------------------------------------------------------------------
create table if not exists public.exercises (
  id text primary key,
  name_en text not null,
  name_ar text not null,
  category text not null check (
    category in (
      'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms',
      'quads', 'hamstrings', 'glutes', 'calves', 'abs'
    )
  ),
  primary_muscles text[] not null default '{}',
  secondary_muscles text[] not null default '{}',
  equipment_en text not null default 'Gym',
  equipment_ar text not null default 'الجيم',
  default_sets integer not null default 3,
  default_reps text not null default '10-12',
  created_at timestamptz not null default now()
);

create index if not exists idx_exercises_category on public.exercises (category);

-- ----------------------------------------------------------------------------
-- 3. ASSIGNED WORKOUTS TABLE (Coach/Admin assigns exercises to clients, default 3 sets)
-- ----------------------------------------------------------------------------
create table if not exists public.assigned_workouts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  coach_id uuid references public.profiles (id) on delete set null,
  exercise_id text not null references public.exercises (id) on delete cascade,
  sets integer not null default 3 check (sets >= 1 and sets <= 20),
  reps text not null default '10-12',
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_assigned_workouts_client_id on public.assigned_workouts (client_id);
create index if not exists idx_assigned_workouts_coach_id on public.assigned_workouts (coach_id);

-- ----------------------------------------------------------------------------
-- 4. CLIENT TARGETS TABLE (Custom Daily Calorie & Water Targets, default 2000 ml / 2.0 L)
-- ----------------------------------------------------------------------------
create table if not exists public.client_targets (
  client_id uuid primary key references public.profiles (id) on delete cascade,
  coach_id uuid references public.profiles (id) on delete set null,
  daily_calories integer not null default 2000 check (daily_calories >= 800 and daily_calories <= 8000),
  daily_water_ml integer not null default 2000 check (daily_water_ml >= 500 and daily_water_ml <= 10000),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. DAILY LOGS TABLE (Keyed by local YYYY-MM-DD so each day resets at 12:00 AM local time)
-- ----------------------------------------------------------------------------
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  log_date date not null,
  calories_consumed integer not null default 0 check (calories_consumed >= 0),
  food_entries jsonb not null default '[]'::jsonb,
  water_ml integer not null default 0 check (water_ml >= 0),
  water_history jsonb not null default '[]'::jsonb,
  workout_progress jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (client_id, log_date)
);

create index if not exists idx_daily_logs_client_date on public.daily_logs (client_id, log_date desc);

-- ----------------------------------------------------------------------------
-- 6. SUBMISSIONS TABLE (InBody-style estimates sent to Coach/Admin)
-- ----------------------------------------------------------------------------
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users (id) on delete cascade,
  coach_id uuid references public.profiles (id) on delete set null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_submissions_client_id on public.submissions (client_id);
create index if not exists idx_submissions_coach_id on public.submissions (coach_id);
create index if not exists idx_submissions_created_at on public.submissions (created_at desc);

-- ----------------------------------------------------------------------------
-- 7. SECURITY DEFINER HELPERS (Prevents RLS infinite recursion)
-- ----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_is_active()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select is_active from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_coach_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role in ('coach', 'admin') from public.profiles where id = auth.uid()), false);
$$;

revoke all on function public.current_user_role() from public;
revoke all on function public.current_user_is_active() from public;
revoke all on function public.is_coach_or_admin() from public;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.current_user_is_active() to authenticated;
grant execute on function public.is_coach_or_admin() to authenticated;

-- ----------------------------------------------------------------------------
-- 8. AUTH SIGNUP TRIGGER (Auto-creates active 'client' profile + default targets)
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, is_active)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    'client',
    true
  )
  on conflict (id) do nothing;

  insert into public.client_targets (client_id, daily_calories, daily_water_ml)
  values (new.id, 2000, 2000)
  on conflict (client_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 9. ENABLE ROW-LEVEL SECURITY (RLS) ON ALL TABLES
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.assigned_workouts enable row level security;
alter table public.client_targets enable row level security;
alter table public.daily_logs enable row level security;
alter table public.submissions enable row level security;

-- === PROFILES POLICIES ===
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_select_coach_clients" on public.profiles;
create policy "profiles_select_coach_clients"
  on public.profiles for select
  to authenticated
  using (public.current_user_role() = 'coach' and role = 'client');

drop policy if exists "profiles_select_admin_all" on public.profiles;
create policy "profiles_select_admin_all"
  on public.profiles for select
  to authenticated
  using (public.current_user_role() = 'admin');

drop policy if exists "profiles_insert_own_client" on public.profiles;
create policy "profiles_insert_own_client"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'client' and is_active = true);

-- Clients can update own name/profile ONLY; cannot escalate role or unpause themselves
drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = public.current_user_role()
    and is_active = public.current_user_is_active()
  );

-- Coaches can pause/reactivate (toggle is_active) and manage client profiles (cannot change role)
drop policy if exists "profiles_update_coach_clients" on public.profiles;
create policy "profiles_update_coach_clients"
  on public.profiles for update
  to authenticated
  using (public.current_user_role() = 'coach' and role = 'client')
  with check (public.current_user_role() = 'coach' and role = 'client');

-- Admins have full update access over all profiles (including roles & pause status)
drop policy if exists "profiles_update_admin_all" on public.profiles;
create policy "profiles_update_admin_all"
  on public.profiles for update
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- === EXERCISES POLICIES ===
drop policy if exists "exercises_select_authenticated" on public.exercises;
create policy "exercises_select_authenticated"
  on public.exercises for select
  to authenticated
  using (true);

drop policy if exists "exercises_admin_manage" on public.exercises;
create policy "exercises_admin_manage"
  on public.exercises for all
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- === ASSIGNED WORKOUTS POLICIES ===
drop policy if exists "assigned_workouts_client_select_own" on public.assigned_workouts;
create policy "assigned_workouts_client_select_own"
  on public.assigned_workouts for select
  to authenticated
  using (client_id = auth.uid() and public.current_user_is_active());

drop policy if exists "assigned_workouts_coach_admin_all" on public.assigned_workouts;
create policy "assigned_workouts_coach_admin_all"
  on public.assigned_workouts for all
  to authenticated
  using (public.is_coach_or_admin())
  with check (public.is_coach_or_admin());

-- === CLIENT TARGETS POLICIES ===
drop policy if exists "client_targets_client_select_own" on public.client_targets;
create policy "client_targets_client_select_own"
  on public.client_targets for select
  to authenticated
  using (client_id = auth.uid());

drop policy if exists "client_targets_coach_admin_all" on public.client_targets;
create policy "client_targets_coach_admin_all"
  on public.client_targets for all
  to authenticated
  using (public.is_coach_or_admin())
  with check (public.is_coach_or_admin());

-- === DAILY LOGS POLICIES ===
drop policy if exists "daily_logs_client_own" on public.daily_logs;
create policy "daily_logs_client_own"
  on public.daily_logs for all
  to authenticated
  using (client_id = auth.uid() and public.current_user_is_active())
  with check (client_id = auth.uid() and public.current_user_is_active());

drop policy if exists "daily_logs_coach_admin_select" on public.daily_logs;
create policy "daily_logs_coach_admin_select"
  on public.daily_logs for select
  to authenticated
  using (public.is_coach_or_admin());

-- === SUBMISSIONS POLICIES ===
drop policy if exists "submissions_client_own" on public.submissions;
create policy "submissions_client_own"
  on public.submissions for all
  to authenticated
  using (client_id = auth.uid() and public.current_user_is_active())
  with check (client_id = auth.uid() and public.current_user_is_active());

drop policy if exists "submissions_coach_admin_all" on public.submissions;
create policy "submissions_coach_admin_all"
  on public.submissions for all
  to authenticated
  using (public.is_coach_or_admin())
  with check (public.is_coach_or_admin());

-- ----------------------------------------------------------------------------
-- 10. SEED CATEGORIZED EXERCISE LIBRARY (36 exercises across all 11 muscle groups)
-- ----------------------------------------------------------------------------
insert into public.exercises (id, name_en, name_ar, category, primary_muscles, secondary_muscles, equipment_en, equipment_ar, default_sets, default_reps)
values
  -- Chest
  ('bench_press', 'Barbell Bench Press', 'بنش بريس بار (صدر مستوي)', 'chest', array['chest'], array['front_delts', 'triceps'], 'Barbell & Bench', 'بار وبنش', 3, '8-10'),
  ('incline_db_press', 'Incline Dumbbell Press', 'ضغط صدر عالي بالدمبل', 'chest', array['chest'], array['front_delts', 'triceps'], 'Dumbbells & Incline Bench', 'دمبل وبنش مائل', 3, '10-12'),
  ('cable_fly', 'Standing Cable Fly', 'تفتيح صدر بالكابل', 'chest', array['chest'], array['front_delts'], 'Cable Machine', 'جهاز الكابل', 3, '12-15'),
  ('chest_dips', 'Chest Dips', 'متوازي للصدر', 'chest', array['chest'], array['triceps', 'front_delts'], 'Dip Bars', 'جهاز المتوازي', 3, '8-12'),
  -- Back
  ('lat_pulldown', 'Wide-Grip Lat Pulldown', 'سحب عالي واسع (لات بول داون)', 'back', array['lats'], array['upper_back', 'biceps', 'rear_delts'], 'Lat Pulldown', 'جهاز السحب العالي', 3, '10-12'),
  ('barbell_row', 'Bent-Over Barbell Row', 'تجديف بالبار (باربيل رو)', 'back', array['upper_back', 'lats'], array['rear_delts', 'biceps', 'lower_back'], 'Barbell', 'بار أوليمبي', 3, '8-10'),
  ('seated_cable_row', 'Seated Cable Row', 'سحب أرضي جالس بالكابل', 'back', array['upper_back', 'lats'], array['biceps', 'rear_delts'], 'Cable Machine', 'جهاز الكابل الأرضي', 3, '10-12'),
  ('single_arm_db_row', 'Single-Arm Dumbbell Row', 'تجديف فردي بالدمبل', 'back', array['lats', 'upper_back'], array['biceps', 'rear_delts'], 'Dumbbell & Bench', 'دمبل وبنش', 3, '10-12'),
  ('back_extension', 'Hyperextension (Lower Back)', 'تمرين القطنية (أسفل الظهر)', 'back', array['lower_back'], array['glutes', 'hamstrings'], 'Hyperextension Bench', 'جهاز القطنية', 3, '12-15'),
  -- Shoulders
  ('lateral_raise', 'Dumbbell Lateral Raises', 'رفرفة جانبية بالدمبل', 'shoulders', array['side_delts'], array['traps'], 'Dumbbells', 'دمبل', 3, '12-15'),
  ('overhead_press', 'Overhead Shoulder Press', 'ضغط كتف أمامي بالبار / الدمبل', 'shoulders', array['front_delts', 'side_delts'], array['triceps', 'traps'], 'Barbell / Dumbbells', 'بار أو دمبل', 3, '8-10'),
  ('face_pull', 'Cable Face Pulls', 'سحب الحبل للوجه (فيس بول)', 'shoulders', array['rear_delts'], array['upper_back', 'traps'], 'Cable & Rope', 'كابل وحبل', 3, '15-20'),
  ('rear_delt_fly', 'Reverse Pec Deck (Rear Delt Fly)', 'فراشة خلفي للكتف الخلفي', 'shoulders', array['rear_delts'], array['upper_back'], 'Pec Deck Machine', 'جهاز الفراشة', 3, '12-15'),
  ('dumbbell_shrugs', 'Dumbbell Shrugs', 'ترابيس بالدمبل (شراجز)', 'shoulders', array['traps'], array['forearms'], 'Dumbbells', 'دمبل', 3, '12-15'),
  -- Biceps
  ('bicep_curl', 'Dumbbell Bicep Curls', 'تبادل بايسبس بالدمبل', 'biceps', array['biceps'], array['forearms'], 'Dumbbells', 'دمبل', 3, '10-12'),
  ('barbell_curl', 'EZ-Bar / Barbell Bicep Curl', 'بايسبس بالبار الزجزاج / المستقيم', 'biceps', array['biceps'], array['forearms'], 'EZ-Bar / Barbell', 'بار زجزاج أو مستقيم', 3, '10-12'),
  ('hammer_curl', 'Dumbbell Hammer Curls', 'هامر كيرل (شاكوش للباي والساعد)', 'biceps', array['biceps', 'forearms'], array[]::text[], 'Dumbbells', 'دمبل', 3, '10-12'),
  ('preacher_curl', 'Preacher Curl', 'بايسبس ارتكاز (بريتشر كيرل)', 'biceps', array['biceps'], array['forearms'], 'Preacher Bench', 'جهاز الارتكاز', 3, '10-12'),
  -- Triceps
  ('tricep_pushdown', 'Tricep Rope Pushdown', 'دفع ترايسبس بالحبل على الكابل', 'triceps', array['triceps'], array['forearms'], 'Cable & Rope', 'كابل وحبل', 3, '12-15'),
  ('overhead_tricep_ext', 'Overhead Tricep Extension', 'تمديد ترايسبس خلف الرأس', 'triceps', array['triceps'], array[]::text[], 'Cable / Dumbbell', 'كابل أو دمبل', 3, '10-12'),
  ('skull_crushers', 'EZ-Bar Skull Crushers', 'ترايسبس نائم بالبار (سكال كراشر)', 'triceps', array['triceps'], array['forearms'], 'EZ-Bar & Bench', 'بار زجزاج وبنش', 3, '10-12'),
  -- Forearms
  ('wrist_curl', 'Seated Dumbbell Wrist Curls', 'سواعد داخلي بالدمبل', 'forearms', array['forearms'], array[]::text[], 'Dumbbells', 'دمبل', 3, '15-20'),
  ('reverse_curl', 'Reverse Barbell Curl', 'بايسبس مقلوب للساعد', 'forearms', array['forearms'], array['biceps'], 'Barbell / EZ-Bar', 'بار', 3, '12-15'),
  -- Quads
  ('barbell_squat', 'Barbell Back Squat', 'سكوات خلفي بالبار', 'quads', array['quads', 'glutes'], array['hamstrings', 'lower_back', 'abs'], 'Barbell & Rack', 'بار وراك سكوات', 3, '8-10'),
  ('leg_press', '45° Leg Press', 'دفع أرجل (ليج بريس)', 'quads', array['quads'], array['glutes', 'hamstrings'], 'Leg Press Machine', 'جهاز الليج بريس', 3, '10-12'),
  ('leg_extension', 'Seated Leg Extension', 'رفرفة أمامي للرجل (ليج إكستنشن)', 'quads', array['quads'], array[]::text[], 'Leg Extension Machine', 'جهاز الأماميات', 3, '12-15'),
  ('bulgarian_split_squat', 'Bulgarian Split Squat', 'سكوات بلغاري فردي', 'quads', array['quads', 'glutes'], array['hamstrings', 'abs'], 'Dumbbells & Bench', 'دمبل وبنش', 3, '10 / leg'),
  -- Hamstrings
  ('romanian_deadlift', 'Romanian Deadlift (RDL)', 'ديدليفت روماني (خلفيات)', 'hamstrings', array['hamstrings', 'glutes'], array['lower_back', 'forearms'], 'Barbell / Dumbbells', 'بار أو دمبل', 3, '8-10'),
  ('seated_leg_curl', 'Seated Leg Curl', 'ثني أرجل خلفي جالس (ليج كيرل)', 'hamstrings', array['hamstrings'], array['calves'], 'Leg Curl Machine', 'جهاز الخلفيات الجالس', 3, '12-15'),
  ('lying_leg_curl', 'Lying Leg Curl', 'ثني أرجل خلفي نائم', 'hamstrings', array['hamstrings'], array['calves'], 'Lying Curl Machine', 'جهاز الخلفيات النائم', 3, '12-15'),
  -- Glutes
  ('hip_thrust', 'Barbell Hip Thrust', 'هيب ثراست بالبار (جلوتس)', 'glutes', array['glutes'], array['hamstrings', 'quads'], 'Barbell & Bench', 'بار وبنش', 3, '10-12'),
  ('walking_lunges', 'Dumbbell Walking Lunges', 'طعن بالمشي بالدمبل (لانجز)', 'glutes', array['glutes', 'quads'], array['hamstrings', 'calves'], 'Dumbbells', 'دمبل', 3, '12 / leg'),
  -- Calves
  ('standing_calf_raise', 'Standing Calf Raises', 'سمانة واقف (كالف رايز)', 'calves', array['calves'], array[]::text[], 'Calf Machine', 'جهاز السمانة', 3, '15-20'),
  ('seated_calf_raise', 'Seated Calf Raises', 'سمانة جالس', 'calves', array['calves'], array[]::text[], 'Seated Calf Machine', 'جهاز السمانة الجالس', 3, '15-20'),
  -- Abs / Core
  ('plank', 'Forearm Plank', 'بلانك ثابت للبطن والكور', 'abs', array['abs'], array['obliques', 'lower_back'], 'Bodyweight', 'وزن الجسم', 3, '45-60s'),
  ('cable_crunch', 'Kneeling Cable Crunch', 'بطن بالكابل (كابل كرانش)', 'abs', array['abs'], array['obliques'], 'Cable & Rope', 'كابل وحبل', 3, '15-20'),
  ('hanging_leg_raise', 'Hanging Leg Raises', 'رفع أرجل معلق للبطن السفلي', 'abs', array['abs', 'obliques'], array['forearms'], 'Pull-Up Bar', 'عقلة', 3, '10-15')
on conflict (id) do nothing;

-- ============================================================================
-- OPTIONAL: Promote your own account to 'admin' or 'coach' after signing up
-- ============================================================================
-- update public.profiles set role = 'admin', is_active = true where email = 'your-admin@email.com';
-- update public.profiles set role = 'coach', is_active = true where email = 'your-coach@email.com';
