import { Download, Share, Smartphone, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { BRAND_CONFIG } from '../../config/brand';
import { useApp } from '../../context/AppContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWAInstallBanner: React.FC = () => {
  const { language, t } = useApp();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('pwa_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Boolean((window.navigator as any).standalone);
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIos(/iphone|ipad|ipod/.test(ua));

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem('pwa_banner_dismissed', '1');
    } catch {
      // ignore
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      handleDismiss();
    }
  };

  if (isStandalone || dismissed) return null;
  if (!deferredPrompt && !isIos) return null;

  return (
    <div className="mb-3 rounded-2xl bg-[#1C1214] border border-[#991B1B]/60 p-3 flex items-center justify-between gap-3 animate-fade-up">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-[#991B1B]/30 flex items-center justify-center text-[#FCA5A5] shrink-0">
          {isIos ? <Share className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-white truncate">
            {t('installTitle')} — {BRAND_CONFIG.appName[language]}
          </p>
          <p className="text-[11px] text-[#D4D4D8] leading-snug mt-0.5">
            {isIos ? t('installIosDesc') : t('installAndroidDesc')}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="btn-primary px-3 py-1.5 rounded-xl text-xs flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            {t('installNow')}
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          className="p-1.5 rounded-lg text-[#D4D4D8] hover:text-white"
          aria-label={t('dismiss')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
