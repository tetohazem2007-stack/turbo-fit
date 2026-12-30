import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { applyBrandTheme, BRAND_CONFIG } from '../config/brand';
import { getTranslation, type TranslationKey } from '../i18n/translations';
import {
  createEmptyDailyLog,
  defaultTargetsForClient,
  fetchAssignedWorkouts,
  fetchClientTargets,
  fetchDailyLog,
  insertSubmission,
  upsertDailyLog,
} from '../services/supabase';
import type {
  AssignedWorkout,
  ClientTargets,
  CoachSubmissionPayload,
  DailyLog,
  FoodLogEntry,
  Language,
} from '../types';
import { getLocalDateKey } from '../utils/date';
import { useAuth } from './AuthContext';

export type AppTab = 'today' | 'workouts' | 'library' | 'inbody' | 'coach';

const LANG_STORAGE_KEY = 'turbo_fit:lang:v3';

interface AppContextValue {
  language: Language;
  isRtl: boolean;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;

  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;

  /** Local YYYY-MM-DD date string — auto-rolls at 12:00 AM local time */
  todayKey: string;

  // Logged-in user's personal client data (from Supabase)
  myTargets: ClientTargets;
  myWorkouts: AssignedWorkout[];
  todayLog: DailyLog;
  dataLoading: boolean;
  refreshMyData: () => Promise<void>;

  // Daily Calorie, Water & 3-Set Workout Logging
  addFoodLog: (entry: Omit<FoodLogEntry, 'id' | 'loggedAt'>) => Promise<void>;
  removeFoodLog: (entryId: string) => Promise<void>;
  addWaterMl: (deltaMl: number) => Promise<void>;
  undoLastWater: () => Promise<void>;
  resetWaterToday: () => Promise<void>;
  toggleWorkoutSet: (assignedWorkoutId: string, setIndex: number, totalSets: number) => Promise<void>;

