import { createClient, type User } from '@supabase/supabase-js';
import type {
  AssignedWorkout,
  AuthRole,
  ClientTargets,
  CoachSubmission,
  CoachSubmissionPayload,
  DailyLog,
  FoodLogEntry,
  SubmissionStatus,
  UserProfile,
  WeeklyPlanDay,
  WeeklyPlanMeal,
  WeeklyPlanTraining,
} from '../types';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseUrl =
  rawUrl && /^https?:\/\//i.test(rawUrl) ? rawUrl : 'https://example.supabase.co';
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  'placeholder-key';

export const isSupabaseConfigured = Boolean(
  rawUrl && /^https?:\/\//i.test(rawUrl) && supabasePublishableKey !== 'placeholder-key'
);

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey,

  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

// ============================================================================
// 1. PROFILES (Auth, 3 Roles, Subscription Pause Control)
// ============================================================================

export async function fetchOrCreateOwnProfile(user: User): Promise<UserProfile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, is_active, coach_id, created_at')
    .eq('id', user.id)
    .maybeSingle();

  if (data) {
    return data as UserProfile;
  }

  const fullName =
    typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name.trim()
      : null;

  const { data: inserted, error: insertError } = await supabase
    .from('profiles')
    .insert({
      id: user.id,
      email: user.email || '',
      full_name: fullName,
      role: 'client',
      is_active: true,
    })
    .select('id, email, full_name, role, is_active, coach_id, created_at')
    .single();

  if (insertError || !inserted) {
    if (error) throw error;
    throw insertError || new Error('Could not initialize user profile');
  }

  return inserted as UserProfile;
}

export async function fetchManagedProfiles(): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, is_active, coach_id, created_at')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []) as UserProfile[];
}

export async function setClientActiveStatus(
  clientId: string,
  isActive: boolean
): Promise<UserProfile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ is_active: isActive })
    .eq('id', clientId)
    .select('id, email, full_name, role, is_active, coach_id, created_at')
    .single();

  if (error || !data) throw error || new Error('Failed to update client status');
  return data as UserProfile;
}

export async function adminUpdateProfileRole(
  userId: string,
  role: AuthRole
): Promise<UserProfile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId)
    .select('id, email, full_name, role, is_active, coach_id, created_at')
    .single();

  if (error || !data) throw error || new Error('Failed to update role');
  return data as UserProfile;
}

// ============================================================================
// 2. CLIENT TARGETS (Daily Calories & Water — Default 2000 kcal / 2000 ml)
// ============================================================================

export function defaultTargetsForClient(clientId: string): ClientTargets {
  return {
    client_id: clientId,
    coach_id: null,
    daily_calories: 2000,
    daily_water_ml: 2000,
  };
}

