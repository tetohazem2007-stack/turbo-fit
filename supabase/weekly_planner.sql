-- ============================================================================
-- Turbo Fit — 7-Day Weekly Planner Tables & RLS Policies
-- Tables: weekly_plan_days, weekly_plan_meals, weekly_plan_trainings
-- ============================================================================

create table if not exists public.weekly_plan_days (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  day_of_week integer not null check (day_of_week between 1 and 7),
  is_rest_day boolean not null default false,
  notes text,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (client_id, day_of_week)
);

create index if not exists idx_weekly_plan_days_client on public.weekly_plan_days (client_id, day_of_week);

create table if not exists public.weekly_plan_meals (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.weekly_plan_days (id) on delete cascade,
  meal_number integer not null default 1 check (meal_number >= 1),
  title text,
  food_description text not null,
  calories integer check (calories is null or calories >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_weekly_plan_meals_day on public.weekly_plan_meals (day_id, meal_number);

create table if not exists public.weekly_plan_trainings (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.weekly_plan_days (id) on delete cascade,
  exercise_order integer not null default 1 check (exercise_order >= 1),
  exercise_name text not null,
  sets_reps text not null default '3 × 10-12',
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_weekly_plan_trainings_day on public.weekly_plan_trainings (day_id, exercise_order);

alter table public.weekly_plan_days enable row level security;
alter table public.weekly_plan_meals enable row level security;
alter table public.weekly_plan_trainings enable row level security;

-- Clients: read-only access to their own 7-day weekly plan
drop policy if exists "weekly_plan_days_client_select" on public.weekly_plan_days;
create policy "weekly_plan_days_client_select"
  on public.weekly_plan_days for select
  to authenticated
  using (client_id = auth.uid() and public.current_user_is_active());

drop policy if exists "weekly_plan_meals_client_select" on public.weekly_plan_meals;
create policy "weekly_plan_meals_client_select"
  on public.weekly_plan_meals for select
  to authenticated
  using (
    exists (
      select 1 from public.weekly_plan_days d
      where d.id = day_id and d.client_id = auth.uid() and public.current_user_is_active()
    )
  );

drop policy if exists "weekly_plan_trainings_client_select" on public.weekly_plan_trainings;
create policy "weekly_plan_trainings_client_select"
  on public.weekly_plan_trainings for select
  to authenticated
  using (
    exists (
      select 1 from public.weekly_plan_days d
      where d.id = day_id and d.client_id = auth.uid() and public.current_user_is_active()
    )
  );

-- Coaches & Admins: full read/write access
drop policy if exists "weekly_plan_days_coach_admin_all" on public.weekly_plan_days;
create policy "weekly_plan_days_coach_admin_all"
  on public.weekly_plan_days for all
  to authenticated
  using (public.is_coach_or_admin())
  with check (public.is_coach_or_admin());

drop policy if exists "weekly_plan_meals_coach_admin_all" on public.weekly_plan_meals;
create policy "weekly_plan_meals_coach_admin_all"
  on public.weekly_plan_meals for all
  to authenticated
  using (public.is_coach_or_admin())
  with check (public.is_coach_or_admin());

drop policy if exists "weekly_plan_trainings_coach_admin_all" on public.weekly_plan_trainings;
create policy "weekly_plan_trainings_coach_admin_all"
  on public.weekly_plan_trainings for all
  to authenticated
  using (public.is_coach_or_admin())
  with check (public.is_coach_or_admin());
