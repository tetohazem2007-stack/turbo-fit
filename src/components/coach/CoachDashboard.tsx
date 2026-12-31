import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCheck,
  Droplets,
  Dumbbell,
  Flame,
  Inbox,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Save,
  Scale,
  Search,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  CATEGORY_BY_ID,
  EXERCISE_BY_ID,
  EXERCISE_CATEGORIES,
  EXERCISE_LIBRARY,
} from '../../data/exercises';
import { GOAL_LABELS, MUSCLE_LABELS, SUBMISSION_STATUS_LABELS } from '../../i18n/translations';
import {
  adminUpdateProfileRole,
  assignWorkoutExercise,
  defaultTargetsForClient,
  deleteAssignedWorkout,
  fetchAllClientTargets,
  fetchAssignedWorkouts,
  fetchClientDailyLogsHistory,
  fetchManagedProfiles,
  fetchSubmissions,
  fetchTodayLogsForAllClients,
  setClientActiveStatus,
  updateAssignedWorkout,
  updateSubmissionStatus,
  upsertClientTargets,
} from '../../services/supabase';
import type {
  AssignedWorkout,
  AuthRole,
  ClientTargets,
  CoachSubmission,
  DailyLog,
  ExerciseCategory,
  ExerciseItem,
  UserProfile,
} from '../../types';
import { formatLocalDateHeading, formatWaterLiters } from '../../utils/date';
import { WeeklyPlannerWidget } from '../planner/WeeklyPlannerWidget';
import { MuscleAnatomySVG } from '../workout/MuscleAnatomySVG';

type CoachSection = 'clients' | 'submissions' | 'staff';

const CALORIE_PRESETS = [1500, 1800, 2000, 2200, 2500];
const WATER_PRESETS_ML = [2000, 2500, 3000, 3500, 4000];

