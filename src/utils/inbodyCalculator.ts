import type { ActivityLevel, BodyFatMethod, InBodyEstimate, InBodyInput } from '../types';

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Computes an InBody-style body composition & daily macro estimate.
 * Note: Clearly presented in the UI as an algorithmic estimate, NOT a medical InBody scan.
 */
export function calculateInBodyEstimate(input: InBodyInput): InBodyEstimate {
  const { gender, age, heightCm, weightKg, activityLevel, goal, neckCm, waistCm, hipCm } = input;

  const safeHeightCm = clamp(heightCm || 170, 120, 230);
  const safeWeightKg = clamp(weightKg || 70, 30, 240);
  const safeAge = clamp(age || 25, 14, 85);

  // 1. BMR (Mifflin-St Jeor)
  const rawBmr =
    gender === 'male'
      ? 10 * safeWeightKg + 6.25 * safeHeightCm - 5 * safeAge + 5
      : 10 * safeWeightKg + 6.25 * safeHeightCm - 5 * safeAge - 161;
  const bmr = Math.round(Math.max(1050, rawBmr));

  // 2. TDEE & Goal-adjusted Daily Calories / Macros
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);

  let targetCalories = tdee;
  let proteinPerKg = 1.9;
  let fatShare = 0.25;

  if (goal === 'cut') {
    targetCalories = Math.max(bmr, Math.round(tdee - 450));
    proteinPerKg = 2.05;
    fatShare = 0.24;
  } else if (goal === 'bulk') {
    targetCalories = Math.round(tdee + 320);
    proteinPerKg = 1.85;
    fatShare = 0.25;
  } else {
    // maintain
    targetCalories = tdee;
    proteinPerKg = 1.9;
    fatShare = 0.26;
  }

  const protein = Math.round(Math.min(safeWeightKg * proteinPerKg, (targetCalories * 0.38) / 4));
  const fat = Math.round((targetCalories * fatShare) / 9);
  const remainingCals = Math.max(180, targetCalories - protein * 4 - fat * 9);
  const carbs = Math.round(remainingCals / 4);
  const calories = protein * 4 + carbs * 4 + fat * 9;

  // 3. BMI
  const heightM = safeHeightCm / 100;
  const bmi = round1(safeWeightKg / (heightM * heightM));

  // 4. Body Fat % — US Navy formula when valid circumferences are supplied, otherwise Deurenberg BMI estimate
  let bodyFatPct: number;
  let bodyFatMethod: BodyFatMethod = 'bmi_estimate';

  const hasMaleNavy =
    gender === 'male' &&
    typeof neckCm === 'number' &&
    typeof waistCm === 'number' &&
    neckCm > 20 &&
    waistCm > neckCm + 5;

  const hasFemaleNavy =
    gender === 'female' &&
    typeof neckCm === 'number' &&
    typeof waistCm === 'number' &&
    typeof hipCm === 'number' &&
    neckCm > 20 &&
    waistCm > 40 &&
    hipCm > 50 &&
    waistCm + hipCm > neckCm + 10;

  if (hasMaleNavy && neckCm && waistCm) {
    const rawNavy =
      495 /
        (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(safeHeightCm)) -
      450;
    bodyFatPct = round1(clamp(rawNavy, 4.5, 55));
    bodyFatMethod = 'us_navy';
  } else if (hasFemaleNavy && neckCm && waistCm && hipCm) {
    const rawNavy =
      495 /
        (1.29579 -
          0.35004 * Math.log10(waistCm + hipCm - neckCm) +
          0.221 * Math.log10(safeHeightCm)) -
      450;
    bodyFatPct = round1(clamp(rawNavy, 10, 58));
    bodyFatMethod = 'us_navy';
  } else {
    const sexVal = gender === 'male' ? 1 : 0;
    const deurenberg = 1.2 * bmi + 0.23 * safeAge - 10.8 * sexVal - 5.4;
    bodyFatPct = round1(clamp(deurenberg, gender === 'male' ? 6 : 12, 55));
    bodyFatMethod = 'bmi_estimate';
  }

  // 5. Lean Body Mass, Fat Mass & Skeletal Muscle Mass proxy
  const fatMassKg = round1(safeWeightKg * (bodyFatPct / 100));
  const leanBodyMassKg = round1(Math.max(20, safeWeightKg - fatMassKg));
  // Proxy formula: Skeletal Muscle Mass ≈ 56% of LBM for males, 51% for females (adjusted gently for age > 40)
  const ageFactor = safeAge > 40 ? Math.max(0.92, 1 - (safeAge - 40) * 0.002) : 1;
  const smmRatio = (gender === 'male' ? 0.56 : 0.51) * ageFactor;
  const skeletalMuscleMassKg = round1(leanBodyMassKg * smmRatio);

  // 6. Visceral Fat Level estimate (1–12 scale proxy)
  let visceralRaw: number;
  if (typeof waistCm === 'number' && waistCm >= 45) {
    const whtr = waistCm / safeHeightCm; // healthy ~0.43-0.50, high >0.58
    visceralRaw = 1 + (whtr - 0.4) * 32 + (safeAge - 25) * 0.05 + (gender === 'male' ? 0.6 : 0);
  } else {
    visceralRaw = 1 + (bmi - 19) * 0.55 + (safeAge - 25) * 0.06 + (gender === 'male' ? 0.5 : 0);
  }
  const visceralFatLevel = Math.round(clamp(visceralRaw, 1, 12));

  return {
    bmr,
    tdee,
    bmi,
    bodyFatPct,
    bodyFatMethod,
    fatMassKg,
    leanBodyMassKg,
    skeletalMuscleMassKg,
    visceralFatLevel,
    calories,
    protein,
    carbs,
    fat,
  };
}
