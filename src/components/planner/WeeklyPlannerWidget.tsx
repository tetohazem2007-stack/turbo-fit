import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock,
  Dumbbell,
  Flame,
  Info,
  Loader2,
  Moon,
  Pill,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  EQUIPMENT_TYPE_LABELS,
  EXERCISE_CATEGORIES,
  EXERCISE_LIBRARY,
  findExerciseByName,
  resolveAnatomicalFocus,
} from '../../data/exercises';
import {
  getSupplementName,
  getSupplementReference,
  getSupplementTiming,
  matchesSupplementSearch,
  SUPPLEMENT_BRANDS,
  SUPPLEMENT_CATALOG,
  SUPPLEMENT_CATEGORY_TABS,
  SUPPLEMENT_TIMING_PRESETS,
  SUPPLEMENT_UNITS,
  type SupplementCatalogItem,
  type SupplementCategoryTab,
  type SupplementUnit,
  type WeeklyPlanSupplement,
} from '../../data/supplements';
import {
  FOOD_PRESET_TABS,
  getPresetName,
  getPresetServing,
  matchesFoodPresetSearch,
  WEEKLY_FOOD_PRESETS,
  type FoodPresetTab,
  type WeeklyFoodPreset,
} from '../../data/weeklyFoodPresets';
import { MUSCLE_LABELS } from '../../i18n/translations';
import {
  addWeeklyPlanMeal,
  addWeeklyPlanTraining,
  deleteWeeklyPlanMeal,
  deleteWeeklyPlanTraining,
  ensureWeeklyPlanDay,
  fetchWeeklyPlanForClient,
} from '../../services/supabase';
import type {
  EquipmentType,
  ExerciseCategory,
  ExerciseItem,
  WeeklyPlanDay,
  WeeklyPlanMeal,
  WeeklyPlanTraining,
} from '../../types';
import { clampOnCommit, parseOptionalNumeric, sanitizeNumericDraft } from '../../utils/numericInput';
import { parseDayNotesMeta, serializeDayNotesMeta } from '../../utils/weeklySupplements';
import { EquipmentVisualCard } from '../workout/EquipmentVisualCard';
import { MuscleAnatomySVG } from '../workout/MuscleAnatomySVG';

interface WeeklyPlannerWidgetProps {
  clientId: string;
  /** True only when viewed by Coach/Admin inside the Coach Dashboard */
  canEdit?: boolean;
}

type EquipmentFilterTab = 'all' | 'compound' | EquipmentType;
type PlannerInnerTab = 'meals' | 'training' | 'supplements';

const DAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const QUANTITY_OPTIONS = [0.5, 1, 1.5, 2, 3] as const;

