import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import React, { useState } from 'react';
import { BRAND_CONFIG } from '../../config/brand';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

export const AuthScreen: React.FC = () => {
  const { language, toggleLanguage, t } = useApp();
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email.trim() || !password) return;
    if (mode === 'signup' && password.length < 6) {
      setErrorMsg(
        language === 'ar'
          ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (res.error) setErrorMsg(res.error);
      } else {
        const res = await signUp({
          email,
          password,
          fullName: fullName.trim() || email.split('@')[0],
        });
        if (res.error) {
          setErrorMsg(res.error);
        } else if (res.needsEmailConfirmation) {
          setSuccessMsg(t('confirmEmailNotice'));
          setMode('signin');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#09090B] text-white flex flex-col justify-between px-4 py-6">
      {/* Top Language Toggle */}
      <div className="w-full max-w-md mx-auto flex items-center justify-between">
        <span dir="ltr" className="text-[11px] font-bold text-[#D4D4D8] tracking-wide">
          {BRAND_CONFIG.socialHandle}
        </span>
        <button
          type="button"
          onClick={toggleLanguage}
          className="px-3 py-1.5 rounded-xl bg-[#141417] border border-[#26262C] hover:border-[#991B1B] text-xs font-extrabold text-white flex items-center gap-1.5 transition-colors"
          aria-label="Toggle language"
        >
          <Globe className="w-3.5 h-3.5 text-[#DC2626]" />
          <span>{t('switchLang')}</span>
        </button>
      </div>

      {/* Main Auth Card */}
      <div className="w-full max-w-md mx-auto my-6 space-y-5 animate-fade-up">
        <div className="text-center space-y-2.5">
          <img
            src={BRAND_CONFIG.logoPath}
            alt={BRAND_CONFIG.appName[language]}
            className="w-20 h-20 rounded-2xl mx-auto object-cover border-2 border-[#991B1B]/70 shadow-2xl bg-[#09090B]"
          />
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              {BRAND_CONFIG.appName[language]}
            </h1>
            <p className="text-xs text-[#D4D4D8] mt-1">{t('authSubtitle')}</p>
          </div>
        </div>

        <div className="card-surface rounded-3xl p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#09090B] border border-[#26262C]">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold transition-all ${
                mode === 'signin'
                  ? 'bg-[#991B1B] text-white'
                  : 'text-[#D4D4D8] hover:text-white'
              }`}
            >
              {t('signInTab')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold transition-all ${
                mode === 'signup'
                  ? 'bg-[#991B1B] text-white'
                  : 'text-[#D4D4D8] hover:text-white'
              }`}
            >
              {t('signUpTab')}
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-[#1C1214] border border-[#991B1B] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#FCA5A5]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/40 px-3.5 py-2.5 flex items-start gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1.5">
                  {t('fullName')}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={language === 'ar' ? 'الاسم بالكامل' : 'Full name'}
                    className="w-full rounded-xl bg-[#09090B] border border-[#26262C] ps-10 pe-3.5 py-3 text-sm font-semibold text-white focus:border-[#991B1B] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1.5">
                {t('emailLabel')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="email"
                  required
                  dir="ltr"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-10 py-3 text-sm font-semibold text-white focus:border-[#991B1B] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1.5">
                {t('passwordLabel')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  dir="ltr"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-10 py-3 text-sm font-semibold text-white focus:border-[#991B1B] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 -translate-y-1/2 end-3 text-zinc-400 hover:text-white"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-primary py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{mode === 'signin' ? t('signingIn') : t('creatingAccount')}</span>
                </>
              ) : (
                <span>{mode === 'signin' ? t('signInBtn') : t('signUpBtn')}</span>
              )}
            </button>
          </form>

          {mode === 'signup' && (
            <div className="rounded-xl bg-[#09090B] border border-[#26262C] px-3 py-2 flex items-center gap-2 text-[11px] text-[#D4D4D8]">
              <ShieldCheck className="w-4 h-4 text-[#DC2626] shrink-0" />
              <span>{t('autoClientRoleNote')}</span>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-[11px] text-zinc-500">
        {BRAND_CONFIG.appName[language]} • {BRAND_CONFIG.tagline[language]}
      </p>
    </div>
  );
};
