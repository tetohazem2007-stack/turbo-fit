import { BRAND_CONFIG } from '../config/brand';
import { ACTIVITY_LABELS, GOAL_LABELS } from '../i18n/translations';
import type { CoachSubmissionPayload, Language } from '../types';

export function sanitizeEgyptWhatsapp(phone?: string): string {
  const raw = (phone || BRAND_CONFIG.whatsappNumber).replace(/[^\d]/g, '');
  if (!raw) return BRAND_CONFIG.whatsappNumber;
  if (raw.startsWith('01') && raw.length === 11) return `2${raw}`;
  return raw;
}

export function buildCoachSubmissionWhatsappUrl(
  payload: CoachSubmissionPayload,
  lang: Language
): string {
  const coachPhone = sanitizeEgyptWhatsapp(BRAND_CONFIG.whatsappNumber);
  const { clientName, input, estimate, notes } = payload;
  const goalLabel = GOAL_LABELS[input.goal][lang];
  const activityLabel = ACTIVITY_LABELS[input.activityLevel][lang];

  const lines =
    lang === 'ar'
      ? [
          `🔥 *${BRAND_CONFIG.appName.ar} — نتيجة InBody التقديرية*`,
          `الاسم: ${clientName}`,
          `الهدف: ${goalLabel} | النشاط: ${activityLabel}`,
          `القياسات: ${input.gender === 'male' ? 'ذكر' : 'أنثى'}، ${input.age} سنة، ${input.heightCm} سم، ${input.weightKg} كجم`,
          ``,
          `📊 *تقدير تكوين الجسم (غير طبي):*`,
          `• BMR: ${estimate.bmr} سعرة | BMI: ${estimate.bmi}`,
          `• نسبة الدهون التقديرية: ${estimate.bodyFatPct}%`,
          `• الكتلة العضلية الهيكلية (تقديري): ${estimate.skeletalMuscleMassKg} كجم`,
          `• الكتلة الخالية من الدهون (LBM): ${estimate.leanBodyMassKg} كجم`,
          `• الدهون الحشوية التقديرية: ${estimate.visceralFatLevel} / 12`,
          ``,
          `🎯 *السعرات والماكروز اليومية:*`,
          `• السعرات: ${estimate.calories} سعرة / يوم`,
          `• البروتين: ${estimate.protein} جم | الكارب: ${estimate.carbs} جم | الدهون: ${estimate.fat} جم`,
          ...(notes?.trim() ? [``, `📝 *ملاحظات:* ${notes.trim()}`] : []),
        ]
      : [
          `🔥 *${BRAND_CONFIG.appName.en} — InBody-Style Estimate*`,
          `Client: ${clientName}`,
          `Goal: ${goalLabel} | Activity: ${activityLabel}`,
          `Metrics: ${input.gender === 'male' ? 'Male' : 'Female'}, ${input.age} yrs, ${input.heightCm} cm, ${input.weightKg} kg`,
          ``,
          `📊 *Estimated Body Composition (Non-Medical Estimate):*`,
          `• BMR: ${estimate.bmr} kcal | BMI: ${estimate.bmi}`,
          `• Est. Body Fat: ${estimate.bodyFatPct}%`,
          `• Est. Skeletal Muscle Mass: ${estimate.skeletalMuscleMassKg} kg`,
          `• Lean Body Mass (LBM): ${estimate.leanBodyMassKg} kg`,
          `• Est. Visceral Fat: ${estimate.visceralFatLevel} / 12`,
          ``,
          `🎯 *Daily Calories & Macros:*`,
          `• Calories: ${estimate.calories} kcal / day`,
          `• Protein: ${estimate.protein}g | Carbs: ${estimate.carbs}g | Fat: ${estimate.fat}g`,
          ...(notes?.trim() ? [``, `📝 *Notes:* ${notes.trim()}`] : []),
        ];

  return `https://wa.me/${coachPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildPausedAccountWhatsappUrl(clientEmail: string, lang: Language): string {
  const coachPhone = sanitizeEgyptWhatsapp(BRAND_CONFIG.whatsappNumber);
  const text =
    lang === 'ar'
      ? `أهلاً يا كابتن، حسابي على ${BRAND_CONFIG.appName.ar} (${clientEmail}) موقوف مؤقتاً وأرغب في تجديد الاشتراك وإعادة التفعيل.`
      : `Hi Coach, my ${BRAND_CONFIG.appName.en} account (${clientEmail}) is currently paused and I’d like to reactivate my subscription.`;
  return `https://wa.me/${coachPhone}?text=${encodeURIComponent(text)}`;
}
