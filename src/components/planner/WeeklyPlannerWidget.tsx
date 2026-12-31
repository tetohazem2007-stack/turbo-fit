import {
  AlertCircle,
  CalendarDays,
  Dumbbell,
  Flame,
  Loader2,
  Moon,
  Plus,
  RefreshCw,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { EXERCISE_LIBRARY } from '../../data/exercises';
import {
  addWeeklyPlanMeal,
  addWeeklyPlanTraining,
  deleteWeeklyPlanMeal,
  deleteWeeklyPlanTraining,
  ensureWeeklyPlanDay,
  fetchWeeklyPlanForClient,
} from '../../services/supabase';
import type { WeeklyPlanDay, WeeklyPlanMeal, WeeklyPlanTraining } from '../../types';

interface WeeklyPlannerWidgetProps {
  clientId: string;
  /** True only when viewed by Coach/Admin inside the Coach Dashboard */
  canEdit?: boolean;
}

const DAYS = [1, 2, 3, 4, 5, 6, 7] as const;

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
  const [innerTab, setInnerTab] = useState<'meals' | 'training'>('meals');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [days, setDays] = useState<WeeklyPlanDay[]>([]);
  const [meals, setMeals] = useState<WeeklyPlanMeal[]>([]);
  const [trainings, setTrainings] = useState<WeeklyPlanTraining[]>([]);

  // Coach action loading states
  const [togglingRest, setTogglingRest] = useState(false);
  const [savingMeal, setSavingMeal] = useState(false);
  const [savingTraining, setSavingTraining] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Add Meal form
  const [showMealForm, setShowMealForm] = useState(false);
  const [mealTitle, setMealTitle] = useState('');
  const [mealDesc, setMealDesc] = useState('');
  const [mealCalories, setMealCalories] = useState('');

  // Add Training form
  const [showTrainingForm, setShowTrainingForm] = useState(false);
  const [exerciseName, setExerciseName] = useState('');
  const [setsReps, setSetsReps] = useState('3 × 10-12');
  const [exerciseNotes, setExerciseNotes] = useState('');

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

      const parsedCals = mealCalories.trim() ? parseInt(mealCalories.trim(), 10) : null;
      const created = await addWeeklyPlanMeal({
        dayId: dayRow.id,
        mealNumber: nextMealNumber,
        title: mealTitle.trim() || undefined,
        foodDescription: mealDesc.trim(),
        calories: parsedCals !== null && !Number.isNaN(parsedCals) ? parsedCals : null,
      });

      setMeals((prev) => [...prev, created]);
      setMealTitle('');
      setMealDesc('');
      setMealCalories('');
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

      const created = await addWeeklyPlanTraining({
        dayId: dayRow.id,
        exerciseOrder: nextOrder,
        exerciseName: exerciseName.trim(),
        setsReps: setsReps.trim() || '3 × 10-12',
        notes: exerciseNotes.trim() || undefined,
      });

      setTrainings((prev) => [...prev, created]);
      setExerciseName('');
      setSetsReps('3 × 10-12');
      setExerciseNotes('');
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

  const datalistId = `weekly-exercises-${clientId}`;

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
                  {language === 'ar' ? 'راحة' : 'Rest'}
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

      {/* Inner Day Tabs: Meals & Training */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#09090B] border border-[#26262C]">
        <button
          type="button"
          onClick={() => setInnerTab('meals')}
          className={`py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
            innerTab === 'meals'
              ? 'bg-[#991B1B] text-white'
              : 'text-[#D4D4D8] hover:text-white'
          }`}
        >
          <UtensilsCrossed className="w-3.5 h-3.5" />
          <span>
            {t('mealsTab')} ({currentDayMeals.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setInnerTab('training')}
          className={`py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
            innerTab === 'training'
              ? 'bg-[#991B1B] text-white'
              : 'text-[#D4D4D8] hover:text-white'
          }`}
        >
          <Dumbbell className="w-3.5 h-3.5" />
          <span>
            {t('trainingTab')} ({isCurrentRestDay ? t('restDayBadge') : currentDayTrainings.length})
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
                className="rounded-xl bg-[#09090B] border border-[#991B1B]/60 p-3.5 space-y-2.5"
              >
                <p className="text-xs font-extrabold text-white">
                  {t('addMealBtn')} ({t('mealLabel')} {currentDayMeals.length + 1})
                </p>
                <input
                  type="text"
                  value={mealTitle}
                  onChange={(e) => setMealTitle(e.target.value)}
                  placeholder={t('mealTitlePlaceholder')}
                  className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white focus:border-[#991B1B] focus:outline-none"
                />
                <textarea
                  rows={2}
                  required
                  value={mealDesc}
                  onChange={(e) => setMealDesc(e.target.value)}
                  placeholder={t('mealDescPlaceholder')}
                  className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white focus:border-[#991B1B] focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  max={5000}
                  inputMode="numeric"
                  value={mealCalories}
                  onChange={(e) => setMealCalories(e.target.value)}
                  placeholder={t('mealCaloriesPlaceholder')}
                  className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white tabular-nums focus:border-[#991B1B] focus:outline-none"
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
                    onClick={() => setShowMealForm(false)}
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
      ) : (
        /* ==================== TRAINING TAB ==================== */
        <div className="space-y-2.5">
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
                currentDayTrainings.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#09090B] border border-[#26262C] p-3.5 flex items-start justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-[#991B1B] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-white">{item.exercise_name}</p>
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
                ))
              )}

              {/* Coach/Admin Add Exercise Controls */}
              {isEditable &&
                (showTrainingForm ? (
                  <form
                    onSubmit={(e) => void handleAddTraining(e)}
                    className="rounded-xl bg-[#09090B] border border-[#991B1B]/60 p-3.5 space-y-2.5"
                  >
                    <p className="text-xs font-extrabold text-white">{t('addTrainingBtn')}</p>
                    <input
                      type="text"
                      required
                      list={datalistId}
                      value={exerciseName}
                      onChange={(e) => setExerciseName(e.target.value)}
                      placeholder={t('exerciseNamePlaceholder')}
                      className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white focus:border-[#991B1B] focus:outline-none"
                    />
                    <datalist id={datalistId}>
                      {EXERCISE_LIBRARY.map((ex) => (
                        <option key={ex.id} value={ex.name[language]} />
                      ))}
                    </datalist>
                    <input
                      type="text"
                      required
                      value={setsReps}
                      onChange={(e) => setSetsReps(e.target.value)}
                      placeholder={t('setsRepsPlaceholder')}
                      className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white focus:border-[#991B1B] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={exerciseNotes}
                      onChange={(e) => setExerciseNotes(e.target.value)}
                      placeholder={t('trainingNotesPlaceholder')}
                      className="w-full rounded-xl bg-[#141417] border border-[#26262C] px-3 py-2 text-xs text-white focus:border-[#991B1B] focus:outline-none"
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
                        onClick={() => setShowTrainingForm(false)}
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
      )}
    </section>
  );
};
