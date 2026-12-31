export type Language = 'ar' | 'en';
export type AuthRole = 'admin' | 'coach' | 'client';

export type Gender = 'male' | 'female';
export type FitnessGoal = 'cut' | 'maintain' | 'bulk';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: AuthRole;
  is_active: boolean;
  coach_id: string | null;
  created_at: string;
}

export type ExerciseCategory =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs';

export type MuscleGroup =
  | 'chest'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'traps'
  | 'lats'
  | 'upper_back'
  | 'lower_back'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves';

export type EquipmentType = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'bodyweight';

export type MachineVisualSubtype =
  | 'barbell_bench'
  | 'squat_rack'
  | 'barbell_free'
  | 'dumbbell'
  | 'cable_tower'
  | 'lat_pulldown'
  | 'leg_press'
  | 'hack_pendulum'
  | 'leg_ext_curl'
  | 'pec_deck'
  | 'chest_press_machine'
  | 'row_machine'
  | 'calf_machine'
  | 'ab_machine'
  | 'bodyweight_rig';

export type AtlasRegion =
  | 'quads'
  | 'deltoids'
  | 'chest'
  | 'back'
  | 'hamstrings_glutes'
  | 'arms'
  | 'core'
  | 'calves';

export interface AnatomicalSegmentFocus {
  region: AtlasRegion;
  activeHeads: LocalizedText[];
  assistingHeads?: LocalizedText[];
}

export interface ExerciseItem {
  id: string;
  name: LocalizedText;
  category: ExerciseCategory;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  equipment: LocalizedText;
  equipmentType: EquipmentType;
  visualSubtype?: MachineVisualSubtype;
  anatomicalFocus?: AnatomicalSegmentFocus;
  isCompound?: boolean;
  defaultSets: number;
  defaultReps: string;
}

export interface AssignedWorkout {
  id: string;
  client_id: string;
  coach_id: string | null;
  exercise_id: string;
  sets: number;
  reps: string;
  notes: string | null;
  sort_order: number;
  created_at: string;
}

export interface ClientTargets {
  client_id: string;
  coach_id: string | null;
  daily_calories: number;
  daily_water_ml: number;
  updated_at?: string;
}

export interface FoodLogEntry {
  id: string;
  name: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  grams?: number;
  loggedAt: string;
}

export interface DailyLog {
  id?: string;
  client_id: string;
  log_date: string; // Local YYYY-MM-DD
  calories_consumed: number;
  food_entries: FoodLogEntry[];
  water_ml: number;
  water_history: number[]; // e.g. [250, 500, 1000] for step-by-step undo
  /** Maps assigned_workout.id -> boolean[] per set (e.g. [true, true, false]) */
  workout_progress: Record<string, boolean[]>;
  updated_at?: string;
}

export interface EgyptianFoodItem {
  id: string;
  name: LocalizedText;
  category: 'protein' | 'carbs' | 'fats' | 'dairy' | 'veggies';
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  unitHint?: LocalizedText;
  unitGrams?: number;
  unitLabel?: LocalizedText;
  mealSlots: ('breakfast' | 'lunch' | 'dinner' | 'snack')[];
}

export interface MacroBreakdown {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface InBodyInput {
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: FitnessGoal;
  neckCm?: number;
  waistCm?: number;
  hipCm?: number;
}

export type BodyFatMethod = 'us_navy' | 'bmi_estimate';

export interface InBodyEstimate extends MacroBreakdown {
  bmr: number;
  tdee: number;
  bmi: number;
  bodyFatPct: number;
  bodyFatMethod: BodyFatMethod;
  fatMassKg: number;
  leanBodyMassKg: number;
  skeletalMuscleMassKg: number;
  visceralFatLevel: number;
}

export type SubmissionStatus = 'new' | 'reviewed' | 'replied';

export interface CoachSubmissionPayload {
  clientId: string;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  source: 'inbody';
  input: InBodyInput;
  estimate: InBodyEstimate;
  notes?: string;
  status?: SubmissionStatus;
}

export interface CoachSubmission {
  id: string;
  client_id: string;
  coach_id: string | null;
  created_at: string;
  payload: CoachSubmissionPayload;
}

// 7-Day Weekly Planner (Supabase tables: weekly_plan_days, weekly_plan_meals, weekly_plan_trainings)
export interface WeeklyPlanDay {
  id: string;
  client_id: string;
  day_of_week: number; // 1..7
  is_rest_day: boolean;
  notes: string | null;
  updated_by: string | null;
  updated_at: string;
}

export interface WeeklyPlanMeal {
  id: string;
  day_id: string;
  meal_number: number;
  title: string | null;
  food_description: string;
  calories: number | null;
  created_at: string;
}

export interface WeeklyPlanTraining {
  id: string;
  day_id: string;
  exercise_order: number;
  exercise_name: string;
  sets_reps: string;
  notes: string | null;
  created_at: string;
}

