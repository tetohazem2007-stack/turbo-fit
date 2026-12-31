import {
  CheckCircle2,
  Clock,
  Droplets,
  Flame,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  Utensils,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { EGYPTIAN_FOODS } from '../../data/egyptianFoods';
import { formatLocalDateHeading, formatWaterLiters } from '../../utils/date';
import { clampOnCommit, parseOptionalNumeric, sanitizeNumericDraft } from '../../utils/numericInput';
import { WeeklyPlannerWidget } from '../planner/WeeklyPlannerWidget';

export const TodayTracker: React.FC = () => {
  const { user } = useAuth();
  const {
    language,
    t,
    todayKey,
    myTargets,
    todayLog,
    addFoodLog,
    removeFoodLog,
    addWaterMl,
    undoLastWater,
    resetWaterToday,
    showToast,
  } = useApp();

  const [showFoodModal, setShowFoodModal] = useState(false);
  const [foodTab, setFoodTab] = useState<'list' | 'custom'>('list');
  const [foodSearch, setFoodSearch] = useState('');
  const [selectedFoodGramsDraft, setSelectedFoodGramsDraft] = useState<Record<string, string>>({});
  const [customName, setCustomName] = useState('');
  const [customCalories, setCustomCalories] = useState('');

  // Calorie progress calculations
  const calTarget = myTargets.daily_calories || 2000;
  const calConsumed = todayLog.calories_consumed || 0;
  const calRemaining = calTarget - calConsumed;
  const calPct = Math.min(100, Math.round((calConsumed / Math.max(1, calTarget)) * 100));
  const isOverCals = calConsumed > calTarget;

  // Water progress calculations
  const waterTargetMl = myTargets.daily_water_ml || 2000;
  const waterMl = todayLog.water_ml || 0;
  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterTargetMl)) * 100));
  const waterGoalMet = waterMl >= waterTargetMl;

  const filteredFoods = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    if (!q) return EGYPTIAN_FOODS;
    return EGYPTIAN_FOODS.filter(
      (f) => f.name.ar.toLowerCase().includes(q) || f.name.en.toLowerCase().includes(q)
    );
  }, [foodSearch]);

  const handleLogFromList = async (foodId: string) => {
    const food = EGYPTIAN_FOODS.find((f) => f.id === foodId);
    if (!food) return;
    const defaultGrams = food.category === 'fats' ? 15 : 100;
    const grams =
      clampOnCommit(selectedFoodGramsDraft[foodId] ?? '', {
        min: 5,
        max: 1500,
        fallback: defaultGrams,
        integer: true,
      }) ?? defaultGrams;
    const factor = grams / 100;
    const calories = Math.round(food.caloriesPer100g * factor);
    const protein = Math.round(food.proteinPer100g * factor * 10) / 10;
    const carbs = Math.round(food.carbsPer100g * factor * 10) / 10;
    const fat = Math.round(food.fatPer100g * factor * 10) / 10;

    await addFoodLog({
      name: `${food.name[language]} (${grams}${t('grams')})`,
      calories,
      protein,
      carbs,
      fat,
      grams,
    });
    setShowFoodModal(false);
    showToast(
      language === 'ar'
        ? `تم تسجيل ${food.name.ar} (+${calories} سعرة)`
        : `Logged ${food.name.en} (+${calories} kcal)`
    );
  };

  const handleLogCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    const cals = clampOnCommit(customCalories, { min: 1, max: 5000, integer: true });
    if (!customName.trim() || !cals || cals <= 0) return;

    await addFoodLog({
      name: customName.trim(),
      calories: cals,
    });
    setCustomName('');
    setCustomCalories('');
    setShowFoodModal(false);
    showToast(
      language === 'ar' ? `تم تسجيل ${customName.trim()} (+${cals} سعرة)` : `Logged +${cals} kcal`
    );
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Date Strip */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div>
          <h1 className="text-lg font-extrabold text-white">{t('todayTitle')}</h1>
          <p className="text-[11px] text-[#D4D4D8] flex items-center gap-1 mt-0.5">
            <Clock className="w-3 h-3 text-[#DC2626] shrink-0" />
            <span>{t('midnightResetHint')}</span>
          </p>
        </div>
        <span className="shrink-0 px-2.5 py-1 rounded-xl bg-[#141417] border border-[#26262C] text-[11px] font-bold text-white tabular-nums">
          {formatLocalDateHeading(todayKey, language)}
        </span>
      </div>

      {/* 1. DAILY CALORIE TARGET CARD */}
      <section className="card-surface rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#DC2626]" />
            {t('dailyCaloriesTitle')}
          </h2>
          <button
            type="button"
            onClick={() => {
              setFoodSearch('');
              setShowFoodModal(true);
            }}
            className="btn-primary px-3 py-1.5 rounded-xl text-xs flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            {t('logFoodBtn')}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2.5">
            <p className="text-[10px] text-[#D4D4D8]">{t('consumedLabel')}</p>
            <p className="text-base font-extrabold text-white tabular-nums mt-0.5">
              {calConsumed}
            </p>
          </div>
          <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2.5">
            <p className="text-[10px] text-[#D4D4D8]">{t('targetLabel')}</p>
            <p className="text-base font-extrabold text-white tabular-nums mt-0.5">{calTarget}</p>
          </div>
          <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2.5">
            <p className="text-[10px] text-[#D4D4D8]">
              {calRemaining >= 0 ? t('remainingLabel') : t('overLabel')}
            </p>
            <p
              className={`text-base font-extrabold tabular-nums mt-0.5 ${
                isOverCals ? 'text-[#FCA5A5]' : 'text-emerald-300'
              }`}
            >
              {calRemaining >= 0 ? calRemaining : `+${Math.abs(calRemaining)}`}
            </p>
          </div>
        </div>

        <div className="h-2.5 rounded-full bg-[#09090B] border border-[#26262C] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${calPct}%`,
              backgroundColor: isOverCals ? '#DC2626' : '#991B1B',
            }}
          />
        </div>

        {/* Logged Food Entries List */}
        <div className="pt-1 space-y-2">
          <p className="text-[11px] font-bold text-[#D4D4D8] flex items-center gap-1.5">
            <Utensils className="w-3.5 h-3.5 text-[#DC2626]" />
            {t('todayFoodLog')} ({todayLog.food_entries.length})
          </p>

          {todayLog.food_entries.length === 0 ? (
            <p className="text-xs text-zinc-400 bg-[#09090B] border border-[#26262C] rounded-xl px-3 py-3 text-center">
              {t('noFoodsLoggedToday')}
            </p>
          ) : (
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {todayLog.food_entries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl bg-[#09090B] border border-[#26262C] px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{entry.name}</p>
                    {(entry.protein !== undefined ||
                      entry.carbs !== undefined ||
                      entry.fat !== undefined) && (
                      <p className="text-[10px] text-[#D4D4D8] tabular-nums mt-0.5">
                        P {entry.protein ?? 0}g • C {entry.carbs ?? 0}g • F {entry.fat ?? 0}g
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-extrabold text-white tabular-nums">
                      {entry.calories}{' '}
                      <span className="text-[10px] font-normal text-[#D4D4D8]">{t('kcal')}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void removeFoodLog(entry.id)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10"
                      aria-label={t('delete')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. DAILY WATER TRACKER CARD */}
      <section className="card-surface rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Droplets className="w-4 h-4 text-sky-400" />
            {t('dailyWaterTitle')}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void undoLastWater()}
              disabled={todayLog.water_history.length === 0}
              className="px-2.5 py-1 rounded-lg bg-[#09090B] border border-[#26262C] text-[11px] font-bold text-[#D4D4D8] hover:text-white disabled:opacity-40 flex items-center gap-1"
            >
              <Undo2 className="w-3 h-3" />
              {t('undoWater')}
            </button>
            <button
              type="button"
              onClick={() => void resetWaterToday()}
              disabled={waterMl === 0}
              className="px-2.5 py-1 rounded-lg bg-[#09090B] border border-[#26262C] text-[11px] font-bold text-[#D4D4D8] hover:text-white disabled:opacity-40 flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              {t('resetWater')}
            </button>
          </div>
        </div>

        <div className="flex items-baseline justify-between tabular-nums">
          <p className="text-2xl font-extrabold text-white">
            {formatWaterLiters(waterMl)}{' '}
            <span className="text-xs font-semibold text-sky-300">
              / {formatWaterLiters(waterTargetMl)} {t('liters')}
            </span>
          </p>
          <span className="text-xs font-bold text-[#D4D4D8]">
            {waterMl} / {waterTargetMl} {t('ml')} ({waterPct}%)
          </span>
        </div>

        <div className="h-2.5 rounded-full bg-[#09090B] border border-[#26262C] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${waterPct}%`,
              backgroundColor: waterGoalMet ? '#10B981' : '#38BDF8',
            }}
          />
        </div>

        {waterGoalMet && (
          <p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            {t('waterGoalReached')}
          </p>
        )}

        {/* Quick-Tap Water Buttons */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          {[
            { label: `+250 ${t('ml')}`, ml: 250 },
            { label: `+500 ${t('ml')}`, ml: 500 },
            { label: `+1 ${t('liters')}`, ml: 1000 },
          ].map((btn) => (
            <button
              key={btn.ml}
              type="button"
              onClick={() => void addWaterMl(btn.ml)}
              className="py-2.5 px-2 rounded-xl bg-[#09090B] border border-[#26262C] hover:border-[#991B1B] active:bg-[#991B1B] text-xs font-extrabold text-white transition-all tabular-nums"
            >
              {btn.label}
            </button>
          ))}
        </div>
      </section>

      {/* 3. CLIENT 7-DAY WEEKLY PLANNER (Read-only for trainees/clients) */}
      {user?.id && <WeeklyPlannerWidget clientId={user.id} canEdit={false} />}

      {/* LOG FOOD MODAL */}
      {showFoodModal &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="w-full max-w-lg max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#141417] border border-[#26262C] overflow-hidden animate-fade-up">
              <div className="p-4 border-b border-[#26262C] flex items-center justify-between">
                <h3 className="text-base font-extrabold text-white">{t('logFoodBtn')}</h3>
                <button
                  type="button"
                  onClick={() => setShowFoodModal(false)}
                  className="p-1.5 rounded-xl bg-[#1C1C21] border border-[#26262C] text-[#D4D4D8] hover:text-white"
                  aria-label={t('close')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-4 pt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFoodTab('list')}
                  className={`py-2 rounded-xl text-xs font-extrabold border ${
                    foodTab === 'list'
                      ? 'bg-[#991B1B] text-white border-[#991B1B]'
                      : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C]'
                  }`}
                >
                  {t('foodListTab')}
                </button>
                <button
                  type="button"
                  onClick={() => setFoodTab('custom')}
                  className={`py-2 rounded-xl text-xs font-extrabold border ${
                    foodTab === 'custom'
                      ? 'bg-[#991B1B] text-white border-[#991B1B]'
                      : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C]'
                  }`}
                >
                  {t('customFoodTab')}
                </button>
              </div>

              {foodTab === 'list' ? (
                <>
                  <div className="p-4 border-b border-[#26262C]">
                    <div className="relative">
                      <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3" />
                      <input
                        type="text"
                        value={foodSearch}
                        onChange={(e) => setFoodSearch(e.target.value)}
                        placeholder={t('search')}
                        className="w-full rounded-xl bg-[#09090B] border border-[#26262C] ps-9 pe-3 py-2.5 text-xs text-white focus:border-[#991B1B] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="p-4 overflow-y-auto space-y-2 flex-1">
                    {filteredFoods.map((food) => {
                      const defaultGrams = food.category === 'fats' ? 15 : 100;
                      const draftVal = selectedFoodGramsDraft[food.id] ?? '';
                      const parsedGrams = parseOptionalNumeric(draftVal);
                      const effectiveGrams =
                        parsedGrams !== undefined && parsedGrams > 0 ? parsedGrams : defaultGrams;
                      const cals = Math.round((food.caloriesPer100g * effectiveGrams) / 100);
                      const prot = Math.round(((food.proteinPer100g * effectiveGrams) / 100) * 10) / 10;
                      return (
                        <div
                          key={food.id}
                          className="rounded-xl bg-[#09090B] border border-[#26262C] p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {food.name[language]}
                            </p>
                            <p className="text-[10.5px] text-[#D4D4D8] tabular-nums mt-0.5">
                              {cals} {t('kcal')} • P {prot}g
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder={String(defaultGrams)}
                              value={draftVal}
                              onChange={(e) =>
                                setSelectedFoodGramsDraft((prev) => ({
                                  ...prev,
                                  [food.id]: sanitizeNumericDraft(e.target.value, false),
                                }))
                              }
                              onBlur={() => {
                                if (!draftVal.trim()) return;
                                const clamped = clampOnCommit(draftVal, {
                                  min: 5,
                                  max: 1500,
                                  integer: true,
                                });
                                setSelectedFoodGramsDraft((prev) => ({
                                  ...prev,
                                  [food.id]: clamped !== undefined ? String(clamped) : '',
                                }));
                              }}
                              className="w-16 rounded-lg bg-[#141417] border border-[#26262C] px-2 py-1.5 text-center text-xs font-bold text-white placeholder:text-zinc-600 tabular-nums focus:border-[#991B1B] focus:outline-none"
                              aria-label={t('portionGrams')}
                            />
                            <span className="text-[10px] text-[#D4D4D8]">{t('grams')}</span>
                            <button
                              type="button"
                              onClick={() => void handleLogFromList(food.id)}
                              className="btn-primary px-3 py-1.5 rounded-lg text-xs"
                            >
                              {t('add')}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <form onSubmit={(e) => void handleLogCustomFood(e)} className="p-4 space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#D4D4D8] mb-1.5">
                      {t('customFoodTab')}
                    </label>
                    <input
                      type="text"
                      required
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder={t('foodNamePlaceholder')}
                      className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#991B1B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#D4D4D8] mb-1.5">
                      {t('kcal')}
                    </label>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      value={customCalories}
                      onChange={(e) =>
                        setCustomCalories(sanitizeNumericDraft(e.target.value, false))
                      }
                      onBlur={() => {
                        if (!customCalories.trim()) return;
                        const clamped = clampOnCommit(customCalories, {
                          min: 1,
                          max: 5000,
                          integer: true,
                        });
                        if (clamped !== undefined) setCustomCalories(String(clamped));
                      }}
                      placeholder={t('caloriesPlaceholder')}
                      className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-3.5 py-2.5 text-sm font-bold text-white placeholder:text-zinc-600 tabular-nums focus:border-[#991B1B] focus:outline-none"
                    />
                  </div>
                  <button type="submit" className="w-full btn-primary py-3 rounded-xl text-sm">
                    {t('add')}
                  </button>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
