import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Flame,
  Loader2,
  MessageCircle,
  Ruler,
  Scale,
  Send,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ACTIVITY_LABELS, GOAL_LABELS } from '../../i18n/translations';
import type { ActivityLevel, CoachSubmissionPayload, FitnessGoal, InBodyInput } from '../../types';
import { calculateInBodyEstimate } from '../../utils/inbodyCalculator';
import { clampOnCommit, parseOptionalNumeric, sanitizeNumericDraft } from '../../utils/numericInput';
import { buildCoachSubmissionWhatsappUrl } from '../../utils/whatsapp';

export const InBodyCalculator: React.FC = () => {
  const { language, t, submitInBodyToCoach, showToast } = useApp();
  const { user, profile } = useAuth();

  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [goal, setGoal] = useState<FitnessGoal>('cut');

  // Blank-first numeric drafts (never snap to 0 or default while typing/clearing)
  const [ageDraft, setAgeDraft] = useState('');
  const [heightDraft, setHeightDraft] = useState('');
  const [weightDraft, setWeightDraft] = useState('');
  const [neckDraft, setNeckDraft] = useState('');
  const [waistDraft, setWaistDraft] = useState('');
  const [hipDraft, setHipDraft] = useState('');

  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [justSent, setJustSent] = useState(false);

  const input: InBodyInput = useMemo(
    () => ({
      gender,
      age: clampOnCommit(ageDraft, { min: 14, max: 85, fallback: 26, integer: true }) ?? 26,
      heightCm:
        clampOnCommit(heightDraft, { min: 120, max: 230, fallback: 176, integer: true }) ?? 176,
      weightKg: clampOnCommit(weightDraft, { min: 30, max: 240, fallback: 80 }) ?? 80,
      activityLevel,
      goal,
      neckCm: parseOptionalNumeric(neckDraft),
      waistCm: parseOptionalNumeric(waistDraft),
      hipCm: gender === 'female' ? parseOptionalNumeric(hipDraft) : undefined,
    }),
    [gender, ageDraft, heightDraft, weightDraft, activityLevel, goal, neckDraft, waistDraft, hipDraft]
  );

  const estimate = useMemo(() => calculateInBodyEstimate(input), [input]);

  const commitDraft = (
    draft: string,
    setter: (v: string) => void,
    opts: { min?: number; max?: number; integer?: boolean }
  ) => {
    if (!draft.trim()) {
      setter('');
      return;
    }
    const clamped = clampOnCommit(draft, opts);
    setter(clamped !== undefined ? String(clamped) : '');
  };

  const clientDisplayName = profile?.full_name || profile?.email || 'Client';

  const submissionPayload: CoachSubmissionPayload = useMemo(
    () => ({
      clientId: user?.id || '',
      clientName: clientDisplayName,
      clientEmail: profile?.email,
      source: 'inbody',
      input,
      estimate,
      notes: notes.trim() || undefined,
    }),
    [user?.id, clientDisplayName, profile?.email, input, estimate, notes]
  );

  const whatsappUrl = useMemo(
    () => buildCoachSubmissionWhatsappUrl(submissionPayload, language),
    [submissionPayload, language]
  );

  const handleSendToCoach = async () => {
    if (sending) return;
    setSending(true);
    try {
      const ok = await submitInBodyToCoach(submissionPayload);
      if (ok) {
        setJustSent(true);
        showToast(t('sentToCoachToast'));
      }
    } finally {
      setSending(false);
    }
  };

  const visceralTone =
    estimate.visceralFatLevel <= 5
      ? { label: t('visceralOptimal'), cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' }
      : estimate.visceralFatLevel <= 9
      ? { label: t('visceralElevated'), cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' }
      : { label: t('visceralHigh'), cls: 'bg-[#991B1B]/30 text-[#FCA5A5] border-[#991B1B]/60' };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header & Non-Medical Estimate Disclaimer */}
      <div className="card-surface rounded-2xl p-4 space-y-3">
        <div>
          <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#DC2626]" />
            {t('inbodyTitle')}
          </h1>
          <p className="text-xs text-[#D4D4D8] mt-1">{t('inbodySubtitle')}</p>
        </div>

        <div className="rounded-xl bg-[#1C1214] border border-[#991B1B]/50 px-3 py-2.5 flex items-start gap-2 text-[11px] text-[#FCA5A5] leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
          <span>{t('inbodyDisclaimer')}</span>
        </div>
      </div>

      {/* Inputs */}
      <div className="card-surface rounded-2xl p-4 space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(['male', 'female'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setGender(g);
                setJustSent(false);
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold border transition-all ${
                gender === g
                  ? 'bg-[#991B1B] text-white border-[#991B1B]'
                  : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C]'
              }`}
            >
              {t(g)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">{t('age')}</label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="26"
              value={ageDraft}
              onChange={(e) => {
                setAgeDraft(sanitizeNumericDraft(e.target.value, false));
                setJustSent(false);
              }}
              onBlur={() => commitDraft(ageDraft, setAgeDraft, { min: 14, max: 85, integer: true })}
              className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-2 py-2.5 text-sm font-extrabold text-white placeholder:text-zinc-600 text-center tabular-nums focus:border-[#991B1B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              {t('heightCm')}
            </label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="176"
              value={heightDraft}
              onChange={(e) => {
                setHeightDraft(sanitizeNumericDraft(e.target.value, false));
                setJustSent(false);
              }}
              onBlur={() =>
                commitDraft(heightDraft, setHeightDraft, { min: 120, max: 230, integer: true })
              }
              className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-2 py-2.5 text-sm font-extrabold text-white placeholder:text-zinc-600 text-center tabular-nums focus:border-[#991B1B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              {t('weightKg')}
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="80"
              value={weightDraft}
              onChange={(e) => {
                setWeightDraft(sanitizeNumericDraft(e.target.value, true));
                setJustSent(false);
              }}
              onBlur={() => commitDraft(weightDraft, setWeightDraft, { min: 30, max: 240 })}
              className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-2 py-2.5 text-sm font-extrabold text-white placeholder:text-zinc-600 text-center tabular-nums focus:border-[#991B1B] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1.5">
            {t('yourGoal')}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['cut', 'maintain', 'bulk'] as FitnessGoal[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  setGoal(g);
                  setJustSent(false);
                }}
                className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border transition-all ${
                  goal === g
                    ? 'bg-[#991B1B] text-white border-[#991B1B]'
                    : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C]'
                }`}
              >
                {GOAL_LABELS[g][language]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1.5">
            {t('activityLevel')}
          </label>
          <select
            value={activityLevel}
            onChange={(e) => {
              setActivityLevel(e.target.value as ActivityLevel);
              setJustSent(false);
            }}
            className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-3 py-2.5 text-xs font-bold text-white focus:border-[#991B1B] focus:outline-none"
          >
            {(['sedentary', 'light', 'moderate', 'active', 'very_active'] as ActivityLevel[]).map(
              (lvl) => (
                <option key={lvl} value={lvl} className="bg-[#141417]">
                  {ACTIVITY_LABELS[lvl][language]}
                </option>
              )
            )}
          </select>
        </div>

        {/* Optional Circumferences */}
        <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-[#DC2626]" />
              {t('optionalCircumferences')}
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#991B1B]/25 text-[#FCA5A5] border border-[#991B1B]/50">
              {estimate.bodyFatMethod === 'us_navy' ? t('methodUsNavy') : t('methodBmi')}
            </span>
          </div>
          <p className="text-[11px] text-[#D4D4D8]">{t('circumferencesHint')}</p>

          <div className={`grid gap-2 ${gender === 'female' ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <div>
              <label className="block text-[10px] text-[#D4D4D8] mb-1">{t('neckCm')}</label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="38"
                value={neckDraft}
                onChange={(e) => {
                  setNeckDraft(sanitizeNumericDraft(e.target.value, true));
                  setJustSent(false);
                }}
                onBlur={() => commitDraft(neckDraft, setNeckDraft, { min: 20, max: 70 })}
                className="w-full rounded-lg bg-[#141417] border border-[#26262C] px-2.5 py-2 text-xs font-bold text-white placeholder:text-zinc-600 text-center tabular-nums focus:border-[#991B1B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#D4D4D8] mb-1">{t('waistCm')}</label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="86"
                value={waistDraft}
                onChange={(e) => {
                  setWaistDraft(sanitizeNumericDraft(e.target.value, true));
                  setJustSent(false);
                }}
                onBlur={() => commitDraft(waistDraft, setWaistDraft, { min: 40, max: 190 })}
                className="w-full rounded-lg bg-[#141417] border border-[#26262C] px-2.5 py-2 text-xs font-bold text-white placeholder:text-zinc-600 text-center tabular-nums focus:border-[#991B1B] focus:outline-none"
              />
            </div>
            {gender === 'female' && (
              <div>
                <label className="block text-[10px] text-[#D4D4D8] mb-1">{t('hipCm')}</label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="96"
                  value={hipDraft}
                  onChange={(e) => {
                    setHipDraft(sanitizeNumericDraft(e.target.value, true));
                    setJustSent(false);
                  }}
                  onBlur={() => commitDraft(hipDraft, setHipDraft, { min: 50, max: 200 })}
                  className="w-full rounded-lg bg-[#141417] border border-[#26262C] px-2.5 py-2 text-xs font-bold text-white placeholder:text-zinc-600 text-center tabular-nums focus:border-[#991B1B] focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Estimates Readout */}
      <div className="card-surface rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#DC2626]" />
            {language === 'ar' ? 'تقرير تكوين الجسم التقديري' : 'Estimated Body Composition'}
          </h2>
          <span className="text-[10px] font-bold text-[#D4D4D8] bg-[#1C1C21] border border-[#26262C] px-2 py-0.5 rounded-full">
            {language === 'ar' ? 'تقدير إرشادي' : 'Estimate Only'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-3">
            <p className="text-[10px] text-[#D4D4D8]">{t('estimatedBodyFat')}</p>
            <p className="text-2xl font-extrabold text-white tabular-nums mt-0.5">
              {estimate.bodyFatPct}
              <span className="text-xs text-[#FCA5A5] ms-0.5">%</span>
            </p>
            <p className="text-[10px] text-[#D4D4D8] mt-0.5 tabular-nums">
              {t('fatMass')}: {estimate.fatMassKg} {t('kg')}
            </p>
          </div>

          <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-3">
            <p className="text-[10px] text-[#D4D4D8]">{t('skeletalMuscle')}</p>
            <p className="text-2xl font-extrabold text-white tabular-nums mt-0.5">
              {estimate.skeletalMuscleMassKg}
              <span className="text-xs text-[#FCA5A5] ms-1">{t('kg')}</span>
            </p>
            <p className="text-[10px] text-[#D4D4D8] mt-0.5 tabular-nums">
              LBM: {estimate.leanBodyMassKg} {t('kg')}
            </p>
          </div>

          <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-3">
            <p className="text-[10px] text-[#D4D4D8]">{t('bmrLabel')}</p>
            <p className="text-xl font-extrabold text-white tabular-nums mt-0.5">
              {estimate.bmr}{' '}
              <span className="text-[11px] font-normal text-[#D4D4D8]">{t('kcal')}</span>
            </p>
            <p className="text-[10px] text-[#D4D4D8] mt-0.5 tabular-nums">
              TDEE: {estimate.tdee} {t('kcal')}
            </p>
          </div>

          <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-3">
            <p className="text-[10px] text-[#D4D4D8]">{t('bmiLabel')}</p>
            <p className="text-xl font-extrabold text-white tabular-nums mt-0.5">{estimate.bmi}</p>
            <p className="text-[10px] text-[#D4D4D8] mt-0.5">kg/m²</p>
          </div>
        </div>

        <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#D4D4D8]">{t('visceralFat')}</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold text-white tabular-nums">
                {estimate.visceralFatLevel} / 12
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${visceralTone.cls}`}
              >
                {visceralTone.label}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-12 gap-1" dir="ltr">
            {Array.from({ length: 12 }, (_, idx) => {
              const lvl = idx + 1;
              const filled = lvl <= estimate.visceralFatLevel;
              const segColor =
                lvl <= 5 ? 'bg-emerald-500' : lvl <= 9 ? 'bg-amber-500' : 'bg-[#991B1B]';
              return (
                <div
                  key={lvl}
                  className={`h-2 rounded-sm ${filled ? segColor : 'bg-[#1C1C21]'}`}
                />
              );
            })}
          </div>
        </div>

        <div className="rounded-xl bg-[#1C1214] border border-[#991B1B]/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#FCA5A5] flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#DC2626]" />
              {t('dailyTargets')}
            </span>
            <span className="text-lg font-extrabold text-white tabular-nums">
              {estimate.calories}{' '}
              <span className="text-xs font-normal text-[#D4D4D8]">{t('kcal')}</span>
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-[#09090B]/80 border border-[#26262C] py-2">
              <p className="text-[10px] text-[#D4D4D8]">{t('protein')}</p>
              <p className="text-sm font-extrabold text-white tabular-nums">{estimate.protein}g</p>
            </div>
            <div className="rounded-lg bg-[#09090B]/80 border border-[#26262C] py-2">
              <p className="text-[10px] text-[#D4D4D8]">{t('carbs')}</p>
              <p className="text-sm font-extrabold text-sky-300 tabular-nums">{estimate.carbs}g</p>
            </div>
            <div className="rounded-lg bg-[#09090B]/80 border border-[#26262C] py-2">
              <p className="text-[10px] text-[#D4D4D8]">{t('fat')}</p>
              <p className="text-sm font-extrabold text-amber-300 tabular-nums">{estimate.fat}g</p>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#D4D4D8] mb-1.5">
            {t('coachNotesLabel')} ({t('optional')})
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('coachNotesPlaceholder')}
            className="w-full rounded-xl bg-[#09090B] border border-[#26262C] px-3 py-2 text-xs text-white focus:border-[#991B1B] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={sending}
            onClick={() => void handleSendToCoach()}
            className="btn-primary py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : justSent ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            {t('sendToCoach')}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void handleSendToCoach()}
            className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            {t('sendViaWhatsapp')}
          </a>
        </div>
      </div>
    </div>
  );
};