  // InBody submission to Supabase
  submitInBodyToCoach: (payload: CoachSubmissionPayload) => Promise<boolean>;

  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, canAccessCoachDashboard, isPaused } = useAuth();

  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ar' || saved === 'en') return saved;
    } catch {
      // ignore
    }
    return 'ar';
  });

  const [activeTab, setActiveTabState] = useState<AppTab>('today');
  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());
  const [myTargets, setMyTargets] = useState<ClientTargets>(() =>
    defaultTargetsForClient(user?.id || '')
  );
  const [myWorkouts, setMyWorkouts] = useState<AssignedWorkout[]>([]);
  const [todayLog, setTodayLog] = useState<DailyLog>(() =>
    createEmptyDailyLog(user?.id || '', getLocalDateKey())
  );
  const [dataLoading, setDataLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Apply Turbo Fit CSS custom properties
  useEffect(() => {
    applyBrandTheme(BRAND_CONFIG);
  }, []);

  // Sync HTML dir/lang/title
  useEffect(() => {
    const html = document.documentElement;
    html.lang = language;
    html.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = `${BRAND_CONFIG.appName[language]} | ${BRAND_CONFIG.tagline[language]}`;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // ignore
    }
  }, [language]);

  // Auto-rollover at 12:00 AM local time even if the PWA stays open overnight
  useEffect(() => {
    const checkDate = () => {
      const nowKey = getLocalDateKey();
      setTodayKey((prev) => (prev !== nowKey ? nowKey : prev));
    };
    const interval = window.setInterval(checkDate, 30_000);
    window.addEventListener('focus', checkDate);
    document.addEventListener('visibilitychange', checkDate);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', checkDate);
      document.removeEventListener('visibilitychange', checkDate);
    };
  }, []);

  // Default coaches/admins to Coach Dashboard; strictly prevent clients from opening 'coach' tab
  useEffect(() => {
    if (!profile) return;
    if (profile.role === 'coach' || profile.role === 'admin') {
      setActiveTabState('coach');
    } else {
      setActiveTabState((prev) => (prev === 'coach' ? 'today' : prev));
    }
  }, [profile?.id, profile?.role]);

  const setActiveTab = useCallback(
    (tab: AppTab) => {
      if (tab === 'coach' && !canAccessCoachDashboard) {
        setActiveTabState('today');
        return;
      }
      setActiveTabState(tab);
    },
    [canAccessCoachDashboard]
  );

  // Load authenticated user's Supabase targets, assigned workouts, and today's daily log
  const refreshMyData = useCallback(async () => {
    if (!user || isPaused) return;
    setDataLoading(true);
    try {
      const [targets, workouts, log] = await Promise.all([
        fetchClientTargets(user.id),
        fetchAssignedWorkouts(user.id),
        fetchDailyLog(user.id, todayKey),
      ]);
      setMyTargets(targets);
      setMyWorkouts(workouts);
      setTodayLog(log);
    } catch (err) {
      console.warn('Error loading client Supabase data:', err);
      setMyTargets(defaultTargetsForClient(user.id));
      setTodayLog(createEmptyDailyLog(user.id, todayKey));
    } finally {
      setDataLoading(false);
    }
  }, [user, isPaused, todayKey]);

  useEffect(() => {
    if (user && !isPaused) {
      void refreshMyData();
    }
  }, [user, isPaused, todayKey, refreshMyData]);

  const persistDailyLog = useCallback(
    async (nextLog: DailyLog) => {
      setTodayLog(nextLog);
      if (!user) return;
      try {
        const saved = await upsertDailyLog(nextLog);
        setTodayLog(saved);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Save failed';
        showToast(msg);
      }
    },
    [user, showToast]
  );

  const addFoodLog = useCallback(
    async (entry: Omit<FoodLogEntry, 'id' | 'loggedAt'>) => {
      if (!user) return;
      const newEntry: FoodLogEntry = {
        ...entry,
        id: `food-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        loggedAt: new Date().toISOString(),
      };
      const nextEntries = [newEntry, ...todayLog.food_entries];
      const totalCals = nextEntries.reduce((sum, item) => sum + Math.max(0, item.calories), 0);
      await persistDailyLog({
        ...todayLog,
        client_id: user.id,
        log_date: todayKey,
        food_entries: nextEntries,
        calories_consumed: totalCals,
      });
    },
    [user, todayKey, todayLog, persistDailyLog]
  );

  const removeFoodLog = useCallback(
    async (entryId: string) => {
      if (!user) return;
      const nextEntries = todayLog.food_entries.filter((f) => f.id !== entryId);
      const totalCals = nextEntries.reduce((sum, item) => sum + Math.max(0, item.calories), 0);
      await persistDailyLog({
        ...todayLog,
        client_id: user.id,
        log_date: todayKey,
        food_entries: nextEntries,
        calories_consumed: totalCals,
      });
    },
    [user, todayKey, todayLog, persistDailyLog]
  );

  const addWaterMl = useCallback(
    async (deltaMl: number) => {
      if (!user || deltaMl <= 0) return;
      await persistDailyLog({
        ...todayLog,
        client_id: user.id,
        log_date: todayKey,
        water_ml: todayLog.water_ml + deltaMl,
        water_history: [...todayLog.water_history, deltaMl],
      });
    },
    [user, todayKey, todayLog, persistDailyLog]
  );

  const undoLastWater = useCallback(async () => {
    if (!user || todayLog.water_history.length === 0) return;
    const lastAmount = todayLog.water_history[todayLog.water_history.length - 1];
    const nextHistory = todayLog.water_history.slice(0, -1);
    await persistDailyLog({
      ...todayLog,
      client_id: user.id,
      log_date: todayKey,
      water_ml: Math.max(0, todayLog.water_ml - lastAmount),
      water_history: nextHistory,
    });
  }, [user, todayKey, todayLog, persistDailyLog]);

  const resetWaterToday = useCallback(async () => {
    if (!user) return;
    await persistDailyLog({
      ...todayLog,
      client_id: user.id,
      log_date: todayKey,
      water_ml: 0,
      water_history: [],
    });
  }, [user, todayKey, todayLog, persistDailyLog]);

  const toggleWorkoutSet = useCallback(
    async (assignedWorkoutId: string, setIndex: number, totalSets: number) => {
      if (!user) return;
      const existing = todayLog.workout_progress[assignedWorkoutId] || [];
      const nextSets = Array.from({ length: totalSets }, (_, idx) => Boolean(existing[idx]));
      nextSets[setIndex] = !nextSets[setIndex];

      await persistDailyLog({
        ...todayLog,
        client_id: user.id,
        log_date: todayKey,
        workout_progress: {
          ...todayLog.workout_progress,
          [assignedWorkoutId]: nextSets,
        },
      });
    },
    [user, todayKey, todayLog, persistDailyLog]
  );

  const submitInBodyToCoach = useCallback(
    async (payload: CoachSubmissionPayload): Promise<boolean> => {
      if (!user) return false;
      try {
        await insertSubmission({
          clientId: user.id,
          coachId: profile?.coach_id || null,
          payload,
        });
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Submission failed';
        showToast(msg);
        return false;
      }
    },
    [user, profile?.coach_id, showToast]
  );

  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const t = useCallback((key: TranslationKey) => getTranslation(language, key), [language]);

  return (
    <AppContext.Provider
      value={{
        language,
        isRtl: language === 'ar',
        toggleLanguage,
        t,
        activeTab,
        setActiveTab,
        todayKey,
        myTargets,
        myWorkouts,
        todayLog,
        dataLoading,
        refreshMyData,
        addFoodLog,
        removeFoodLog,
        addWaterMl,
        undoLastWater,
        resetWaterToday,
        toggleWorkoutSet,
        submitInBodyToCoach,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