export const CoachDashboard: React.FC = () => {
  const { language, isRtl, t, todayKey, showToast } = useApp();
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [section, setSection] = useState<CoachSection>('clients');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [targetsMap, setTargetsMap] = useState<Record<string, ClientTargets>>({});
  const [todayLogsMap, setTodayLogsMap] = useState<Record<string, DailyLog>>({});
  const [submissions, setSubmissions] = useState<CoachSubmission[]>([]);

  // Selected client detail state
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [clientWorkouts, setClientWorkouts] = useState<AssignedWorkout[]>([]);
  const [clientLogsHistory, setClientLogsHistory] = useState<DailyLog[]>([]);

  // Target editor form state
  const [editCalories, setEditCalories] = useState(2000);
  const [editWaterMl, setEditWaterMl] = useState(2000);
  const [savingTargets, setSavingTargets] = useState(false);

  // Assign Exercise Modal state
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [pickerCategory, setPickerCategory] = useState<'all' | ExerciseCategory>('all');
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickedExercise, setPickedExercise] = useState<ExerciseItem>(
    EXERCISE_LIBRARY.find((e) => e.id === 'lateral_raise') || EXERCISE_LIBRARY[0]
  );
  const [assignSets, setAssignSets] = useState(3);
  const [assignReps, setAssignReps] = useState('10-12');
  const [assignNotes, setAssignNotes] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Busy IDs for pause / role toggles
  const [busyProfileId, setBusyProfileId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [allProfiles, allTargets, todayLogs, allSubs] = await Promise.all([
        fetchManagedProfiles(),
        fetchAllClientTargets(),
        fetchTodayLogsForAllClients(todayKey),
        fetchSubmissions(),
      ]);
      setProfiles(allProfiles);
      setTargetsMap(allTargets);
      setTodayLogsMap(todayLogs);
      setSubmissions(allSubs);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load dashboard';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  }, [todayKey]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const clients = useMemo(
    () => profiles.filter((p) => p.role === 'client'),
    [profiles]
  );

  const staffProfiles = useMemo(
    () => profiles.filter((p) => p.role === 'coach' || p.role === 'admin'),
    [profiles]
  );

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || null,
    [clients, selectedClientId]
  );

  const loadClientDetails = useCallback(
    async (clientId: string) => {
      setDetailLoading(true);
      const tRow = targetsMap[clientId] || defaultTargetsForClient(clientId);
      setEditCalories(tRow.daily_calories);
      setEditWaterMl(tRow.daily_water_ml);
      try {
        const [workouts, history] = await Promise.all([
          fetchAssignedWorkouts(clientId),
          fetchClientDailyLogsHistory(clientId, 14),
        ]);
        setClientWorkouts(workouts);
        setClientLogsHistory(history);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not load client details';
        showToast(msg);
      } finally {
        setDetailLoading(false);
      }
    },
    [targetsMap, showToast]
  );

  useEffect(() => {
    if (selectedClientId) {
      void loadClientDetails(selectedClientId);
    }
  }, [selectedClientId, loadClientDetails]);

  const handleTogglePause = async (client: UserProfile, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setBusyProfileId(client.id);
    try {
      const updated = await setClientActiveStatus(client.id, !client.is_active);
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(updated.is_active ? t('clientReactivatedToast') : t('clientPausedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyProfileId(null);
    }
  };

  const handleRoleChange = async (target: UserProfile, nextRole: AuthRole) => {
    setBusyProfileId(target.id);
    try {
      const updated = await adminUpdateProfileRole(target.id, nextRole);
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(t('roleUpdatedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Role update failed');
    } finally {
      setBusyProfileId(null);
    }
  };

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !user) return;
    setSavingTargets(true);
    try {
      const saved = await upsertClientTargets({
        clientId: selectedClient.id,
        coachId: user.id,
        dailyCalories: editCalories,
        dailyWaterMl: editWaterMl,
      });
      setTargetsMap((prev) => ({ ...prev, [selectedClient.id]: saved }));
      showToast(t('targetsSavedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save targets');
    } finally {
      setSavingTargets(false);
    }
  };

  const handleAssignExercise = async () => {
    if (!selectedClient || !user) return;
    setAssigning(true);
    try {
      const created = await assignWorkoutExercise({
        clientId: selectedClient.id,
        coachId: user.id,
        exerciseId: pickedExercise.id,
        sets: Math.max(1, assignSets || 3),
        reps: assignReps.trim() || '10-12',
        notes: assignNotes.trim(),
        sortOrder: clientWorkouts.length,
      });
      setClientWorkouts((prev) => [...prev, created]);
      setAssignSets(3);
      setAssignReps('10-12');
      setAssignNotes('');
      setShowAssignModal(false);
      showToast(t('exerciseAssignedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to assign exercise');
    } finally {
      setAssigning(false);
    }
  };

  const handleUpdateWorkoutSets = async (workout: AssignedWorkout, sets: number) => {
    const safeSets = Math.max(1, Math.min(15, sets));
    setClientWorkouts((prev) =>
      prev.map((w) => (w.id === workout.id ? { ...w, sets: safeSets } : w))
    );
    try {
      await updateAssignedWorkout(workout.id, { sets: safeSets });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleDeleteWorkout = async (id: string) => {
    try {
      await deleteAssignedWorkout(id);
      setClientWorkouts((prev) => prev.filter((w) => w.id !== id));
      showToast(t('exerciseRemovedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleApplySubmissionCalories = async (sub: CoachSubmission) => {
    if (!user) return;
    const existingTargets = targetsMap[sub.client_id] || defaultTargetsForClient(sub.client_id);
    try {
      const saved = await upsertClientTargets({
        clientId: sub.client_id,
        coachId: user.id,
        dailyCalories: sub.payload.estimate.calories,
        dailyWaterMl: existingTargets.daily_water_ml,
      });
      setTargetsMap((prev) => ({ ...prev, [sub.client_id]: saved }));
      const updatedSub = await updateSubmissionStatus(sub, 'reviewed');
      setSubmissions((prev) => prev.map((s) => (s.id === sub.id ? updatedSub : s)));
      showToast(t('targetsSavedToast'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const filteredPickerExercises = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return EXERCISE_LIBRARY.filter((ex) => {
      if (pickerCategory !== 'all' && ex.category !== pickerCategory) return false;
      if (!q) return true;
      return (
        ex.name.ar.toLowerCase().includes(q) ||
        ex.name.en.toLowerCase().includes(q) ||
        ex.primaryMuscles.some(
          (m) =>
            MUSCLE_LABELS[m].ar.toLowerCase().includes(q) ||
            MUSCLE_LABELS[m].en.toLowerCase().includes(q)
        )
      );
    });
  }, [pickerCategory, pickerSearch]);

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const unreadSubsCount = submissions.filter((s) => (s.payload.status || 'new') === 'new').length;

  // ============================================================================
  // SELECTED CLIENT MANAGEMENT VIEW
  // ============================================================================
  if (selectedClient) {
    return (
      <div className="space-y-4 animate-fade-up">
        {/* Top Back + Client Header + Pause/Reactivate */}
        <div className="card-surface rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSelectedClientId(null)}
              className="px-3 py-1.5 rounded-xl bg-[#09090B] border border-[#26262C] hover:border-[#991B1B] text-xs font-bold text-white flex items-center gap-1.5"
            >
              <BackIcon className="w-3.5 h-3.5" />
              {t('clientsListTitle')}
            </button>

            <button
              type="button"
              disabled={busyProfileId === selectedClient.id}
              onClick={() => void handleTogglePause(selectedClient)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition-colors ${
                selectedClient.is_active
                  ? 'bg-[#1C1214] border-[#991B1B] text-[#FCA5A5] hover:bg-[#991B1B] hover:text-white'
                  : 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500'
              }`}
            >
              {selectedClient.is_active ? (
                <>
                  <PauseCircle className="w-3.5 h-3.5" />
                  {t('pauseClientBtn')}
                </>
              ) : (
                <>
                  <PlayCircle className="w-3.5 h-3.5" />
                  {t('reactivateClientBtn')}
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold text-white truncate">
                  {selectedClient.full_name || selectedClient.email}
                </h1>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    selectedClient.is_active
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                      : 'bg-[#991B1B]/30 text-[#FCA5A5] border border-[#991B1B]'
                  }`}
                >
                  {selectedClient.is_active ? t('statusActive') : t('statusPaused')}
                </span>
              </div>
              <p className="text-xs text-[#D4D4D8] truncate mt-0.5" dir="ltr">
                {selectedClient.email}
              </p>
            </div>
          </div>
        </div>

        {/* 1. CUSTOM DAILY CALORIE & WATER TARGETS */}
        <form onSubmit={(e) => void handleSaveTargets(e)} className="card-surface rounded-2xl p-4 space-y-4">
          <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#DC2626]" />
            {t('targetsSectionTitle')}
          </h2>

          {/* Daily Calorie Target */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#D4D4D8]">
              {t('calorieTargetLabel')}
            </label>
            <input
              type="number"
              min={800}
              max={8000}
              step={50}
              value={editCalories}
              onChange={(e) => setEditCalories(Number(e.target.value) || 2000)}
              className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-3.5 py-2.5 text-base font-extrabold text-white tabular-nums focus:border-[#991B1B] focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {CALORIE_PRESETS.map((cal) => (
                <button
                  key={cal}
                  type="button"
                  onClick={() => setEditCalories(cal)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border tabular-nums ${
                    editCalories === cal
                      ? 'bg-[#991B1B] text-white border-[#991B1B]'
                      : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C]'
                  }`}
                >
                  {cal} {t('kcal')}
                </button>
              ))}
            </div>
          </div>

          {/* Daily Water Target (default 2000 ml / 2.0 L) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#D4D4D8] flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-sky-400" />
                {t('waterTargetLabel')}
              </label>
              <span className="text-xs font-extrabold text-sky-300 tabular-nums">
                {formatWaterLiters(editWaterMl)} {t('liters')}
              </span>
            </div>
            <input
              type="number"
              min={500}
              max={10000}
              step={250}
              value={editWaterMl}
              onChange={(e) => setEditWaterMl(Number(e.target.value) || 2000)}
              className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-3.5 py-2.5 text-base font-extrabold text-white tabular-nums focus:border-[#991B1B] focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {WATER_PRESETS_ML.map((ml) => (
                <button
                  key={ml}
                  type="button"
                  onClick={() => setEditWaterMl(ml)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border tabular-nums ${
                    editWaterMl === ml
                      ? 'bg-[#991B1B] text-white border-[#991B1B]'
                      : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C]'
                  }`}
                >
                  {formatWaterLiters(ml)} {t('liters')}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingTargets}
            className="w-full btn-primary py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {savingTargets ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {t('saveTargetsBtn')}
          </button>
        </form>

        {/* 1.5. 7-DAY WEEKLY PLANNER (Coach/Admin Editable: Rest Day, Meals, Training) */}
        <WeeklyPlannerWidget clientId={selectedClient.id} canEdit={true} />

        {/* 2. ASSIGN EXERCISES (Default 3 Sets — No Videos) */}
        <div className="card-surface rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-[#DC2626]" />
              {t('assignedWorkoutsSection')} ({clientWorkouts.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setPickerSearch('');
                setAssignSets(3);
                setAssignReps('10-12');
                setAssignNotes('');
                setShowAssignModal(true);
              }}
              className="btn-primary px-3 py-1.5 rounded-xl text-xs flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('assignExerciseBtn')}
            </button>
          </div>

          {detailLoading ? (
            <div className="py-6 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#DC2626]" />
            </div>
          ) : clientWorkouts.length === 0 ? (
            <p className="text-xs text-zinc-400 bg-[#09090B] border border-[#26262C] rounded-xl p-4 text-center">
              {t('noAssignedWorkouts')}
            </p>
          ) : (
            <div className="space-y-2">
              {clientWorkouts.map((w) => {
                const ex = EXERCISE_BY_ID[w.exercise_id];
                if (!ex) return null;
                return (
                  <div
                    key={w.id}
                    className="rounded-xl bg-[#09090B] border border-[#26262C] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-white truncate">
                        {ex.name[language]}
                      </p>
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {ex.primaryMuscles.map((m) => (
                          <span
                            key={m}
                            className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#991B1B] text-white"
                          >
                            {MUSCLE_LABELS[m][language]}
                          </span>
                        ))}
                        <span className="text-[10px] text-[#D4D4D8] tabular-nums">
                          • {w.reps} {t('reps')}
                        </span>
                      </div>
                      {w.notes && (
                        <p className="text-[10px] text-[#FCA5A5] mt-1 truncate">{w.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center gap-1 rounded-lg bg-[#141417] border border-[#26262C] px-1.5 py-1">
                        <input
                          type="number"
                          min={1}
                          max={15}
                          value={w.sets}
                          onChange={(e) =>
                            void handleUpdateWorkoutSets(w, Number(e.target.value) || 3)
                          }
                          className="w-9 bg-transparent text-center text-xs font-extrabold text-white tabular-nums focus:outline-none"
                          aria-label={t('sets')}
                        />
                        <span className="text-[10px] text-[#D4D4D8]">{t('sets')}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteWorkout(w.id)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10"
                        aria-label={t('delete')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. CLIENT DAILY LOGS HISTORY (Calories, Water & Workout Check-Ins) */}
        <div className="card-surface rounded-2xl p-4 space-y-3">
          <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#DC2626]" />
            {t('dailyLogsHistorySection')}
          </h2>

          {clientLogsHistory.length === 0 ? (
            <p className="text-xs text-zinc-400 bg-[#09090B] border border-[#26262C] rounded-xl p-4 text-center">
              {t('noLogsYet')}
            </p>
          ) : (
            <div className="space-y-2.5">
              {clientLogsHistory.map((log) => {
                const setsChecked = Object.values(log.workout_progress || {}).reduce(
                  (sum, arr) => sum + (Array.isArray(arr) ? arr.filter(Boolean).length : 0),
                  0
                );
                return (
                  <div
                    key={log.log_date}
                    className="rounded-xl bg-[#09090B] border border-[#26262C] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-white">
                        {formatLocalDateHeading(log.log_date, language)}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-400">{log.log_date}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                      <div className="rounded-lg bg-[#141417] border border-[#26262C] p-2">
                        <p className="text-[9.5px] text-[#D4D4D8]">{t('kcal')}</p>
                        <p className="text-xs font-extrabold text-white">{log.calories_consumed}</p>
                      </div>
                      <div className="rounded-lg bg-[#141417] border border-[#26262C] p-2">
                        <p className="text-[9.5px] text-[#D4D4D8]">{t('liters')}</p>
                        <p className="text-xs font-extrabold text-sky-300">
                          {formatWaterLiters(log.water_ml)} {t('liters')}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#141417] border border-[#26262C] p-2">
                        <p className="text-[9.5px] text-[#D4D4D8]">{t('completedSets')}</p>
                        <p className="text-xs font-extrabold text-[#FCA5A5]">{setsChecked}</p>
                      </div>
                    </div>

                    {log.food_entries.length > 0 && (
                      <div className="pt-1 flex flex-wrap gap-1">
                        {log.food_entries.slice(0, 5).map((f) => (
                          <span
                            key={f.id}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-[#141417] border border-[#26262C] text-[#D4D4D8]"
                          >
                            {f.name} ({f.calories})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ASSIGN EXERCISE MODAL (With Red Working-Muscle Highlighting — No Videos) */}
        {showAssignModal &&
          createPortal(
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
              <div className="w-full max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#141417] border border-[#26262C] overflow-hidden animate-fade-up">
                <div className="p-4 border-b border-[#26262C] flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-white">{t('assignExerciseBtn')}</h3>
                  <button
                    type="button"
                    onClick={() => setShowAssignModal(false)}
                    className="p-1.5 rounded-xl bg-[#1C1C21] border border-[#26262C] text-[#D4D4D8] hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 overflow-y-auto space-y-3 flex-1">
                  {/* Live Red Muscle Highlight Preview of Selected Exercise */}
                  <div className="rounded-2xl bg-[#09090B] border border-[#26262C] p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-white">
                        {pickedExercise.name[language]}
                      </p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#991B1B] text-white">
                        {CATEGORY_BY_ID[pickedExercise.category][language]}
                      </span>
                    </div>
                    <MuscleAnatomySVG
                      primaryMuscles={pickedExercise.primaryMuscles}
                      secondaryMuscles={pickedExercise.secondaryMuscles}
                      compact
                    />
                  </div>

                  {/* Sets (default 3) / Reps / Notes */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-[#D4D4D8] mb-1">
                        {t('sets')} (default 3)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={15}
                        value={assignSets}
                        onChange={(e) => setAssignSets(Number(e.target.value) || 3)}
                        className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-3 py-2 text-xs font-extrabold text-white text-center tabular-nums focus:border-[#991B1B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#D4D4D8] mb-1">{t('reps')}</label>
                      <input
                        type="text"
                        value={assignReps}
                        onChange={(e) => setAssignReps(e.target.value)}
                        className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-3 py-2 text-xs font-extrabold text-white text-center focus:border-[#991B1B] focus:outline-none"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    value={assignNotes}
                    onChange={(e) => setAssignNotes(e.target.value)}
                    placeholder={t('exerciseNotesPlaceholder')}
                    className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-3 py-2 text-xs text-white focus:border-[#991B1B] focus:outline-none"
                  />

                  <button
                    type="button"
                    disabled={assigning}
                    onClick={() => void handleAssignExercise()}
                    className="w-full btn-primary py-3 rounded-xl text-xs flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {assigning ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    {t('assignExerciseBtn')}: {pickedExercise.name[language]}
                  </button>

                  {/* Search & Category Filter */}
                  <div className="pt-2 border-t border-[#26262C] space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3" />
                      <input
                        type="text"
                        value={pickerSearch}
                        onChange={(e) => setPickerSearch(e.target.value)}
                        placeholder={t('searchExercisesPlaceholder')}
                        className="w-full rounded-xl bg-[#09090B] border border-[#26262C] ps-9 pe-3 py-2 text-xs text-white focus:border-[#991B1B] focus:outline-none"
                      />
                    </div>

                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      <button
                        type="button"
                        onClick={() => setPickerCategory('all')}
                        className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          pickerCategory === 'all'
                            ? 'bg-[#991B1B] text-white border-[#991B1B]'
                            : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C]'
                        }`}
                      >
                        {t('allCategories')}
                      </button>
                      {EXERCISE_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setPickerCategory(cat.id)}
                          className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            pickerCategory === cat.id
                              ? 'bg-[#991B1B] text-white border-[#991B1B]'
                              : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C]'
                          }`}
                        >
                          {cat[language]}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1.5 max-h-56 overflow-y-auto">
                      {filteredPickerExercises.map((ex) => {
                        const isPicked = pickedExercise.id === ex.id;
                        return (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => {
                              setPickedExercise(ex);
                              setAssignSets(ex.defaultSets);
                              setAssignReps(ex.defaultReps);
                            }}
                            className={`w-full rounded-xl p-2.5 border text-start flex items-center justify-between gap-2 ${
                              isPicked
                                ? 'bg-[#1C1214] border-[#991B1B]'
                                : 'bg-[#09090B] border-[#26262C] hover:border-zinc-600'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {ex.name[language]}
                              </p>
                              <p className="text-[10px] text-[#D4D4D8]">
                                {ex.primaryMuscles.map((m) => MUSCLE_LABELS[m][language]).join(' • ')}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold text-[#FCA5A5] shrink-0">
                              {ex.defaultSets}×{ex.defaultReps}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }

  // ============================================================================
  // MAIN COACH / ADMIN DASHBOARD ROSTER VIEW
  // ============================================================================
  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header & Section Tabs */}
      <div className="card-surface rounded-2xl p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#DC2626]" />
              {isAdmin ? t('adminDashboardTitle') : t('coachDashboardTitle')}
            </h1>
            <p className="text-xs text-[#D4D4D8] mt-0.5 tabular-nums">
              {clients.length} {t('clientsListTitle')} •{' '}
              {clients.filter((c) => c.is_active).length} {t('statusActive')} •{' '}
              {clients.filter((c) => !c.is_active).length} {t('statusPaused')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-[#09090B] border border-[#26262C] hover:border-[#991B1B] text-xs font-bold text-white flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#DC2626] ${loading ? 'animate-spin' : ''}`} />
            {t('refreshData')}
          </button>
        </div>

        <div className={`grid gap-1.5 ${isAdmin ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <button
            type="button"
            onClick={() => setSection('clients')}
            className={`py-2 px-2 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 ${
              section === 'clients'
                ? 'bg-[#991B1B] text-white border-[#991B1B]'
                : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>
              {t('allUsersTab')} ({clients.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSection('submissions')}
            className={`py-2 px-2 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 ${
              section === 'submissions'
                ? 'bg-[#991B1B] text-white border-[#991B1B]'
                : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C]'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>
              {t('submissionsTab')} ({unreadSubsCount > 0 ? unreadSubsCount : submissions.length})
            </span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setSection('staff')}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1.5 ${
                section === 'staff'
                  ? 'bg-[#991B1B] text-white border-[#991B1B]'
                  : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>
                {t('staffUsersTab')} ({staffProfiles.length})
              </span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl bg-[#1C1214] border border-[#991B1B] p-4 flex items-start gap-2.5 text-xs text-[#FCA5A5]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
          <div>
            <p className="font-bold">{errorMsg}</p>
            <p className="text-[#D4D4D8] mt-1">{t('supabaseSetupNotice')}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card-surface rounded-2xl p-10 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#DC2626]" />
        </div>
      ) : section === 'clients' ? (
        clients.length === 0 ? (
          <div className="card-surface rounded-2xl p-8 text-center text-xs text-[#D4D4D8]">
            {t('noClientsYet')}
          </div>
        ) : (
          <div className="space-y-2.5">
            {clients.map((client) => {
              const target = targetsMap[client.id] || defaultTargetsForClient(client.id);
              const log = todayLogsMap[client.id];
              const cals = log?.calories_consumed || 0;
              const water = log?.water_ml || 0;
              const setsDone = Object.values(log?.workout_progress || {}).reduce(
                (sum, arr) => sum + (Array.isArray(arr) ? arr.filter(Boolean).length : 0),
                0
              );

              return (
                <div
                  key={client.id}
                  onClick={() => setSelectedClientId(client.id)}
                  className={`card-surface rounded-2xl p-4 space-y-3 cursor-pointer transition-all hover:border-[#991B1B] ${
                    !client.is_active ? 'opacity-80 border-[#991B1B]/50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-extrabold text-white truncate">
                          {client.full_name || client.email}
                        </h2>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            client.is_active
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                              : 'bg-[#991B1B]/30 text-[#FCA5A5] border border-[#991B1B]'
                          }`}
                        >
                          {client.is_active ? t('statusActive') : t('statusPaused')}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#D4D4D8] truncate mt-0.5" dir="ltr">
                        {client.email}
                      </p>
                    </div>

                    {/* One-tap Pause / Reactivate button */}
                    <button
                      type="button"
                      disabled={busyProfileId === client.id}
                      onClick={(e) => void handleTogglePause(client, e)}
                      className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border flex items-center gap-1 transition-colors ${
                        client.is_active
                          ? 'bg-[#1C1214] border-[#991B1B] text-[#FCA5A5] hover:bg-[#991B1B] hover:text-white'
                          : 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500'
                      }`}
                    >
                      {client.is_active ? (
                        <>
                          <PauseCircle className="w-3.5 h-3.5" />
                          {t('pauseClientBtn')}
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5" />
                          {t('reactivateClientBtn')}
                        </>
                      )}
                    </button>
                  </div>

                  {/* Today's Live Snapshot */}
                  <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                    <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2">
                      <p className="text-[9.5px] text-[#D4D4D8]">{t('kcal')}</p>
                      <p className="text-xs font-extrabold text-white">
                        {cals} / {target.daily_calories}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2">
                      <p className="text-[9.5px] text-[#D4D4D8]">{t('liters')}</p>
                      <p className="text-xs font-extrabold text-sky-300">
                        {formatWaterLiters(water)} / {formatWaterLiters(target.daily_water_ml)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2">
                      <p className="text-[9.5px] text-[#D4D4D8]">{t('completedSets')}</p>
                      <p className="text-xs font-extrabold text-[#FCA5A5]">{setsDone}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : section === 'submissions' ? (
        submissions.length === 0 ? (
          <div className="card-surface rounded-2xl p-8 text-center text-xs text-[#D4D4D8]">
            {t('noSubmissionsYet')}
          </div>
        ) : (
          <div className="space-y-3">
            {submissions.map((sub) => {
              const status = sub.payload.status || 'new';
              const est = sub.payload.estimate;
              return (
                <div key={sub.id} className="card-surface rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-extrabold text-white">
                          {sub.payload.clientName}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full bg-[#991B1B]/25 border border-[#991B1B]/60 text-[10px] font-bold text-[#FCA5A5]">
                          {SUBMISSION_STATUS_LABELS[status][language]}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#D4D4D8] mt-0.5 tabular-nums">
                        {GOAL_LABELS[sub.payload.input.goal][language]} •{' '}
                        {sub.created_at.slice(0, 10)}
                      </p>
                    </div>
                    <Scale className="w-4 h-4 text-[#DC2626] shrink-0" />
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center tabular-nums">
                    <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2">
                      <p className="text-[9.5px] text-[#D4D4D8]">BF%</p>
                      <p className="text-xs font-extrabold text-white">{est.bodyFatPct}%</p>
                    </div>
                    <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2">
                      <p className="text-[9.5px] text-[#D4D4D8]">SMM</p>
                      <p className="text-xs font-extrabold text-white">
                        {est.skeletalMuscleMassKg}kg
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2">
                      <p className="text-[9.5px] text-[#D4D4D8]">LBM</p>
                      <p className="text-xs font-extrabold text-white">{est.leanBodyMassKg}kg</p>
                    </div>
                    <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2">
                      <p className="text-[9.5px] text-[#D4D4D8]">BMI</p>
                      <p className="text-xs font-extrabold text-white">{est.bmi}</p>
                    </div>
                    <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2">
                      <p className="text-[9.5px] text-[#D4D4D8]">Visceral</p>
                      <p className="text-xs font-extrabold text-[#FCA5A5]">
                        {est.visceralFatLevel}/12
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2">
                      <p className="text-[9.5px] text-[#D4D4D8]">{t('kcal')}</p>
                      <p className="text-xs font-extrabold text-white">{est.calories}</p>
                    </div>
                  </div>

                  {sub.payload.notes && (
                    <p className="text-xs text-[#D4D4D8] bg-[#09090B] border border-[#26262C] rounded-xl p-2.5">
                      {sub.payload.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleApplySubmissionCalories(sub)}
                      className="btn-primary px-3 py-1.5 rounded-xl text-[11px] flex items-center gap-1"
                    >
                      <Flame className="w-3.5 h-3.5" />
                      {language === 'ar'
                        ? `تعيين ${est.calories} سعرة للمتدرب`
                        : `Set ${est.calories} kcal Target`}
                    </button>
                    {status !== 'reviewed' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await updateSubmissionStatus(sub, 'reviewed');
                          setSubmissions((prev) =>
                            prev.map((s) => (s.id === sub.id ? updated : s))
                          );
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#09090B] border border-[#26262C] text-[11px] font-bold text-[#D4D4D8] hover:text-white flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {t('markReviewed')}
                      </button>
                    )}
                    {status !== 'replied' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await updateSubmissionStatus(sub, 'replied');
                          setSubmissions((prev) =>
                            prev.map((s) => (s.id === sub.id ? updated : s))
                          );
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#09090B] border border-[#26262C] text-[11px] font-bold text-[#D4D4D8] hover:text-white flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                        {t('markReplied')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* ADMIN-ONLY STAFF & ROLE MANAGEMENT SECTION */
        <div className="space-y-2.5">
          {profiles.map((p) => (
            <div
              key={p.id}
              className="card-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white truncate">
                  {p.full_name || p.email}
                </p>
                <p className="text-xs text-[#D4D4D8] truncate" dir="ltr">
                  {p.email}
                </p>
              </div>
              <select
                value={p.role}
                disabled={busyProfileId === p.id}
                onChange={(e) => void handleRoleChange(p, e.target.value as AuthRole)}
                className="rounded-xl bg-[#09090B] border border-[#26262C] px-3 py-2 text-xs font-bold text-white focus:border-[#991B1B] focus:outline-none"
                aria-label={t('changeRoleLabel')}
              >
                <option value="client" className="bg-[#141417]">
                  {t('roleClient')} (client)
                </option>
                <option value="coach" className="bg-[#141417]">
                  {t('roleCoach')} (coach)
                </option>
                <option value="admin" className="bg-[#141417]">
                  {t('roleAdmin')} (admin)
                </option>
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
