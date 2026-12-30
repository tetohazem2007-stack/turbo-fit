import { Globe, LogOut } from 'lucide-react';
import React from 'react';
import { BRAND_CONFIG } from '../../config/brand';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

export const Header: React.FC = () => {
  const { language, toggleLanguage, t } = useApp();
  const { profile, signOut } = useAuth();

  const roleBadgeLabel =
    profile?.role === 'admin'
      ? t('roleAdmin')
      : profile?.role === 'coach'
      ? t('roleCoach')
      : t('roleClient');

  return (
    <header className="sticky top-0 z-30 bg-[#09090B]/95 backdrop-blur-md border-b border-[#26262C]">
      <div className="max-w-5xl mx-auto px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={BRAND_CONFIG.logoPath}
            alt={BRAND_CONFIG.appName[language]}
            className="w-9 h-9 rounded-xl shrink-0 object-cover border border-[#991B1B]/60 bg-[#09090B]"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-extrabold text-white truncate leading-tight">
                {BRAND_CONFIG.appName[language]}
              </p>
              <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#991B1B] text-[9.5px] font-extrabold text-white">
                {roleBadgeLabel}
              </span>
            </div>
            <p className="text-[10.5px] text-[#D4D4D8] truncate">
              {profile?.full_name || profile?.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleLanguage}
            className="px-2.5 py-1.5 rounded-xl bg-[#141417] border border-[#26262C] text-[11px] font-extrabold text-white hover:border-[#991B1B] flex items-center gap-1 transition-colors"
            aria-label="Toggle language"
          >
            <Globe className="w-3.5 h-3.5 text-[#DC2626]" />
            <span>{t('switchLang')}</span>
          </button>

          <button
            type="button"
            onClick={() => void signOut()}
            className="p-2 rounded-xl bg-[#141417] border border-[#26262C] text-[#D4D4D8] hover:text-white hover:border-[#991B1B] transition-colors"
            title={t('signOutBtn')}
            aria-label={t('signOutBtn')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