export async function fetchClientTargets(clientId: string): Promise<ClientTargets> {
  const { data, error } = await supabase
    .from('client_targets')
    .select('client_id, coach_id, daily_calories, daily_water_ml, updated_at')
    .eq('client_id', clientId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return defaultTargetsForClient(clientId);
  return data as ClientTargets;
}

export async function fetchAllClientTargets(): Promise<Record<string, ClientTargets>> {
  const { data, error } = await supabase
    .from('client_targets')
    .select('client_id, coach_id, daily_calories, daily_water_ml, updated_at');

  if (error) throw error;
  const map: Record<string, ClientTargets> = {};
  for (const row of (data || []) as ClientTargets[]) {
    map[row.client_id] = row;
  }
  return map;
}

export async function upsertClientTargets(params: {
  clientId: string;
  coachId: string;
  dailyCalories: number;
  dailyWaterMl: number;
}): Promise<ClientTargets> {
  const { data, error } = await supabase
    .from('client_targets')
    .upsert(
      {
        client_id: params.clientId,
        coach_id: params.coachId,
        daily_calories: Math.max(800, Math.min(8000, Math.round(params.dailyCalories))),
        daily_water_ml: Math.max(500, Math.min(10000, Math.round(params.dailyWaterMl))),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'client_id' }
    )
    .select('client_id, coach_id, daily_calories, daily_water_ml, updated_at')
    .single();

  if (error || !data) throw error || new Error('Failed to save client targets');
  return data as ClientTargets;
}

// ============================================================================
// 3. ASSIGNED WORKOUTS (Default 3 sets, no videos)
// ============================================================================

export async function fetchAssignedWorkouts(clientId: string): Promise<AssignedWorkout[]> {
  const { data, error } = await supabase
    .from('assigned_workouts')
    .select('id, client_id, coach_id, exercise_id, sets, reps, notes, sort_order, created_at')
    .eq('client_id', clientId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []) as AssignedWorkout[];
}

export async function assignWorkoutExercise(params: {
  clientId: string;
  coachId: string;
  exerciseId: string;
  sets?: number;
  reps?: string;
  notes?: string;
  sortOrder?: number;
}): Promise<AssignedWorkout> {
  const { data, error } = await supabase
    .from('assigned_workouts')
    .insert({
      client_id: params.clientId,
      coach_id: params.coachId,
      exercise_id: params.exerciseId,
      sets: params.sets ?? 3,
      reps: params.reps || '10-12',
      notes: params.notes?.trim() || null,
      sort_order: params.sortOrder ?? 0,
    })
    .select('id, client_id, coach_id, exercise_id, sets, reps, notes, sort_order, created_at')
    .single();

  if (error || !data) throw error || new Error('Failed to assign exercise');
  return data as AssignedWorkout;
}

export async function updateAssignedWorkout(
  id: string,
  patch: { sets?: number; reps?: string; notes?: string | null }
): Promise<AssignedWorkout> {
  const { data, error } = await supabase
    .from('assigned_workouts')
    .update(patch)
    .eq('id', id)
    .select('id, client_id, coach_id, exercise_id, sets, reps, notes, sort_order, created_at')
    .single();

  if (error || !data) throw error || new Error('Failed to update workout');
  return data as AssignedWorkout;
}

export async function deleteAssignedWorkout(id: string): Promise<void> {
  const { error } = await supabase.from('assigned_workouts').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================================
// 4. DAILY LOGS (Keyed by local YYYY-MM-DD for 12:00 AM reset + full history)
// ============================================================================

export function createEmptyDailyLog(clientId: string, logDate: string): DailyLog {
  return {
    client_id: clientId,
    log_date: logDate,
    calories_consumed: 0,
    food_entries: [],
    water_ml: 0,
    water_history: [],
    workout_progress: {},
  };
}

function normalizeDailyLog(row: Record<string, unknown>, clientId: string, logDate: string): DailyLog {
  return {
    id: typeof row.id === 'string' ? row.id : undefined,
    client_id: typeof row.client_id === 'string' ? row.client_id : clientId,
    log_date: typeof row.log_date === 'string' ? row.log_date : logDate,
    calories_consumed: Number(row.calories_consumed) || 0,
    food_entries: Array.isArray(row.food_entries) ? (row.food_entries as FoodLogEntry[]) : [],
    water_ml: Number(row.water_ml) || 0,
    water_history: Array.isArray(row.water_history) ? (row.water_history as number[]) : [],
    workout_progress:
      row.workout_progress && typeof row.workout_progress === 'object'
        ? (row.workout_progress as Record<string, boolean[]>)
        : {},
    updated_at: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

export async function fetchDailyLog(clientId: string, logDate: string): Promise<DailyLog> {
  const { data, error } = await supabase
    .from('daily_logs')
    .select(
      'id, client_id, log_date, calories_consumed, food_entries, water_ml, water_history, workout_progress, updated_at'
    )
    .eq('client_id', clientId)
    .eq('log_date', logDate)
    .maybeSingle();

  if (error) throw error;
  if (!data) return createEmptyDailyLog(clientId, logDate);
  return normalizeDailyLog(data as Record<string, unknown>, clientId, logDate);
}

export async function fetchClientDailyLogsHistory(
  clientId: string,
  limit = 14
): Promise<DailyLog[]> {
  const { data, error } = await supabase
    .from('daily_logs')
    .select(
      'id, client_id, log_date, calories_consumed, food_entries, water_ml, water_history, workout_progress, updated_at'
    )
    .eq('client_id', clientId)
    .order('log_date', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []).map((row) =>
    normalizeDailyLog(row as Record<string, unknown>, clientId, String((row as Record<string, unknown>).log_date || ''))
  );
}

export async function fetchTodayLogsForAllClients(logDate: string): Promise<Record<string, DailyLog>> {
  const { data, error } = await supabase
    .from('daily_logs')
    .select(
      'id, client_id, log_date, calories_consumed, food_entries, water_ml, water_history, workout_progress, updated_at'
    )
    .eq('log_date', logDate);

  if (error) throw error;
  const map: Record<string, DailyLog> = {};
  for (const row of (data || []) as Record<string, unknown>[]) {
    const cid = String(row.client_id || '');
    if (cid) {
      map[cid] = normalizeDailyLog(row, cid, logDate);
    }
  }
  return map;
}

export async function upsertDailyLog(log: DailyLog): Promise<DailyLog> {
  const { data, error } = await supabase
    .from('daily_logs')
    .upsert(
      {
        client_id: log.client_id,
        log_date: log.log_date,
        calories_consumed: Math.max(0, Math.round(log.calories_consumed)),
        food_entries: log.food_entries,
        water_ml: Math.max(0, Math.round(log.water_ml)),
        water_history: log.water_history,
        workout_progress: log.workout_progress,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'client_id,log_date' }
    )
    .select(
      'id, client_id, log_date, calories_consumed, food_entries, water_ml, water_history, workout_progress, updated_at'
    )
    .single();

  if (error || !data) throw error || new Error('Failed to save daily log');
  return normalizeDailyLog(data as Record<string, unknown>, log.client_id, log.log_date);
}

// ============================================================================
// 5. SUBMISSIONS (InBody-Style Estimates)
// ============================================================================

export async function insertSubmission(params: {
  clientId: string;
  coachId: string | null;
  payload: CoachSubmissionPayload;
}): Promise<CoachSubmission> {
  const { data, error } = await supabase
    .from('submissions')
    .insert({
      client_id: params.clientId,
      coach_id: params.coachId,
      payload: { ...params.payload, status: 'new' as SubmissionStatus },
    })
    .select('id, client_id, coach_id, payload, created_at')
    .single();

  if (error || !data) throw error || new Error('Failed to save submission');
  return data as CoachSubmission;
}

export async function fetchSubmissions(clientId?: string): Promise<CoachSubmission[]> {
  let query = supabase
    .from('submissions')
    .select('id, client_id, coach_id, payload, created_at')
    .order('created_at', { ascending: false })
    .limit(50);

  if (clientId) {
    query = query.eq('client_id', clientId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as CoachSubmission[];
}

export async function updateSubmissionStatus(
  sub: CoachSubmission,
  status: SubmissionStatus
): Promise<CoachSubmission> {
  const { data, error } = await supabase
    .from('submissions')
    .update({
      payload: {
        ...sub.payload,
        status,
      },
    })
    .eq('id', sub.id)
    .select('id, client_id, coach_id, payload, created_at')
    .single();

  if (error || !data) throw error || new Error('Failed to update submission status');
  return data as CoachSubmission;
}

// ============================================================================
// 6. 7-DAY WEEKLY PLANNER (weekly_plan_days, weekly_plan_meals, weekly_plan_trainings)
// ============================================================================

export interface WeeklyPlanData {
  days: WeeklyPlanDay[];
  meals: WeeklyPlanMeal[];
  trainings: WeeklyPlanTraining[];
}

export async function fetchWeeklyPlanForClient(clientId: string): Promise<WeeklyPlanData> {
  const { data: dayRows, error: daysError } = await supabase
    .from('weekly_plan_days')
    .select('id, client_id, day_of_week, is_rest_day, notes, updated_by, updated_at')
    .eq('client_id', clientId)
    .order('day_of_week', { ascending: true });

  if (daysError) throw daysError;
  const days = (dayRows || []) as WeeklyPlanDay[];

  if (days.length === 0) {
    return { days: [], meals: [], trainings: [] };
  }

  const dayIds = days.map((d) => d.id);

  const [mealsRes, trainingsRes] = await Promise.all([
    supabase
      .from('weekly_plan_meals')
      .select('id, day_id, meal_number, title, food_description, calories, created_at')
      .in('day_id', dayIds)
      .order('meal_number', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('weekly_plan_trainings')
      .select('id, day_id, exercise_order, exercise_name, sets_reps, notes, created_at')
      .in('day_id', dayIds)
      .order('exercise_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ]);

  if (mealsRes.error) throw mealsRes.error;
  if (trainingsRes.error) throw trainingsRes.error;

  return {
    days,
    meals: (mealsRes.data || []) as WeeklyPlanMeal[],
    trainings: (trainingsRes.data || []) as WeeklyPlanTraining[],
  };
}

export async function ensureWeeklyPlanDay(params: {
  clientId: string;
  dayOfWeek: number;
  updatedBy: string;
  isRestDay?: boolean;
  notes?: string | null;
}): Promise<WeeklyPlanDay> {
  const { data: existing, error: fetchErr } = await supabase
    .from('weekly_plan_days')
    .select('id, client_id, day_of_week, is_rest_day, notes, updated_by, updated_at')
    .eq('client_id', params.clientId)
    .eq('day_of_week', params.dayOfWeek)
    .maybeSingle();

  if (fetchErr) throw fetchErr;

  if (existing && params.isRestDay === undefined && params.notes === undefined) {
    return existing as WeeklyPlanDay;
  }

  const payload = {
    client_id: params.clientId,
    day_of_week: params.dayOfWeek,
    is_rest_day: params.isRestDay ?? (existing ? Boolean(existing.is_rest_day) : false),
    notes: params.notes !== undefined ? params.notes : existing?.notes ?? null,
    updated_by: params.updatedBy,
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    const { data, error } = await supabase
      .from('weekly_plan_days')
      .update(payload)
      .eq('id', existing.id)
      .select('id, client_id, day_of_week, is_rest_day, notes, updated_by, updated_at')
      .single();

    if (error || !data) throw error || new Error('Failed to update weekly plan day');
    return data as WeeklyPlanDay;
  }

  const { data, error } = await supabase
    .from('weekly_plan_days')
    .insert(payload)
    .select('id, client_id, day_of_week, is_rest_day, notes, updated_by, updated_at')
    .single();

  if (error || !data) throw error || new Error('Failed to create weekly plan day');
  return data as WeeklyPlanDay;
}

export async function addWeeklyPlanMeal(params: {
  dayId: string;
  mealNumber: number;
  title?: string;
  foodDescription: string;
  calories?: number | null;
}): Promise<WeeklyPlanMeal> {
  const { data, error } = await supabase
    .from('weekly_plan_meals')
    .insert({
      day_id: params.dayId,
      meal_number: params.mealNumber,
      title: params.title?.trim() || null,
      food_description: params.foodDescription.trim(),
      calories:
        typeof params.calories === 'number' && !Number.isNaN(params.calories) && params.calories >= 0
          ? Math.round(params.calories)
          : null,
    })
    .select('id, day_id, meal_number, title, food_description, calories, created_at')
    .single();

  if (error || !data) throw error || new Error('Failed to add weekly plan meal');
  return data as WeeklyPlanMeal;
}

export async function deleteWeeklyPlanMeal(mealId: string): Promise<void> {
  const { error } = await supabase.from('weekly_plan_meals').delete().eq('id', mealId);
  if (error) throw error;
}

export async function addWeeklyPlanTraining(params: {
  dayId: string;
  exerciseOrder: number;
  exerciseName: string;
  setsReps: string;
  notes?: string;
}): Promise<WeeklyPlanTraining> {
  const { data, error } = await supabase
    .from('weekly_plan_trainings')
    .insert({
      day_id: params.dayId,
      exercise_order: params.exerciseOrder,
      exercise_name: params.exerciseName.trim(),
      sets_reps: params.setsReps.trim() || '3 × 10-12',
      notes: params.notes?.trim() || null,
    })
    .select('id, day_id, exercise_order, exercise_name, sets_reps, notes, created_at')
    .single();

  if (error || !data) throw error || new Error('Failed to add weekly plan exercise');
  return data as WeeklyPlanTraining;
}

export async function deleteWeeklyPlanTraining(trainingId: string): Promise<void> {
  const { error } = await supabase.from('weekly_plan_trainings').delete().eq('id', trainingId);
  if (error) throw error;
}