export const WeeklyPlannerWidget: React.FC<WeeklyPlannerWidgetProps> = ({
  clientId,
  canEdit = false,
}) => {
  const { language, t, showToast } = useApp();
  const { user, profile } = useAuth();

  // Strictly enforce Coach/Admin role for any write controls
  const isEditable = Boolean(
    canEdit && profile && (profile.role === 'coach' || profile.role === 'admin')
  );

  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [innerTab, setInnerTab] = useState<PlannerInnerTab>('meals');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [days, setDays] = useState<WeeklyPlanDay[]>([]);
  const [meals, setMeals] = useState<WeeklyPlanMeal[]>([]);
  const [trainings, setTrainings] = useState<WeeklyPlanTraining[]>([]);

  // Coach action loading states
  const [togglingRest, setTogglingRest] = useState(false);
  const [savingMeal, setSavingMeal] = useState(false);
  const [savingTraining, setSavingTraining] = useState(false);
  const [savingSupplement, setSavingSupplement] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Add Meal form (blank-first calories input)
  const [showMealForm, setShowMealForm] = useState(false);
  const [mealTitle, setMealTitle] = useState('');
  const [mealDesc, setMealDesc] = useState('');
  const [mealCalories, setMealCalories] = useState('');

  // Meals Food Preset Picker (Search + Category Tabs + Quantity Multiplier)
  const [foodSearch, setFoodSearch] = useState('');
  const [foodCategory, setFoodCategory] = useState<FoodPresetTab>('all');
  const [foodQty, setFoodQty] = useState<number>(1);
  const [justAddedPresetId, setJustAddedPresetId] = useState<string | null>(null);

  const filteredFoodPresets = useMemo(() => {
    return WEEKLY_FOOD_PRESETS.filter((item) => {
      if (foodCategory !== 'all' && item.category !== foodCategory) return false;
      return matchesFoodPresetSearch(item, foodSearch);
    });
  }, [foodCategory, foodSearch]);

  const handleSelectFoodPreset = (item: WeeklyFoodPreset) => {
    const displayName = getPresetName(item, language);
    const displayServing = getPresetServing(item, language);
    const scaledCalories = Math.round(item.calories * foodQty);
    const qtyPrefix = foodQty !== 1 ? `${foodQty}× ` : '';
    const entryLine = `${qtyPrefix}${displayName} — ${displayServing} (${scaledCalories} ${t('kcal')})`;
    setMealDesc((prev) => (prev.trim() ? `${prev.trim()}\n${entryLine}` : entryLine));
    setMealCalories((prev) => {
      const parsed = parseOptionalNumeric(prev);
      const base = parsed !== undefined && parsed > 0 ? Math.round(parsed) : 0;
      return String(base + scaledCalories);
    });
    setJustAddedPresetId(item.id);
    window.setTimeout(() => {
      setJustAddedPresetId((curr) => (curr === item.id ? null : curr));
    }, 900);
  };

  // Add Training form + Expanded Exercise Picker (blank-first sets & reps drafts)
  const [showTrainingForm, setShowTrainingForm] = useState(false);
  const [exerciseName, setExerciseName] = useState('');
  const [setsDraft, setSetsDraft] = useState('');
  const [repsDraft, setRepsDraft] = useState('');
  const [exerciseNotes, setExerciseNotes] = useState('');
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [exerciseEquipFilter, setExerciseEquipFilter] = useState<EquipmentFilterTab>('all');
  const [exerciseCatFilter, setExerciseCatFilter] = useState<'all' | ExerciseCategory>('all');
  const [selectedLibraryEx, setSelectedLibraryEx] = useState<ExerciseItem | null>(
    EXERCISE_LIBRARY.find((e) => e.id === 'barbell_squat') || EXERCISE_LIBRARY[0]
  );

  const filteredExercises = useMemo(() => {
    const q = exerciseSearch.trim().toLowerCase();
    return EXERCISE_LIBRARY.filter((ex) => {
      if (exerciseCatFilter !== 'all' && ex.category !== exerciseCatFilter) return false;
      if (exerciseEquipFilter === 'compound' && !ex.isCompound) return false;
      if (
        exerciseEquipFilter !== 'all' &&
        exerciseEquipFilter !== 'compound' &&
        ex.equipmentType !== exerciseEquipFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        ex.name.en.toLowerCase().includes(q) ||
        ex.name.ar.toLowerCase().includes(q) ||
        ex.equipment.en.toLowerCase().includes(q) ||
        ex.equipment.ar.toLowerCase().includes(q) ||
        EQUIPMENT_TYPE_LABELS[ex.equipmentType].en.toLowerCase().includes(q) ||
        EQUIPMENT_TYPE_LABELS[ex.equipmentType].ar.toLowerCase().includes(q) ||
        ex.primaryMuscles.some(
          (m) =>
            MUSCLE_LABELS[m].en.toLowerCase().includes(q) ||
            MUSCLE_LABELS[m].ar.toLowerCase().includes(q)
        ) ||
        ex.secondaryMuscles.some(
          (m) =>
            MUSCLE_LABELS[m].en.toLowerCase().includes(q) ||
            MUSCLE_LABELS[m].ar.toLowerCase().includes(q)
        )
      );
    });
  }, [exerciseSearch, exerciseEquipFilter, exerciseCatFilter]);

  const activePreviewExercise = useMemo(() => {
    if (exerciseName.trim()) {
      return findExerciseByName(exerciseName) ?? null;
    }
    return selectedLibraryEx;
  }, [exerciseName, selectedLibraryEx]);

  const handlePickLibraryExercise = (ex: ExerciseItem) => {
    setSelectedLibraryEx(ex);
    setExerciseName(ex.name[language]);
    setSetsDraft(String(ex.defaultSets));
    setRepsDraft(ex.defaultReps);
  };

  // Add Supplement form + Egypt-market searchable/brand/category catalog (blank-first dose input)
  const [showSupplementForm, setShowSupplementForm] = useState(false);
  const [suppSearch, setSuppSearch] = useState('');
  const [suppCategory, setSuppCategory] = useState<SupplementCategoryTab>('all');
  const [suppBrandFilter, setSuppBrandFilter] = useState<string>('all');
  const [selectedCatalogSupp, setSelectedCatalogSupp] = useState<SupplementCatalogItem | null>(null);
  const [suppName, setSuppName] = useState('');
  const [suppBrand, setSuppBrand] = useState('');
  const [suppDoseDraft, setSuppDoseDraft] = useState('');
  const [suppUnit, setSuppUnit] = useState<SupplementUnit>('g');
  const [suppTiming, setSuppTiming] = useState('');
  const [suppNotes, setSuppNotes] = useState('');

  const filteredSupplements = useMemo(() => {
    return SUPPLEMENT_CATALOG.filter((item) => {
      if (suppCategory !== 'all' && item.category !== suppCategory) return false;
      if (suppBrandFilter !== 'all' && item.brand !== suppBrandFilter) return false;
      return matchesSupplementSearch(item, suppSearch);
    });
  }, [suppCategory, suppBrandFilter, suppSearch]);

  const handlePickCatalogSupplement = (item: SupplementCatalogItem) => {
    setSelectedCatalogSupp(item);
    setSuppName(getSupplementName(item, language));
    setSuppBrand(item.brand);
    setSuppUnit(item.defaultUnit);
    setSuppTiming(getSupplementTiming(item, language));
    // Pre-populate reference serving as editable preset; coach can clear to "" anytime without 0-locking
    setSuppDoseDraft(item.defaultDose);
  };

  const loadPlan = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchWeeklyPlanForClient(clientId);
      setDays(data.days);
      setMeals(data.meals);
      setTrainings(data.trainings);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not load 7-day weekly plan';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    void loadPlan();
  }, [loadPlan]);

  const dayByNumber = useMemo(() => {
    const map: Record<number, WeeklyPlanDay> = {};
    for (const d of days) {
      map[d.day_of_week] = d;
    }
    return map;
  }, [days]);

  const currentDayRow = dayByNumber[selectedDay] || null;
  const isCurrentRestDay = Boolean(currentDayRow?.is_rest_day);

  const currentDayMeals = useMemo(() => {
    if (!currentDayRow) return [];
    return meals
      .filter((m) => m.day_id === currentDayRow.id)
      .sort((a, b) => a.meal_number - b.meal_number || a.created_at.localeCompare(b.created_at));
  }, [currentDayRow, meals]);

  const currentDayTrainings = useMemo(() => {
    if (!currentDayRow) return [];
    return trainings
      .filter((tr) => tr.day_id === currentDayRow.id)
      .sort(
        (a, b) => a.exercise_order - b.exercise_order || a.created_at.localeCompare(b.created_at)
      );
  }, [currentDayRow, trainings]);

  const currentDayMeta = useMemo(
    () => parseDayNotesMeta(currentDayRow?.notes),
    [currentDayRow?.notes]
  );
  const currentDaySupplements = currentDayMeta.supplements;

  const upsertDayInState = (updated: WeeklyPlanDay) => {
    setDays((prev) => {
      const exists = prev.some((d) => d.id === updated.id || d.day_of_week === updated.day_of_week);
      if (exists) {
        return prev.map((d) =>
          d.id === updated.id || d.day_of_week === updated.day_of_week ? updated : d
        );
      }
      return [...prev, updated].sort((a, b) => a.day_of_week - b.day_of_week);
    });
  };

  const handleToggleRestDay = async () => {
    if (!isEditable || !user || togglingRest) return;
    setTogglingRest(true);
    try {
      const updated = await ensureWeeklyPlanDay({
        clientId,
        dayOfWeek: selectedDay,
        updatedBy: user.id,
        isRestDay: !isCurrentRestDay,
      });
      upsertDayInState(updated);
      showToast(t('restDayUpdatedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update rest day');
    } finally {
      setTogglingRest(false);
    }
  };

  const handleAddMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditable || !user || !mealDesc.trim() || savingMeal) return;
    setSavingMeal(true);
    try {
      const dayRow =
        currentDayRow ||
        (await ensureWeeklyPlanDay({
          clientId,
          dayOfWeek: selectedDay,
          updatedBy: user.id,
        }));
      upsertDayInState(dayRow);

      const nextMealNumber =
        currentDayMeals.length > 0
          ? Math.max(...currentDayMeals.map((m) => m.meal_number)) + 1
          : 1;

      const parsedCals = clampOnCommit(mealCalories, { min: 0, max: 6000, integer: true });
      const created = await addWeeklyPlanMeal({
        dayId: dayRow.id,
        mealNumber: nextMealNumber,
        title: mealTitle.trim() || undefined,
        foodDescription: mealDesc.trim(),
        calories: parsedCals !== undefined ? parsedCals : null,
      });

      setMeals((prev) => [...prev, created]);
      setMealTitle('');
      setMealDesc('');
      setMealCalories('');
      setFoodSearch('');
      setFoodCategory('all');
      setFoodQty(1);
      setShowMealForm(false);
      showToast(t('mealAddedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add meal');
    } finally {
      setSavingMeal(false);
    }
  };

  const handleDeleteMeal = async (mealId: string) => {
    if (!isEditable || deletingId) return;
    setDeletingId(mealId);
    try {
      await deleteWeeklyPlanMeal(mealId);
      setMeals((prev) => prev.filter((m) => m.id !== mealId));
      showToast(t('mealDeletedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete meal');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditable || !user || !exerciseName.trim() || savingTraining) return;
    setSavingTraining(true);
    try {
      const dayRow =
        currentDayRow ||
        (await ensureWeeklyPlanDay({
          clientId,
          dayOfWeek: selectedDay,
          updatedBy: user.id,
        }));
      upsertDayInState(dayRow);

      const nextOrder =
        currentDayTrainings.length > 0
          ? Math.max(...currentDayTrainings.map((tr) => tr.exercise_order)) + 1
          : 1;

      const finalSets = clampOnCommit(setsDraft, { min: 1, max: 20, fallback: 3, integer: true }) ?? 3;
      const finalReps = repsDraft.trim() || '10-12';
      const combinedSetsReps = `${finalSets} × ${finalReps}`;

      const created = await addWeeklyPlanTraining({
        dayId: dayRow.id,
        exerciseOrder: nextOrder,
        exerciseName: exerciseName.trim(),
        setsReps: combinedSetsReps,
        notes: exerciseNotes.trim() || undefined,
      });

      setTrainings((prev) => [...prev, created]);
      setExerciseName('');
      setSetsDraft('');
      setRepsDraft('');
      setExerciseNotes('');
      setExerciseSearch('');
      setExerciseEquipFilter('all');
      setExerciseCatFilter('all');
      setShowTrainingForm(false);
      showToast(t('trainingAddedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add exercise');
    } finally {
      setSavingTraining(false);
    }
  };

  const handleDeleteTraining = async (trainingId: string) => {
    if (!isEditable || deletingId) return;
    setDeletingId(trainingId);
    try {
      await deleteWeeklyPlanTraining(trainingId);
      setTrainings((prev) => prev.filter((tr) => tr.id !== trainingId));
      showToast(t('trainingDeletedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete exercise');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddSupplement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditable || !user || !suppName.trim() || savingSupplement) return;

    const finalDoseNum = clampOnCommit(suppDoseDraft, {
      min: 0.1,
      max: 100000,
      fallback: selectedCatalogSupp ? Number(selectedCatalogSupp.defaultDose) || 1 : 1,
    });
    const finalDoseStr =
      finalDoseNum !== undefined
        ? String(finalDoseNum)
        : selectedCatalogSupp?.defaultDose || '1';

    setSavingSupplement(true);
    try {
      const nextItem: WeeklyPlanSupplement = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `supp-${Date.now()}`,
        catalog_id: selectedCatalogSupp?.id ?? null,
        brand: suppBrand.trim() || t('customBrandFallback'),
        name: suppName.trim(),
        dose: finalDoseStr,
        unit: suppUnit,
        timing: suppTiming.trim() || null,
        notes: suppNotes.trim() || null,
        reference_serving: selectedCatalogSupp
          ? getSupplementReference(selectedCatalogSupp, language)
          : null,
        created_at: new Date().toISOString(),
      };

      const nextNotes = serializeDayNotesMeta({
        v: 1,
        note: currentDayMeta.note,
        supplements: [...currentDaySupplements, nextItem],
      });

      const updatedDay = await ensureWeeklyPlanDay({
        clientId,
        dayOfWeek: selectedDay,
        updatedBy: user.id,
        notes: nextNotes,
      });

      upsertDayInState(updatedDay);
      setSelectedCatalogSupp(null);
      setSuppName('');
      setSuppBrand('');
      setSuppDoseDraft('');
      setSuppUnit('g');
      setSuppTiming('');
      setSuppNotes('');
      setSuppSearch('');
      setSuppCategory('all');
      setSuppBrandFilter('all');
      setShowSupplementForm(false);
      showToast(t('supplementAddedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add supplement');
    } finally {
      setSavingSupplement(false);
    }
  };

  const handleDeleteSupplement = async (suppId: string) => {
    if (!isEditable || !user || deletingId) return;
    setDeletingId(suppId);
    try {
      const nextNotes = serializeDayNotesMeta({
        v: 1,
        note: currentDayMeta.note,
        supplements: currentDaySupplements.filter((s) => s.id !== suppId),
      });
      const updatedDay = await ensureWeeklyPlanDay({
        clientId,
        dayOfWeek: selectedDay,
        updatedBy: user.id,
        notes: nextNotes,
      });
      upsertDayInState(updatedDay);
      showToast(t('supplementDeletedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove supplement');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="card-surface rounded-2xl p-4 space-y-4">
      {/* Widget Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#DC2626]" />
            {t('weeklyPlanTitle')}
          </h2>
          <p className="text-[11px] text-[#D4D4D8] mt-0.5">{t('weeklyPlanSubtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => void loadPlan()}
          disabled={loading}
          className="p-2 rounded-xl bg-[#09090B] border border-[#26262C] hover:border-[#991B1B] text-[#D4D4D8] hover:text-white shrink-0 transition-colors"
          title={t('refreshData')}
          aria-label={t('refreshData')}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#DC2626]' : ''}`} />
        </button>
      </div>

      {/* 7-Day Selector (Day 1 to Day 7) */}
      <div className="grid grid-cols-7 gap-1.5">
        {DAYS.map((dayNum) => {
          const dayInfo = dayByNumber[dayNum];
          const isRest = Boolean(dayInfo?.is_rest_day);
          const isSelected = selectedDay === dayNum;
          return (
            <button
              key={dayNum}
              type="button"
              onClick={() => {
                setSelectedDay(dayNum);
                setShowMealForm(false);
                setShowTrainingForm(false);
                setShowSupplementForm(false);
              }}
              className={`relative py-2 px-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all ${
                isSelected
                  ? 'bg-[#991B1B] text-white border-[#991B1B] shadow-md'
                  : isRest
                  ? 'bg-[#1C1214] text-[#FCA5A5] border-[#991B1B]/45 hover:border-[#991B1B]'
                  : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C] hover:border-zinc-500'
              }`}
            >
              <span className="text-[9px] font-semibold opacity-85 leading-none">
                {t('dayLabel')}
              </span>
              <span className="text-xs font-extrabold tabular-nums leading-tight">{dayNum}</span>
              {isRest && (
                <span
                  className={`mt-0.5 px-1 py-0.5 rounded text-[8px] font-extrabold leading-none truncate max-w-full ${
                    isSelected ? 'bg-black/30 text-white' : 'bg-[#991B1B]/30 text-[#FCA5A5]'
                  }`}
                >
                  {t('restDayShort')}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#1C1214] border border-[#991B1B] p-3 flex items-start gap-2 text-xs text-[#FCA5A5]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Selected Day Header + Rest Day Badge & Coach Toggle */}
      <div className="rounded-xl bg-[#09090B] border border-[#26262C] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold text-white">
            {t('dayLabel')} {selectedDay}
          </span>
          {isCurrentRestDay && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#991B1B]/30 border border-[#991B1B]/70 text-[10px] font-extrabold text-[#FCA5A5]">
              <Moon className="w-3 h-3" />
              {t('restDayBadge')}
            </span>
          )}
        </div>

        {isEditable && (
          <button
            type="button"
            disabled={togglingRest}
            onClick={() => void handleToggleRestDay()}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 transition-colors disabled:opacity-60 ${
              isCurrentRestDay
                ? 'bg-[#991B1B] text-white border-[#991B1B] hover:bg-[#7F1D1D]'
                : 'bg-[#141417] text-[#D4D4D8] border-[#26262C] hover:border-[#991B1B] hover:text-white'
            }`}
          >
            {togglingRest ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Moon className="w-3.5 h-3.5" />
            )}
            <span>{t('restDayToggleLabel')}</span>
          </button>
        )}
      </div>

      {/* Inner Day Tabs: Meals, Training & Supplements */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#09090B] border border-[#26262C]">
        <button
          type="button"
          onClick={() => setInnerTab('meals')}
          className={`py-2 px-1.5 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all ${
            innerTab === 'meals'
              ? 'bg-[#991B1B] text-white'
              : 'text-[#D4D4D8] hover:text-white'
          }`}
        >
          <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {t('mealsTab')} ({currentDayMeals.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setInnerTab('training')}
          className={`py-2 px-1.5 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all ${
            innerTab === 'training'
              ? 'bg-[#991B1B] text-white'
              : 'text-[#D4D4D8] hover:text-white'
          }`}
        >
          <Dumbbell className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {t('trainingTab')} ({isCurrentRestDay ? t('restDayShort') : currentDayTrainings.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setInnerTab('supplements')}
          className={`py-2 px-1.5 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all ${
            innerTab === 'supplements'
              ? 'bg-[#991B1B] text-white'
              : 'text-[#D4D4D8] hover:text-white'
          }`}
        >
          <Pill className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {t('supplementsTab')} ({currentDaySupplements.length})
          </span>
        </button>
      </div>

      {/* Tab Body */}
      {loading ? (
        <div className="py-8 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-[#DC2626]" />
        </div>
      ) : innerTab === 'meals' ? (
        /* ==================== MEALS TAB ==================== */
        <div className="space-y-2.5">
          {currentDayMeals.length === 0 ? (
            <p className="text-xs text-zinc-400 bg-[#09090B] border border-[#26262C] rounded-xl p-4 text-center">
              {t('noMealsForDay')}
            </p>
          ) : (
            currentDayMeals.map((meal, idx) => (
              <div
                key={meal.id}
                className="rounded-xl bg-[#09090B] border border-[#26262C] p-3.5 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="px-2 py-0.5 rounded-lg bg-[#991B1B] text-white text-[10px] font-extrabold shrink-0">
                      {t('mealLabel')} {idx + 1}
                    </span>
                    {meal.title && (
                      <span className="text-xs font-extrabold text-white truncate">
                        {meal.title}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {meal.calories !== null && meal.calories !== undefined && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#141417] border border-[#26262C] text-[11px] font-extrabold text-white tabular-nums">
                        <Flame className="w-3 h-3 text-[#DC2626]" />
                        {meal.calories} {t('kcal')}
                      </span>
                    )}
                    {isEditable && (
                      <button
                        type="button"
                        disabled={deletingId === meal.id}
                        onClick={() => void handleDeleteMeal(meal.id)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 disabled:opacity-40"
                        aria-label={t('delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-[#D4D4D8] leading-relaxed whitespace-pre-line">
                  {meal.food_description}
                </p>
              </div>
            ))
          )}

          {/* Coach/Admin Add Meal Controls */}
          {isEditable &&
            (showMealForm ? (
              <form
                onSubmit={(e) => void handleAddMeal(e)}
                dir={language === 'ar' ? 'rtl' : 'ltr'}
                className="rounded-xl bg-[#09090B] border border-[#991B1B]/60 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-white">
                    {t('addMealBtn')} ({t('mealLabel')} {currentDayMeals.length + 1})
                  </p>
                  <span className="text-[10px] font-bold text-[#D4D4D8] tabular-nums">
                    {filteredFoodPresets.length} {t('foodPresetItemsCount')}
                  </span>
                </div>

                {/* Bilingual Food Preset Picker: Search Bar + Category Tabs + Quantity Pills */}
                <div className="rounded-xl bg-[#141417] border border-[#26262C] p-2.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold text-white">
                        {t('foodPresetPickerTitle')}
                      </p>
                      <p className="text-[10px] text-[#D4D4D8] mt-0.5">
                        {t('foodPresetPickerHint')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[10px] font-bold text-zinc-400">
                        {t('quantityLabel')}:
                      </span>
                      {QUANTITY_OPTIONS.map((qVal) => (
                        <button
                          key={qVal}
                          type="button"
                          onClick={() => setFoodQty(qVal)}
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums border transition-colors ${
                            foodQty === qVal
                              ? 'bg-[#991B1B] text-white border-[#991B1B]'
                              : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C] hover:text-white'
                          }`}
                        >
                          ×{qVal}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Search Bar */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                    <input
                      type="text"
                      value={foodSearch}
                      onChange={(e) => setFoodSearch(e.target.value)}
                      placeholder={t('foodPresetSearchPlaceholder')}
                      className="w-full rounded-xl bg-[#09090B] border border-[#26262C] ps-9 pe-8 py-2 text-xs text-white placeholder:text-zinc-500 text-start focus:border-[#991B1B] focus:outline-none"
                    />
                    {foodSearch && (
                      <button
                        type="button"
                        onClick={() => setFoodSearch('')}
                        aria-label={t('clearFilters')}
                        className="absolute top-1/2 -translate-y-1/2 end-2.5 p-0.5 rounded text-zinc-400 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Horizontal Category Tabs */}
                  <div
                    role="tablist"
                    aria-label={t('foodPresetPickerTitle')}
                    className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                  >
                    {FOOD_PRESET_TABS.map((tab) => {
                      const isActive = foodCategory === tab.id;
                      const tabLabel = language === 'ar' ? tab.labelAr : tab.labelEn;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setFoodCategory(tab.id)}
                          className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-[#991B1B] text-white border-[#991B1B]'
                              : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C] hover:border-[#991B1B]/60 hover:text-white'
                          }`}
                        >
                          {tabLabel}
                        </button>
                      );
                    })}
                  </div>

                  {/* Filtered Food Presets List */}
                  <div className="max-h-52 overflow-y-auto space-y-1.5 pe-0.5">
                    {filteredFoodPresets.length === 0 ? (
                      <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-3 text-center space-y-1.5">
                        <p className="text-[11px] text-zinc-400">{t('noMatchingFoods')}</p>
                        {(foodSearch || foodCategory !== 'all') && (
                          <button
                            type="button"
                            onClick={() => {
                              setFoodSearch('');
                              setFoodCategory('all');
                            }}
                            className="text-[11px] font-bold text-[#FCA5A5] hover:text-white underline"
                          >
                            {t('clearFilters')}
                          </button>
                        )}
                      </div>
                    ) : (
                      filteredFoodPresets.map((item) => {
                        const isJustAdded = justAddedPresetId === item.id;
                        const displayName = getPresetName(item, language);
                        const displayServing = getPresetServing(item, language);
                        const scaledCalories = Math.round(item.calories * foodQty);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectFoodPreset(item)}
                            className={`w-full rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 text-start transition-colors ${
                              isJustAdded
                                ? 'bg-[#1C1214] border-[#991B1B] text-white'
                                : 'bg-[#09090B] border-[#26262C] hover:border-[#991B1B]/70 text-white'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-bold text-white leading-snug truncate">
                                {foodQty !== 1 ? `${foodQty}× ` : ''}
                                {displayName}
                              </p>
                              <p className="text-[10px] text-[#D4D4D8] mt-0.5 truncate">
                                {displayServing}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#141417] border border-[#26262C] text-[10px] font-extrabold text-white tabular-nums">
                                <Flame className="w-2.5 h-2.5 text-[#DC2626]" />
                                {scaledCalories} {t('kcal')}
                              </span>
                              <span
                                className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-colors ${
                                  isJustAdded
                                    ? 'bg-[#991B1B] border-[#991B1B] text-white'
                                    : 'bg-[#141417] border-[#26262C] text-[#FCA5A5]'
                                }`}
                              >
                                {isJustAdded ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Plus className="w-3.5 h-3.5" />
                                )}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  value={mealTitle}
                  onChange={(e) => setMealTitle(e.target.value)}
                  placeholder={t('mealTitlePlaceholder')}
                  className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white placeholder:text-zinc-600 text-start focus:border-[#991B1B] focus:outline-none"
                />
                <textarea
                  rows={3}
                  required
                  value={mealDesc}
                  onChange={(e) => setMealDesc(e.target.value)}
                  placeholder={t('mealDescPlaceholder')}
                  className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white placeholder:text-zinc-600 text-start focus:border-[#991B1B] focus:outline-none"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={mealCalories}
                  onChange={(e) => setMealCalories(sanitizeNumericDraft(e.target.value, false))}
                  onBlur={() => {
                    if (!mealCalories.trim()) return;
                    const clamped = clampOnCommit(mealCalories, { min: 0, max: 6000, integer: true });
                    if (clamped !== undefined) setMealCalories(String(clamped));
                  }}
                  placeholder={t('mealCaloriesPlaceholder')}
                  className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white placeholder:text-zinc-600 text-start tabular-nums focus:border-[#991B1B] focus:outline-none"
                />
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="submit"
                    disabled={savingMeal || !mealDesc.trim()}
                    className="flex-1 btn-primary py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {savingMeal ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    {t('save')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMealForm(false);
                      setFoodSearch('');
                      setFoodCategory('all');
                      setFoodQty(1);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#141417] border border-[#26262C] text-xs font-bold text-[#D4D4D8] hover:text-white"
                  >
                    {t('cancel')}
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowMealForm(true)}
                className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#991B1B]/70 hover:bg-[#991B1B]/15 text-xs font-extrabold text-[#FCA5A5] hover:text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                {t('addMealBtn')}
              </button>
            ))}
        </div>
      ) : innerTab === 'training' ? (
        /* ==================== TRAINING TAB ==================== */
        <div className="space-y-3" dir={language === 'ar' ? 'rtl' : 'ltr'}>
          {isCurrentRestDay ? (
            <div className="rounded-xl bg-[#1C1214] border border-[#991B1B]/60 p-5 text-center space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-[#991B1B]/30 border border-[#991B1B]/60 text-[#FCA5A5] flex items-center justify-center mx-auto">
                <Moon className="w-5 h-5" />
              </div>
              <p className="text-sm font-extrabold text-white">{t('restDayActiveNoticeTitle')}</p>
              <p className="text-xs text-[#D4D4D8] leading-relaxed">
                {t('restDayActiveNoticeDesc')}
              </p>
              {isEditable && (
                <p className="text-[11px] text-[#FCA5A5] pt-1">{t('restDayCoachHint')}</p>
              )}
            </div>
          ) : (
            <>
              {currentDayTrainings.length === 0 ? (
                <p className="text-xs text-zinc-400 bg-[#09090B] border border-[#26262C] rounded-xl p-4 text-center">
                  {t('noTrainingsForDay')}
                </p>
              ) : (
                currentDayTrainings.map((item, idx) => {
                  const matchedEx = findExerciseByName(item.exercise_name);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#09090B] border border-[#26262C] p-3.5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-[#991B1B] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-white">
                              {matchedEx ? matchedEx.name[language] : item.exercise_name}
                            </p>
                            <p className="text-[11px] font-bold text-[#FCA5A5] mt-0.5 tabular-nums">
                              {item.sets_reps}
                            </p>
                            {item.notes && (
                              <p className="text-[11px] text-[#D4D4D8] mt-1 leading-relaxed">
                                {item.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        {isEditable && (
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => void handleDeleteTraining(item.id)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 shrink-0 disabled:opacity-40"
                            aria-label={t('delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Pro-Grade Machine / Equipment Visual Card */}
                      <EquipmentVisualCard
                        exercise={matchedEx}
                        fallbackLabel={item.exercise_name}
                        compact
                      />

                      {/* 3D Anatomical Body + Med-School Atlas Segment Callout */}
                      <MuscleAnatomySVG
                        primaryMuscles={matchedEx?.primaryMuscles ?? []}
                        secondaryMuscles={matchedEx?.secondaryMuscles ?? []}
                        anatomicalFocus={resolveAnatomicalFocus(matchedEx)}
                        compact
                      />

                      {!matchedEx && (
                        <p className="text-[10px] text-zinc-400 text-center">
                          {t('customMuscleFallbackNote')}
                        </p>
                      )}
                    </div>
                  );
                })
              )}

              {/* Coach/Admin Add Exercise Controls with Expanded Library Picker */}
              {isEditable &&
                (showTrainingForm ? (
                  <form
                    onSubmit={(e) => void handleAddTraining(e)}
                    dir={language === 'ar' ? 'rtl' : 'ltr'}
                    className="rounded-xl bg-[#09090B] border border-[#991B1B]/60 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-white">{t('addTrainingBtn')}</p>
                      <span className="text-[10px] font-bold text-[#D4D4D8] tabular-nums">
                        {filteredExercises.length} {t('foodPresetItemsCount')}
                      </span>
                    </div>

                    {/* Expanded Exercise Picker */}
                    <div className="rounded-xl bg-[#141417] border border-[#26262C] p-2.5 space-y-2.5">
                      <p className="text-[11px] font-extrabold text-white">
                        {t('exercisePickerLabel')}
                      </p>

                      {/* Search Bar */}
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                        <input
                          type="text"
                          value={exerciseSearch}
                          onChange={(e) => setExerciseSearch(e.target.value)}
                          placeholder={t('exercisePickerSearchPlaceholder')}
                          className="w-full rounded-xl bg-[#09090B] border border-[#26262C] ps-9 pe-8 py-2 text-xs text-white placeholder:text-zinc-500 text-start focus:border-[#991B1B] focus:outline-none"
                        />
                        {exerciseSearch && (
                          <button
                            type="button"
                            onClick={() => setExerciseSearch('')}
                            aria-label={t('clearFilters')}
                            className="absolute top-1/2 -translate-y-1/2 end-2.5 p-0.5 rounded text-zinc-400 hover:text-white"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Equipment & Compound Filter Chips */}
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        {(
                          [
                            { id: 'all', label: t('equipFilterAll') },
                            { id: 'compound', label: t('equipFilterCompound') },
                            { id: 'barbell', label: t('equipFilterBarbell') },
                            { id: 'dumbbell', label: t('equipFilterDumbbell') },
                            { id: 'cable', label: t('equipFilterCable') },
                            { id: 'machine', label: t('equipFilterMachine') },
                            { id: 'bodyweight', label: t('equipFilterBodyweight') },
                          ] as const
                        ).map((eqTab) => {
                          const isActive = exerciseEquipFilter === eqTab.id;
                          return (
                            <button
                              key={eqTab.id}
                              type="button"
                              onClick={() => setExerciseEquipFilter(eqTab.id)}
                              className={`shrink-0 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border whitespace-nowrap transition-colors ${
                                isActive
                                  ? 'bg-[#991B1B] text-white border-[#991B1B]'
                                  : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C] hover:border-[#991B1B]/60 hover:text-white'
                              }`}
                            >
                              {eqTab.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Muscle Group Category Chips */}
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        <button
                          type="button"
                          onClick={() => setExerciseCatFilter('all')}
                          className={`shrink-0 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border whitespace-nowrap transition-colors ${
                            exerciseCatFilter === 'all'
                              ? 'bg-[#1C1214] text-[#FCA5A5] border-[#991B1B]'
                              : 'bg-[#09090B] text-zinc-400 border-[#26262C] hover:text-white'
                          }`}
                        >
                          {t('allCategories')}
                        </button>
                        {EXERCISE_CATEGORIES.map((cat) => {
                          const isActive = exerciseCatFilter === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setExerciseCatFilter(cat.id)}
                              className={`shrink-0 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border whitespace-nowrap transition-colors ${
                                isActive
                                  ? 'bg-[#1C1214] text-[#FCA5A5] border-[#991B1B]'
                                  : 'bg-[#09090B] text-zinc-400 border-[#26262C] hover:text-white'
                              }`}
                            >
                              {cat[language]}
                            </button>
                          );
                        })}
                      </div>

                      {/* Live Visual Preview of Selected / Matched Exercise */}
                      <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400">
                            {t('selectedExercisePreview')}
                          </span>
                          <span className="text-[11px] font-extrabold text-white truncate">
                            {activePreviewExercise
                              ? activePreviewExercise.name[language]
                              : exerciseName.trim() || t('customExerciseBadge')}
                          </span>
                        </div>

                        <EquipmentVisualCard
                          exercise={activePreviewExercise}
                          fallbackLabel={exerciseName.trim() || undefined}
                          compact
                        />

                        <MuscleAnatomySVG
                          primaryMuscles={activePreviewExercise?.primaryMuscles ?? []}
                          secondaryMuscles={activePreviewExercise?.secondaryMuscles ?? []}
                          anatomicalFocus={resolveAnatomicalFocus(activePreviewExercise)}
                          compact
                        />
                      </div>

                      {/* Scrollable Exercise Library List */}
                      <div className="max-h-52 overflow-y-auto space-y-1.5 pe-0.5">
                        {filteredExercises.length === 0 ? (
                          <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-3 text-center space-y-1.5">
                            <p className="text-[11px] text-zinc-400">{t('noMatchingExercises')}</p>
                            <button
                              type="button"
                              onClick={() => {
                                setExerciseSearch('');
                                setExerciseEquipFilter('all');
                                setExerciseCatFilter('all');
                              }}
                              className="text-[11px] font-bold text-[#FCA5A5] hover:text-white underline"
                            >
                              {t('clearFilters')}
                            </button>
                          </div>
                        ) : (
                          filteredExercises.map((ex) => {
                            const isSelected = activePreviewExercise?.id === ex.id;
                            return (
                              <button
                                key={ex.id}
                                type="button"
                                onClick={() => handlePickLibraryExercise(ex)}
                                className={`w-full rounded-xl border px-2.5 py-2 flex items-start justify-between gap-2 text-start transition-colors ${
                                  isSelected
                                    ? 'bg-[#1C1214] border-[#991B1B]'
                                    : 'bg-[#09090B] border-[#26262C] hover:border-[#991B1B]/70'
                                }`}
                              >
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <p className="text-[11px] font-extrabold text-white leading-snug">
                                      {ex.name[language]}
                                    </p>
                                    <span className="px-1.5 py-0.5 rounded bg-[#141417] border border-[#26262C] text-[9.5px] font-bold text-[#D4D4D8]">
                                      {EQUIPMENT_TYPE_LABELS[ex.equipmentType][language]}
                                    </span>
                                    {ex.isCompound && (
                                      <span className="px-1.5 py-0.5 rounded bg-[#1F1F26] border border-[#32323D] text-[9.5px] font-bold text-[#D4D4D8]">
                                        {t('compoundBadge')}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-[#FCA5A5] truncate">
                                    {ex.primaryMuscles
                                      .map((m) => MUSCLE_LABELS[m][language])
                                      .join(' • ')}
                                    {ex.secondaryMuscles.length > 0 && (
                                      <span className="text-[#C9989E]">
                                        {' · '}
                                        {ex.secondaryMuscles
                                          .map((m) => MUSCLE_LABELS[m][language])
                                          .join(' • ')}
                                      </span>
                                    )}
                                  </p>
                                </div>

                                <span className="text-[10px] font-extrabold text-[#FCA5A5] shrink-0 tabular-nums mt-0.5">
                                  {ex.defaultSets}×{ex.defaultReps}
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <input
                      type="text"
                      required
                      value={exerciseName}
                      onChange={(e) => setExerciseName(e.target.value)}
                      placeholder={t('exerciseNamePlaceholder')}
                      className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white placeholder:text-zinc-600 text-start focus:border-[#991B1B] focus:outline-none"
                    />

                    {/* Blank-first Sets & Reps inputs */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-[#D4D4D8] mb-1">
                          {t('sets')}
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={setsDraft}
                          onChange={(e) => setSetsDraft(sanitizeNumericDraft(e.target.value, false))}
                          onBlur={() => {
                            if (!setsDraft.trim()) return;
                            const clamped = clampOnCommit(setsDraft, {
                              min: 1,
                              max: 20,
                              integer: true,
                            });
                            if (clamped !== undefined) setSetsDraft(String(clamped));
                          }}
                          placeholder={t('setsPlaceholder')}
                          className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs font-bold text-white placeholder:text-zinc-600 text-center tabular-nums focus:border-[#991B1B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#D4D4D8] mb-1">
                          {t('reps')}
                        </label>
                        <input
                          type="text"
                          value={repsDraft}
                          onChange={(e) => setRepsDraft(e.target.value)}
                          placeholder={t('repsPlaceholder')}
                          className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs font-bold text-white placeholder:text-zinc-600 text-center focus:border-[#991B1B] focus:outline-none"
                        />
                      </div>
                    </div>

                    <input
                      type="text"
                      value={exerciseNotes}
                      onChange={(e) => setExerciseNotes(e.target.value)}
                      placeholder={t('trainingNotesPlaceholder')}
                      className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white placeholder:text-zinc-600 text-start focus:border-[#991B1B] focus:outline-none"
                    />
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="submit"
                        disabled={savingTraining || !exerciseName.trim()}
                        className="flex-1 btn-primary py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        {savingTraining ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                        {t('save')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowTrainingForm(false);
                          setExerciseSearch('');
                          setExerciseEquipFilter('all');
                          setExerciseCatFilter('all');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#141417] border border-[#26262C] text-xs font-bold text-[#D4D4D8] hover:text-white"
                      >
                        {t('cancel')}
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowTrainingForm(true)}
                    className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#991B1B]/70 hover:bg-[#991B1B]/15 text-xs font-extrabold text-[#FCA5A5] hover:text-white flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    {t('addTrainingBtn')}
                  </button>
                ))}
            </>
          )}
        </div>
      ) : (
        /* ==================== SUPPLEMENTS TAB (EGYPT MARKET + COACH OVERRIDE) ==================== */
        <div className="space-y-3" dir={language === 'ar' ? 'rtl' : 'ltr'}>
          {/* Concise Non-Medical Reference Serving Badge */}
          <div className="rounded-xl bg-[#1C1214] border border-[#991B1B]/50 px-3 py-2 flex items-start gap-2 text-[10.5px] text-[#FCA5A5] leading-relaxed">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#DC2626]" />
            <span>{t('supplementDisclaimerBadge')}</span>
          </div>

          {currentDaySupplements.length === 0 ? (
            <p className="text-xs text-zinc-400 bg-[#09090B] border border-[#26262C] rounded-xl p-4 text-center">
              {t('noSupplementsForDay')}
            </p>
          ) : (
            currentDaySupplements.map((supp) => (
              <div
                key={supp.id}
                className="rounded-xl bg-[#09090B] border border-[#26262C] p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-[#141417] border border-[#26262C] text-[10px] font-bold text-[#D4D4D8]">
                        {supp.brand}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-[#991B1B] text-white text-[10.5px] font-extrabold tabular-nums">
                        {supp.dose} {supp.unit}
                      </span>
                    </div>
                    <p className="text-xs font-extrabold text-white">{supp.name}</p>
                  </div>

                  {isEditable && (
                    <button
                      type="button"
                      disabled={deletingId === supp.id}
                      onClick={() => void handleDeleteSupplement(supp.id)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 shrink-0 disabled:opacity-40"
                      aria-label={t('delete')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {supp.timing && (
                  <p className="text-[11px] text-[#FCA5A5] font-bold flex items-center gap-1.5">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{supp.timing}</span>
                  </p>
                )}

                {supp.notes && (
                  <p className="text-[11px] text-[#D4D4D8] leading-relaxed">{supp.notes}</p>
                )}

                {supp.reference_serving && (
                  <p className="text-[10px] text-zinc-500">
                    {t('supplementRefServingPrefix')}: {supp.reference_serving}
                  </p>
                )}
              </div>
            ))
          )}

          {/* Coach/Admin Add Supplement Controls */}
          {isEditable &&
            (showSupplementForm ? (
              <form
                onSubmit={(e) => void handleAddSupplement(e)}
                dir={language === 'ar' ? 'rtl' : 'ltr'}
                className="rounded-xl bg-[#09090B] border border-[#991B1B]/60 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-white">{t('addSupplementBtn')}</p>
                  <span className="text-[10px] font-bold text-[#D4D4D8] tabular-nums">
                    {filteredSupplements.length} {t('foodPresetItemsCount')}
                  </span>
                </div>

                {/* Searchable, Category- & Brand-Filterable Egypt Supplement Catalog */}
                <div className="rounded-xl bg-[#141417] border border-[#26262C] p-2.5 space-y-2.5">
                  {/* Search Bar */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                    <input
                      type="text"
                      value={suppSearch}
                      onChange={(e) => setSuppSearch(e.target.value)}
                      placeholder={t('supplementSearchPlaceholder')}
                      className="w-full rounded-xl bg-[#09090B] border border-[#26262C] ps-9 pe-8 py-2 text-xs text-white placeholder:text-zinc-500 text-start focus:border-[#991B1B] focus:outline-none"
                    />
                    {suppSearch && (
                      <button
                        type="button"
                        onClick={() => setSuppSearch('')}
                        aria-label={t('clearFilters')}
                        className="absolute top-1/2 -translate-y-1/2 end-2.5 p-0.5 rounded text-zinc-400 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Category Tabs */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {SUPPLEMENT_CATEGORY_TABS.map((tab) => {
                      const isActive = suppCategory === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setSuppCategory(tab.id)}
                          className={`shrink-0 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border whitespace-nowrap transition-colors ${
                            isActive
                              ? 'bg-[#991B1B] text-white border-[#991B1B]'
                              : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C] hover:border-[#991B1B]/60 hover:text-white'
                          }`}
                        >
                          {language === 'ar' ? tab.labelAr : tab.labelEn}
                        </button>
                      );
                    })}
                  </div>

                  {/* Brand Filter Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      type="button"
                      onClick={() => setSuppBrandFilter('all')}
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap transition-colors ${
                        suppBrandFilter === 'all'
                          ? 'bg-[#1C1214] text-[#FCA5A5] border-[#991B1B]'
                          : 'bg-[#09090B] text-zinc-400 border-[#26262C] hover:text-white'
                      }`}
                    >
                      {t('allBrands')}
                    </button>
                    {SUPPLEMENT_BRANDS.map((brand) => {
                      const isActive = suppBrandFilter === brand;
                      return (
                        <button
                          key={brand}
                          type="button"
                          onClick={() => setSuppBrandFilter(brand)}
                          className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap transition-colors ${
                            isActive
                              ? 'bg-[#1C1214] text-[#FCA5A5] border-[#991B1B]'
                              : 'bg-[#09090B] text-zinc-400 border-[#26262C] hover:text-white'
                          }`}
                        >
                          {brand}
                        </button>
                      );
                    })}
                  </div>

                  {/* Scrollable Supplement Catalog */}
                  <div className="max-h-48 overflow-y-auto space-y-1.5 pe-0.5">
                    {filteredSupplements.length === 0 ? (
                      <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-3 text-center space-y-1.5">
                        <p className="text-[11px] text-zinc-400">{t('noMatchingSupplements')}</p>
                        {(suppSearch || suppCategory !== 'all' || suppBrandFilter !== 'all') && (
                          <button
                            type="button"
                            onClick={() => {
                              setSuppSearch('');
                              setSuppCategory('all');
                              setSuppBrandFilter('all');
                            }}
                            className="text-[11px] font-bold text-[#FCA5A5] hover:text-white underline"
                          >
                            {t('clearFilters')}
                          </button>
                        )}
                      </div>
                    ) : (
                      filteredSupplements.map((item) => {
                        const isPicked = selectedCatalogSupp?.id === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handlePickCatalogSupplement(item)}
                            className={`w-full rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 text-start transition-colors ${
                              isPicked
                                ? 'bg-[#1C1214] border-[#991B1B]'
                                : 'bg-[#09090B] border-[#26262C] hover:border-[#991B1B]/70'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-extrabold text-white truncate">
                                {getSupplementName(item, language)}
                              </p>
                              <p className="text-[10px] text-[#D4D4D8] truncate mt-0.5">
                                {item.brand} • {getSupplementReference(item, language)}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-lg bg-[#141417] border border-[#26262C] text-[10px] font-extrabold text-[#FCA5A5] shrink-0 tabular-nums">
                              {item.defaultDose} {item.defaultUnit}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Selected Supplement Reference Hint + Quick Preset Button */}
                {selectedCatalogSupp && (
                  <div className="rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                    <span className="text-[#D4D4D8]">
                      {t('supplementRefServingPrefix')}:{' '}
                      <strong className="text-white">
                        {getSupplementReference(selectedCatalogSupp, language)}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSuppDoseDraft(selectedCatalogSupp.defaultDose);
                        setSuppUnit(selectedCatalogSupp.defaultUnit);
                      }}
                      className="text-[10px] font-extrabold text-[#FCA5A5] hover:text-white underline"
                    >
                      {t('useReferenceDoseBtn')}
                    </button>
                  </div>
                )}

                {/* Editable Supplement Name & Brand (supports any custom product) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={suppName}
                    onChange={(e) => setSuppName(e.target.value)}
                    placeholder={t('supplementNamePlaceholder')}
                    className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white placeholder:text-zinc-600 text-start focus:border-[#991B1B] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={suppBrand}
                    onChange={(e) => setSuppBrand(e.target.value)}
                    placeholder={t('supplementBrandPlaceholder')}
                    className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white placeholder:text-zinc-600 text-start focus:border-[#991B1B] focus:outline-none"
                  />
                </div>

                {/* Blank-First Dose Input + Unit Selector */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-[#D4D4D8] mb-1">
                      {t('supplementDoseLabel')}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={suppDoseDraft}
                      onChange={(e) => setSuppDoseDraft(sanitizeNumericDraft(e.target.value, true))}
                      onBlur={() => {
                        if (!suppDoseDraft.trim()) return;
                        const clamped = clampOnCommit(suppDoseDraft, { min: 0.1, max: 100000 });
                        if (clamped !== undefined) setSuppDoseDraft(String(clamped));
                      }}
                      placeholder={
                        selectedCatalogSupp
                          ? selectedCatalogSupp.defaultDose
                          : t('supplementDosePlaceholder')
                      }
                      className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs font-extrabold text-white placeholder:text-zinc-600 text-center tabular-nums focus:border-[#991B1B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#D4D4D8] mb-1">
                      {t('supplementUnitLabel')}
                    </label>
                    <select
                      value={suppUnit}
                      onChange={(e) => setSuppUnit(e.target.value as SupplementUnit)}
                      className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs font-extrabold text-white focus:border-[#991B1B] focus:outline-none"
                    >
                      {SUPPLEMENT_UNITS.map((u) => (
                        <option key={u} value={u} className="bg-[#141417]">
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Quick Timing Presets + Custom Timing Input */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {SUPPLEMENT_TIMING_PRESETS.map((preset) => {
                      const label = preset[language];
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setSuppTiming(label)}
                          className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap transition-colors ${
                            suppTiming === label
                              ? 'bg-[#991B1B] text-white border-[#991B1B]'
                              : 'bg-[#141417] text-[#D4D4D8] border-[#26262C] hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={suppTiming}
                    onChange={(e) => setSuppTiming(e.target.value)}
                    placeholder={t('supplementTimingPlaceholder')}
                    className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white placeholder:text-zinc-600 text-start focus:border-[#991B1B] focus:outline-none"
                  />
                </div>

                <input
                  type="text"
                  value={suppNotes}
                  onChange={(e) => setSuppNotes(e.target.value)}
                  placeholder={t('supplementNotesPlaceholder')}
                  className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white placeholder:text-zinc-600 text-start focus:border-[#991B1B] focus:outline-none"
                />

                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="submit"
                    disabled={savingSupplement || !suppName.trim()}
                    className="flex-1 btn-primary py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {savingSupplement ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    {t('save')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSupplementForm(false);
                      setSelectedCatalogSupp(null);
                      setSuppSearch('');
                      setSuppCategory('all');
                      setSuppBrandFilter('all');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#141417] border border-[#26262C] text-xs font-bold text-[#D4D4D8] hover:text-white"
                  >
                    {t('cancel')}
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowSupplementForm(true)}
                className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#991B1B]/70 hover:bg-[#991B1B]/15 text-xs font-extrabold text-[#FCA5A5] hover:text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                {t('addSupplementBtn')}
              </button>
            ))}
        </div>
      )}
    </section>
  );
};
