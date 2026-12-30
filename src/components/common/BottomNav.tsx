import { BookOpen, Dumbbell, Flame, Scale, ShieldCheck } from 'lucide-react';
import React from 'react';
import { type AppTab, useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, t } = useApp();
  const { canAccessCoachDashboard } = useAuth();

  const items: {
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    ...(canAccessCoachDashboard
      ? [{ id: 'coach' as AppTab, label: t('navCoachDashboard'), icon: ShieldCheck }]
      : []),
    { id: 'today', label: t('navToday'), icon: Flame },
    { id: 'workouts', label: t('navWorkouts'), icon: Dumbbell },
    { id: 'library', label: t('navLibrary'), icon: BookOpen },
    { id: 'inbody', label: t('navInBody'), icon: Scale },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-40 bg-[#09090B]/95 backdrop-blur-lg border-t border-[#26262C] pb-safe"
    >
      <div
        className={`max-w-xl mx-auto grid px-1.5 pt-1.5 ${
          items.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-all ${
                active ? 'text-white' : 'text-zinc-500 hover:text-[#D4D4D8]'
              }`}
            >
              <div
                className={`px-3 py-1 rounded-full transition-colors ${
                  active ? 'bg-[#991B1B] text-white' : ''
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold leading-none truncate max-w-full px-0.5">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
