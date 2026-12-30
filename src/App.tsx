import { AlertCircle, Loader2 } from 'lucide-react';
import { AuthScreen } from './components/auth/AuthScreen';
import { PausedAccountScreen } from './components/auth/PausedAccountScreen';
import { CoachDashboard } from './components/coach/CoachDashboard';
import { BottomNav } from './components/common/BottomNav';
import { Header } from './components/common/Header';
import { PWAInstallBanner } from './components/common/PWAInstallBanner';
import { InBodyCalculator } from './components/inbody/InBodyCalculator';
import { TodayTracker } from './components/today/TodayTracker';
import { ExerciseLibraryView } from './components/workout/ExerciseLibraryView';
import { MyWorkoutsView } from './components/workout/MyWorkoutsView';
import { BRAND_CONFIG } from './config/brand';
import { useApp } from './context/AppContext';
import { useAuth } from './context/AuthContext';

export function App() {
  const { session, loading, isPaused, canAccessCoachDashboard, profileError } = useAuth();
  const { activeTab, language, t, toast } = useApp();

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#09090B] text-white flex flex-col items-center justify-center gap-3 p-6">
        <img
          src={BRAND_CONFIG.logoPath}
          alt={BRAND_CONFIG.appName[language]}
          className="w-16 h-16 rounded-2xl object-cover border border-[#991B1B]/70"
        />
        <Loader2 className="w-5 h-5 animate-spin text-[#DC2626]" />
      </div>
    );
  }

  // Require real Supabase authentication
  if (!session) {
    return <AuthScreen />;
  }

  // Block suspended/paused clients (is_active === false)
  if (isPaused) {
    return <PausedAccountScreen />;
  }

  return (
    <div className="min-h-dvh bg-[#09090B] text-white flex flex-col">
      <Header />

      <main
        className={`flex-1 w-full mx-auto px-3.5 pt-3.5 pb-24 ${
          activeTab === 'coach' ? 'max-w-3xl' : 'max-w-lg'
        }`}
      >
        <PWAInstallBanner />

        {profileError && (
          <div className="mb-3 rounded-2xl bg-[#1C1214] border border-[#991B1B]/70 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#FCA5A5]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
            <div>
              <p className="font-bold">{t('supabaseSetupNotice')}</p>
              <p className="text-[11px] text-[#D4D4D8] mt-0.5">{profileError}</p>
            </div>
          </div>
        )}

        {activeTab === 'coach' && canAccessCoachDashboard && <CoachDashboard />}
        {activeTab === 'today' && <TodayTracker />}
        {activeTab === 'workouts' && <MyWorkoutsView />}
        {activeTab === 'library' && <ExerciseLibraryView />}
        {activeTab === 'inbody' && <InBodyCalculator />}
      </main>

      <BottomNav />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-4 py-2.5 rounded-2xl bg-[#1C1214] border border-[#991B1B] text-xs font-bold text-white shadow-2xl animate-fade-up text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
