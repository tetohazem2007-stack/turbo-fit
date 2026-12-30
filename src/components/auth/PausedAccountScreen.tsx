import { Globe, LogOut, MessageCircle, PauseCircle, RefreshCw } from 'lucide-react';
import React, { useState } from 'react';
import { BRAND_CONFIG } from '../../config/brand';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { buildPausedAccountWhatsappUrl } from '../../utils/whatsapp';

export const PausedAccountScreen: React.FC = () => {
  const { language, toggleLanguage, t } = useApp();
  const { profile, signOut, refreshProfile } = useAuth();
  const [checking, setChecking] = useState(false);

  const waUrl = buildPausedAccountWhatsappUrl(profile?.email || '', language);

  const handleRefresh = async () => {
    setChecking(true);
    try {
      await refreshProfile();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#09090B] text-white flex flex-col justify-between px-4 py-6">
      <div className="w-full max-w-md mx-auto flex items-center justify-between">
        <span dir="ltr" className="text-[11px] font-bold text-[#D4D4D8]">
          {BRAND_CONFIG.socialHandle}
        </span>
        <button
          type="button"
          onClick={toggleLanguage}
          className="px-3 py-1.5 rounded-xl bg-[#141417] border border-[#26262C] hover:border-[#991B1B] text-xs font-extrabold text-white flex items-center gap-1.5"
        >
          <Globe className="w-3.5 h-3.5 text-[#DC2626]" />
          <span>{t('switchLang')}</span>
        </button>
      </div>

      <div className="w-full max-w-md mx-auto my-8 animate-fade-up">
        <div className="card-surface rounded-3xl p-6 text-center space-y-5">
          <div className="relative w-20 h-20 mx-auto">
            <img
              src={BRAND_CONFIG.logoPath}
              alt={BRAND_CONFIG.appName[language]}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-[#991B1B]/70 bg-[#09090B]"
            />
            <span className="absolute -bottom-2 -end-2 w-8 h-8 rounded-full bg-[#991B1B] border-2 border-[#141417] flex items-center justify-center text-white">
              <PauseCircle className="w-4 h-4" />
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-extrabold text-white">{t('pausedTitle')}</h1>
            <p className="text-sm text-[#D4D4D8] leading-relaxed">{t('pausedDescription')}</p>
            {profile?.email && (
              <p className="text-xs text-zinc-400 font-mono pt-1" dir="ltr">
                {profile.email}
              </p>
            )}
          </div>

          <div className="space-y-2.5 pt-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              {t('contactCoachWhatsapp')}
            </a>

            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={checking}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1C1C21] border border-[#26262C] hover:border-[#991B1B] text-xs font-bold text-white flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#DC2626] ${checking ? 'animate-spin' : ''}`} />
              {t('refreshStatus')}
            </button>

            <button
              type="button"
              onClick={() => void signOut()}
              className="w-full btn-primary py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              {t('signOutBtn')}
            </button>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-zinc-500">{BRAND_CONFIG.appName[language]}</p>
    </div>
  );
};
