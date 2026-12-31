import React, { useEffect, useId, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { MUSCLE_LABELS } from '../../i18n/translations';
import type { AnatomicalSegmentFocus, AtlasRegion, MuscleGroup } from '../../types';

export type AnatomySide = 'front' | 'back';

interface MuscleAnatomySVGProps {
  primaryMuscles: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  anatomicalFocus?: AnatomicalSegmentFocus | null;
  compact?: boolean;
  onMuscleClick?: (muscle: MuscleGroup) => void;
  showLegend?: boolean;
  showBadges?: boolean;
}

const BACK_FOCUSED_MUSCLES: ReadonlySet<MuscleGroup> = new Set([
  'rear_delts',
  'traps',
  'lats',
  'upper_back',
  'lower_back',
  'triceps',
  'glutes',
  'hamstrings',
  'calves',
]);

const UPPER_MUSCLES: ReadonlySet<MuscleGroup> = new Set([
  'chest',
  'front_delts',
  'side_delts',
  'rear_delts',
  'traps',
  'lats',
  'upper_back',
  'biceps',
  'triceps',
  'forearms',
]);

const LOWER_MUSCLES: ReadonlySet<MuscleGroup> = new Set(['quads', 'hamstrings', 'glutes', 'calves']);

function inferPreferredSide(primary: MuscleGroup[]): AnatomySide {
  if (primary.length === 0) return 'front';
  let backHits = 0;
  let frontHits = 0;
  for (const m of primary) {
    if (BACK_FOCUSED_MUSCLES.has(m)) backHits += 1;
    else frontHits += 1;
  }
  return backHits > frontHits ? 'back' : 'front';
}

function inferAtlasRegion(primary: MuscleGroup[], secondary: MuscleGroup[]): AtlasRegion {
  const all = [...primary, ...secondary];
  if (primary.includes('quads')) return 'quads';
  if (
    primary.includes('front_delts') ||
    primary.includes('side_delts') ||
    primary.includes('rear_delts')
  ) {
    return 'deltoids';
  }
  if (primary.includes('chest')) return 'chest';
  if (
    primary.includes('lats') ||
    primary.includes('upper_back') ||
    primary.includes('lower_back') ||
    primary.includes('traps')
  ) {
    return 'back';
  }
  if (primary.includes('hamstrings') || primary.includes('glutes')) return 'hamstrings_glutes';
  if (primary.includes('biceps') || primary.includes('triceps') || primary.includes('forearms')) {
    return 'arms';
  }
  if (primary.includes('calves')) return 'calves';
  if (all.includes('front_delts') || all.includes('side_delts') || all.includes('rear_delts')) {
    return 'deltoids';
  }
  return 'core';
}

/**
 * Computes a standardized, auto-cropped SVG viewBox on our normalized 220x340 body canvas
 * so smaller or localized regions (forearms, calves, rear delts, traps, hamstrings) automatically
 * zoom cleanly to fill the card frame without clipping or appearing microscopic.
 */
function computeSmartViewBox(primary: MuscleGroup[], secondary: MuscleGroup[]): string {
  if (primary.length === 0) {
    return '4 2 212 336';
  }

  const hasUpper = primary.some((m) => UPPER_MUSCLES.has(m));
  const hasLower = primary.some((m) => LOWER_MUSCLES.has(m));
  const hasCore = primary.some((m) => m === 'abs' || m === 'obliques' || m === 'lower_back');

  // Full-body compound (e.g. deadlift spanning lower + back)
  if ((hasUpper && hasLower) || (hasLower && primary.includes('lower_back') && secondary.includes('lats'))) {
    return '4 2 212 336';
  }

  // Calves-only zoom (lower legs clearly framed with padding)
  if (primary.every((m) => m === 'calves')) {
    return '30 198 160 138';
  }

  // Forearms-focused zoom (extra horizontal margin for hands/arms)
  if (primary.every((m) => m === 'forearms')) {
    return '2 88 216 144';
  }

  // Deltoids & Traps tight upper-shoulder zoom with comfortable outer padding
  if (
    primary.every(
      (m) => m === 'front_delts' || m === 'side_delts' || m === 'rear_delts' || m === 'traps'
    )
  ) {
    return '12 24 196 164';
  }

  // Arms (Biceps / Triceps / Forearms) zoom
  if (primary.every((m) => m === 'biceps' || m === 'triceps' || m === 'forearms')) {
    return '4 48 212 172';
  }

  // Upper Torso (Chest / Lats / Upper Back) zoom
  if (hasUpper && !hasLower) {
    return '10 30 200 174';
  }

  // Core / Abs / Lower Back zoom
  if (hasCore && !hasLower && !hasUpper) {
    return '22 72 176 158';
  }

  // Lower body (Quads / Hamstrings / Glutes) zoom
  if (hasLower && !hasUpper) {
    if (primary.includes('hamstrings') && !primary.includes('quads')) {
      return '26 142 168 172';
    }
    return '22 138 176 176';
  }

  return '4 2 212 336';
}

/**
 * Compact Med-School Atlas Segment Callout showing sculpted anatomical muscle heads,
 * tendon insertions, and fiber-direction striations in a uniform, crisp zoom plate.
 */
const MedSchoolAtlasCallout: React.FC<{
  region: AtlasRegion;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  focus?: AnatomicalSegmentFocus | null;
  uid: string;
}> = ({ region, primaryMuscles, secondaryMuscles, focus, uid }) => {
  const { language, t } = useApp();
  const primSet = new Set(primaryMuscles);
  const secSet = new Set(secondaryMuscles.filter((m) => !primSet.has(m)));

  const activeHeadText = (focus?.activeHeads || []).map((h) => h.en.toLowerCase()).join(' ');
  const assistHeadText = (focus?.assistingHeads || []).map((h) => h.en.toLowerCase()).join(' ');

  const isHeadPrimary = (keyword: string, fallbackMuscle?: MuscleGroup) => {
    if (activeHeadText) return activeHeadText.includes(keyword);
    return fallbackMuscle ? primSet.has(fallbackMuscle) : true;
  };
  const isHeadAssisting = (keyword: string, fallbackMuscle?: MuscleGroup) => {
    if (assistHeadText && assistHeadText.includes(keyword)) return true;
    return fallbackMuscle ? secSet.has(fallbackMuscle) : false;
  };

  const primFill = `url(#at-prim-${uid})`;
  const assistFill = `url(#at-assist-${uid})`;
  const baseFill = `url(#at-inact-${uid})`;
  const tendonFill = `url(#at-tend-${uid})`;

  const headFill = (keyword: string, fallbackMuscle?: MuscleGroup) => {
    if (isHeadPrimary(keyword, fallbackMuscle)) return primFill;
    if (isHeadAssisting(keyword, fallbackMuscle)) return assistFill;
    return baseFill;
  };

  const headStroke = (keyword: string, fallbackMuscle?: MuscleGroup) => {
    if (isHeadPrimary(keyword, fallbackMuscle)) return '#FCA5A5';
    if (isHeadAssisting(keyword, fallbackMuscle)) return '#C9989E';
    return '#3F3F4A';
  };

  const armSubMode: 'triceps' | 'forearms' | 'biceps' = primSet.has('forearms') && !primSet.has('biceps')
    ? 'forearms'
    : primSet.has('triceps')
    ? 'triceps'
    : 'biceps';

  const regionTitleMap: Record<AtlasRegion, { ar: string; en: string }> = {
    quads: { ar: 'العضلة الرباعية', en: 'Quadriceps Femoris' },
    deltoids: { ar: 'العضلة الدالية (3 رؤوس)', en: 'Deltoid Segments' },
    chest: { ar: 'عضلات الصدر', en: 'Pectoralis Major' },
    back: { ar: 'عضلات الظهر والترابيس', en: 'Dorsal & Scapular Atlas' },
    hamstrings_glutes: { ar: 'الخلفيات والألوية', en: 'Glutes & Hamstrings' },
    arms:
      armSubMode === 'forearms'
        ? { ar: 'عضلات الساعد', en: 'Forearm Flexors' }
        : armSubMode === 'triceps'
        ? { ar: 'رؤوس الترايسبس', en: 'Triceps Brachii' }
        : { ar: 'رؤوس البايسبس', en: 'Biceps & Brachialis' },
    calves: { ar: 'السمانة (الساقية والنعلية)', en: 'Triceps Surae' },
    core: { ar: 'عضلات البطن والكور', en: 'Abdominal Wall' },
  };

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="rounded-xl bg-[#0C0C10] border border-[#202026] p-2 flex flex-col justify-between gap-1.5 h-full min-w-0"
    >
      <div className="space-y-0.5 text-start">
        <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#FCA5A5] block leading-tight">
          {t('atlasCalloutTitle')}
        </span>
        <p className="text-[10.5px] font-extrabold text-white leading-snug whitespace-normal break-words">
          {regionTitleMap[region][language]}
        </p>
      </div>

      {/* Standardized Anatomical Fiber-Shaded Zoom Plate with generous outer viewBox padding */}
      <div className="flex-1 flex items-center justify-center rounded-lg bg-[#09090B] border border-[#202026] p-1.5 min-h-[120px]">
        <svg
          viewBox="-10 -4 160 140"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full max-h-[146px] select-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`at-prim-${uid}`} x1="12%" y1="4%" x2="88%" y2="96%">
              <stop offset="0%" stopColor="#FF5252" />
              <stop offset="42%" stopColor="#DC2626" />
              <stop offset="82%" stopColor="#991B1B" />
              <stop offset="100%" stopColor="#631010" />
            </linearGradient>
            <linearGradient id={`at-assist-${uid}`} x1="15%" y1="5%" x2="85%" y2="95%">
              <stop offset="0%" stopColor="#A66770" />
              <stop offset="55%" stopColor="#72434A" />
              <stop offset="100%" stopColor="#4A2A30" />
            </linearGradient>
            <linearGradient id={`at-inact-${uid}`} x1="18%" y1="0%" x2="82%" y2="100%">
              <stop offset="0%" stopColor="#353540" />
              <stop offset="55%" stopColor="#23232C" />
              <stop offset="100%" stopColor="#16161C" />
            </linearGradient>
            <linearGradient id={`at-tend-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#454552" />
              <stop offset="100%" stopColor="#272730" />
            </linearGradient>
            <filter id={`at-glow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#EF4444" floodOpacity="0.48" />
            </filter>
          </defs>

          {/* Subtle anatomical plate reference grid */}
          <line x1="70" y1="6" x2="70" y2="126" stroke="#24242C" strokeWidth="0.6" strokeDasharray="2 3" />
          <line x1="8" y1="66" x2="132" y2="66" stroke="#24242C" strokeWidth="0.6" strokeDasharray="2 3" />

          {/* QUADRICEPS: Vastus Lateralis, Rectus Femoris (bipennate), Vastus Medialis (VMO) + Patellar Tendon */}
          {region === 'quads' && (
            <g>
              {/* Quadriceps tendon & Patella */}
              <path d="M54 96 L86 96 L79 116 Q70 122 61 116 Z" fill={tendonFill} stroke="#52525E" strokeWidth="0.9" />
              <ellipse cx="70" cy="116" rx="11" ry="7.5" fill="#2E2E37" stroke="#52525E" strokeWidth="0.9" />

              {/* Vastus Lateralis (outer lateral sweep) */}
              <path
                d="M44 14 C24 28 18 62 30 96 C38 103 48 104 54 98 C50 68 50 38 53 16 Z"
                fill={headFill('lateralis', 'quads')}
                stroke={headStroke('lateralis', 'quads')}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Rectus Femoris (central sculpted fusiform bipennate head) */}
              <path
                d="M55 10 C64 7 76 7 85 10 C89 40 87 72 82 98 C74 104 66 104 58 98 C53 72 51 40 55 10 Z"
                fill={headFill('rectus', 'quads')}
                stroke={headStroke('rectus', 'quads')}
                strokeWidth="1.25"
                filter={isHeadPrimary('rectus', 'quads') ? `url(#at-glow-${uid})` : undefined}
                vectorEffect="non-scaling-stroke"
              />
              {/* Vastus Medialis / VMO (distinct inner teardrop belly) */}
              <path
                d="M88 34 C106 46 116 74 106 100 C98 110 88 108 83 99 C87 78 88 54 88 34 Z"
                fill={headFill('medialis', 'quads')}
                stroke={headStroke('medialis', 'quads')}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Bipennate & oblique fiber striations */}
              <g stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="0.8" fill="none" strokeLinecap="round">
                <path d="M70 14 L70 96" />
                <path d="M59 24 L70 36 M81 24 L70 36 M58 42 L70 55 M82 42 L70 55 M59 62 L70 75 M81 62 L70 75 M61 80 L70 91 M79 80 L70 91" />
                <path d="M36 28 C29 50 31 74 42 94 M43 26 C38 50 40 74 48 94" />
                <path d="M96 48 C103 64 102 84 91 100 M91 54 C96 68 95 84 87 98" />
              </g>
            </g>
          )}

          {/* DELTOIDS: Distinct Anterior, Lateral, and Posterior Deltoid heads */}
          {region === 'deltoids' && (
            <g>
              {/* Clavicle / Acromion ridge + deltoid tuberosity tendon */}
              <path
                d="M16 24 C44 10 96 10 124 24 L116 33 C92 22 48 22 24 33 Z"
                fill={tendonFill}
                stroke="#52525E"
                strokeWidth="0.9"
              />
              <path d="M62 104 L78 104 L74 124 L66 124 Z" fill={tendonFill} stroke="#52525E" strokeWidth="0.8" />

              {/* Anterior Deltoid */}
              <path
                d="M22 33 C34 27 46 28 54 33 C56 58 59 84 62 106 C44 106 28 92 20 72 C15 56 17 42 22 33 Z"
                fill={headFill('anterior', 'front_delts')}
                stroke={headStroke('anterior', 'front_delts')}
                strokeWidth="1.2"
                filter={isHeadPrimary('anterior', 'front_delts') ? `url(#at-glow-${uid})` : undefined}
                vectorEffect="non-scaling-stroke"
              />
              {/* Lateral Deltoid (multipennate center dome) */}
              <path
                d="M56 26 C65 22 75 22 84 26 C86 54 83 84 78 109 C73 114 67 114 62 109 C57 84 54 54 56 26 Z"
                fill={headFill('lateral', 'side_delts')}
                stroke={headStroke('lateral', 'side_delts')}
                strokeWidth="1.25"
                filter={isHeadPrimary('lateral', 'side_delts') ? `url(#at-glow-${uid})` : undefined}
                vectorEffect="non-scaling-stroke"
              />
              {/* Posterior Deltoid */}
              <path
                d="M86 33 C94 28 106 27 118 33 C123 42 125 56 120 72 C112 92 96 106 78 106 C81 84 84 58 86 33 Z"
                fill={headFill('posterior', 'rear_delts')}
                stroke={headStroke('posterior', 'rear_delts')}
                strokeWidth="1.2"
                filter={isHeadPrimary('posterior', 'rear_delts') ? `url(#at-glow-${uid})` : undefined}
                vectorEffect="non-scaling-stroke"
              />
              {/* Convergent deltoid striations */}
              <g stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="0.8" fill="none" strokeLinecap="round">
                <path d="M29 40 C34 62 44 82 56 100 M40 36 C44 60 50 82 59 101" />
                <path d="M64 30 L67 104 M70 28 L70 108 M76 30 L73 104" />
                <path d="M111 40 C106 62 96 82 84 100 M100 36 C96 60 90 82 81 101" />
              </g>
            </g>
          )}

          {/* CHEST: Clavicular (Upper) + Sternocostal (Mid/Lower) fan */}
          {region === 'chest' && (
            <g>
              {/* Humeral tendon insertion */}
              <path d="M108 32 L126 42 L124 68 L108 64 Z" fill={tendonFill} stroke="#52525E" strokeWidth="0.8" />
              {/* Clavicular head */}
              <path
                d="M18 24 C52 16 88 20 112 34 L110 52 C80 48 48 48 20 50 Z"
                fill={headFill('clavicular', 'chest')}
                stroke={headStroke('clavicular', 'chest')}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Sternocostal head */}
              <path
                d="M20 53 C52 51 84 51 111 55 L112 72 C92 98 54 114 22 104 C16 86 16 68 20 53 Z"
                fill={headFill('sternocostal', 'chest')}
                stroke={headStroke('sternocostal', 'chest')}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Radiating fan striations */}
              <g stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="0.8" fill="none" strokeLinecap="round">
                <path d="M28 32 C56 30 84 34 108 42 M26 42 C56 40 84 42 108 47" />
                <path d="M26 62 C56 60 84 58 108 59 M26 76 C58 72 86 67 108 64 M30 92 C60 86 86 76 108 69" />
              </g>
            </g>
          )}

          {/* BACK: Upper/Mid Trapezius + Rhomboids + Latissimus Dorsi V-fan + Erector Spinae */}
          {region === 'back' && (
            <g>
              {/* Trapezius diamond */}
              <path
                d="M70 10 L114 34 C104 52 88 64 70 72 C52 64 36 52 26 34 Z"
                fill={
                  primSet.has('traps') || primSet.has('upper_back')
                    ? primFill
                    : secSet.has('traps') || secSet.has('upper_back')
                    ? assistFill
                    : baseFill
                }
                stroke={
                  primSet.has('traps') || primSet.has('upper_back')
                    ? '#FCA5A5'
                    : secSet.has('traps') || secSet.has('upper_back')
                    ? '#C9989E'
                    : '#3F3F4A'
                }
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Left & Right Latissimus Dorsi broad wings */}
              <path
                d="M22 44 C34 52 46 62 56 72 L62 118 C42 116 24 96 18 72 C16 60 18 50 22 44 Z"
                fill={primSet.has('lats') ? primFill : secSet.has('lats') ? assistFill : baseFill}
                stroke={primSet.has('lats') ? '#FCA5A5' : secSet.has('lats') ? '#C9989E' : '#3F3F4A'}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M118 44 C106 52 94 62 84 72 L78 118 C98 116 116 96 122 72 C124 60 122 50 118 44 Z"
                fill={primSet.has('lats') ? primFill : secSet.has('lats') ? assistFill : baseFill}
                stroke={primSet.has('lats') ? '#FCA5A5' : secSet.has('lats') ? '#C9989E' : '#3F3F4A'}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Erector Spinae / Thoracolumbar fascia */}
              <path
                d="M58 76 L82 76 L78 122 L62 122 Z"
                fill={
                  primSet.has('lower_back')
                    ? primFill
                    : secSet.has('lower_back')
                    ? assistFill
                    : tendonFill
                }
                stroke={primSet.has('lower_back') ? '#FCA5A5' : '#52525E'}
                strokeWidth="1.1"
                vectorEffect="non-scaling-stroke"
              />
              <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.75" fill="none" strokeLinecap="round">
                <path d="M44 32 L96 32 M48 44 L92 44 M54 56 L86 56" />
                <path d="M26 58 L54 102 M34 56 L58 94 M114 58 L86 102 M106 56 L82 94" />
              </g>
            </g>
          )}

          {/* HAMSTRINGS & GLUTES: Gluteus Medius, Gluteus Maximus, Biceps Femoris, Semitendinosus */}
          {region === 'hamstrings_glutes' && (
            <g>
              {/* Gluteus Medius (upper lateral crest) */}
              <path
                d="M22 20 C48 10 92 10 118 20 L114 34 C88 26 52 26 26 34 Z"
                fill={headFill('medius', 'glutes')}
                stroke={headStroke('medius', 'glutes')}
                strokeWidth="1.1"
                vectorEffect="non-scaling-stroke"
              />
              {/* Gluteus Maximus (sculpted twin domes) */}
              <path
                d="M24 34 C46 28 66 32 68 40 L68 68 C48 74 26 68 20 54 Z"
                fill={primSet.has('glutes') ? primFill : secSet.has('glutes') ? assistFill : baseFill}
                stroke={primSet.has('glutes') ? '#FCA5A5' : secSet.has('glutes') ? '#C9989E' : '#3F3F4A'}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M116 34 C94 28 74 32 72 40 L72 68 C92 74 114 68 120 54 Z"
                fill={primSet.has('glutes') ? primFill : secSet.has('glutes') ? assistFill : baseFill}
                stroke={primSet.has('glutes') ? '#FCA5A5' : secSet.has('glutes') ? '#C9989E' : '#3F3F4A'}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Biceps Femoris (lateral hamstring) & Semitendinosus (medial hamstring) */}
              <path
                d="M26 70 C40 74 54 74 66 72 L62 122 C46 124 32 120 26 112 Z"
                fill={primSet.has('hamstrings') ? primFill : secSet.has('hamstrings') ? assistFill : baseFill}
                stroke={primSet.has('hamstrings') ? '#FCA5A5' : secSet.has('hamstrings') ? '#C9989E' : '#3F3F4A'}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M74 72 C86 74 100 74 114 70 L114 112 C108 120 94 124 78 122 Z"
                fill={primSet.has('hamstrings') ? primFill : secSet.has('hamstrings') ? assistFill : baseFill}
                stroke={primSet.has('hamstrings') ? '#FCA5A5' : secSet.has('hamstrings') ? '#C9989E' : '#3F3F4A'}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.8" fill="none" strokeLinecap="round">
                <path d="M32 46 C46 44 58 46 64 52 M108 46 C94 44 82 46 76 52" />
                <path d="M40 78 L38 116 M52 78 L50 118 M88 78 L90 118 M100 78 L102 116" />
              </g>
            </g>
          )}

          {/* ARMS: Tailored Biceps / Triceps Horseshoe / Forearms Flexors */}
          {region === 'arms' && armSubMode === 'biceps' && (
            <g>
              <path d="M56 10 L84 10 L80 24 L60 24 Z" fill={tendonFill} />
              <path d="M58 106 L82 106 L76 124 L64 124 Z" fill={tendonFill} />
              {/* Long head (outer peak) */}
              <path
                d="M36 22 C50 14 64 18 68 28 L68 104 C54 112 36 104 30 82 C24 58 26 36 36 22 Z"
                fill={primFill}
                stroke="#FCA5A5"
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Short head (inner) */}
              <path
                d="M72 28 C76 18 90 14 104 22 C114 36 116 58 110 82 C104 104 86 112 72 104 Z"
                fill={primFill}
                stroke="#FCA5A5"
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Brachialis deep lateral band */}
              <path
                d="M22 66 C26 86 34 104 46 114 L38 118 C24 106 16 88 18 68 Z"
                fill={secSet.has('forearms') || primSet.has('forearms') ? primFill : assistFill}
                stroke="#C9989E"
                strokeWidth="1"
              />
              <g stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="0.8" fill="none" strokeLinecap="round">
                <path d="M46 28 C42 56 44 82 50 102 M56 26 C54 56 56 82 60 102" />
                <path d="M84 26 C86 56 84 82 80 102 M94 28 C98 56 96 82 90 102" />
              </g>
            </g>
          )}

          {region === 'arms' && armSubMode === 'triceps' && (
            <g>
              {/* Olecranon horseshoe tendon */}
              <path d="M52 78 L88 78 L80 122 L60 122 Z" fill={tendonFill} stroke="#52525E" strokeWidth="0.9" />
              {/* Lateral head */}
              <path
                d="M26 26 C40 16 58 18 68 30 L64 84 C44 86 28 74 22 54 C19 42 20 32 26 26 Z"
                fill={headFill('lateral', 'triceps')}
                stroke={headStroke('lateral', 'triceps')}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Long head */}
              <path
                d="M72 22 C88 14 106 18 114 32 C122 56 116 84 96 96 L72 86 Z"
                fill={headFill('long', 'triceps')}
                stroke={headStroke('long', 'triceps')}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Medial head (deep distal) */}
              <path
                d="M44 84 L96 84 L88 106 L52 106 Z"
                fill={headFill('medial', 'triceps')}
                stroke={headStroke('medial', 'triceps')}
                strokeWidth="1.1"
                vectorEffect="non-scaling-stroke"
              />
              <g stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="0.8" fill="none" strokeLinecap="round">
                <path d="M36 34 C40 54 48 70 58 80 M92 26 C98 52 94 74 82 88 M82 28 C86 52 84 72 76 84" />
              </g>
            </g>
          )}

          {region === 'arms' && armSubMode === 'forearms' && (
            <g>
              {/* Wrist flexor retinaculum */}
              <rect x="52" y="106" width="36" height="14" rx="4" fill={tendonFill} stroke="#52525E" strokeWidth="0.9" />
              {/* Brachioradialis (outer sweeping belly) */}
              <path
                d="M36 14 C50 12 62 18 66 34 L62 106 L46 106 C32 82 26 44 36 14 Z"
                fill={primFill}
                stroke="#FCA5A5"
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Flexor Carpi Radialis / Ulnaris */}
              <path
                d="M70 18 C86 14 102 20 106 36 C110 64 102 90 90 106 L68 106 Z"
                fill={primFill}
                stroke="#FCA5A5"
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              <g stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="0.8" fill="none" strokeLinecap="round">
                <path d="M46 24 L52 102 M56 26 L58 102 M80 24 L76 102 M92 30 L84 102" />
              </g>
            </g>
          )}

          {/* CALVES: Medial & Lateral Gastrocnemius Diamond + Soleus + Achilles Tendon */}
          {region === 'calves' && (
            <g>
              {/* Achilles tendon */}
              <path d="M58 84 L82 84 L77 124 L63 124 Z" fill={tendonFill} stroke="#52525E" strokeWidth="0.9" />
              {/* Medial Gastrocnemius */}
              <path
                d="M26 24 C42 12 60 16 68 28 L66 78 C46 84 26 70 22 48 C20 36 22 28 26 24 Z"
                fill={headFill('gastrocnemius', 'calves')}
                stroke={headStroke('gastrocnemius', 'calves')}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Lateral Gastrocnemius */}
              <path
                d="M72 28 C80 16 98 12 114 24 C118 28 120 36 118 48 C114 70 94 84 74 78 Z"
                fill={headFill('gastrocnemius', 'calves')}
                stroke={headStroke('gastrocnemius', 'calves')}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Deep Soleus wrapping distally */}
              <path
                d="M36 74 C52 84 88 84 104 74 L92 106 L48 106 Z"
                fill={headFill('soleus', 'calves')}
                stroke={headStroke('soleus', 'calves')}
                strokeWidth="1.15"
                vectorEffect="non-scaling-stroke"
              />
              <g stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="0.8" fill="none" strokeLinecap="round">
                <path d="M40 26 C44 46 50 62 58 74 M52 24 C54 44 58 60 62 74" />
                <path d="M100 26 C96 46 90 62 82 74 M88 24 C86 44 82 60 78 74" />
                <path d="M56 84 L58 102 M84 84 L82 102" />
              </g>
            </g>
          )}

          {/* CORE: Sculpted Rectus Abdominis + External Obliques */}
          {region === 'core' && (
            <g>
              {/* External Obliques */}
              <path
                d="M18 22 C30 26 38 30 42 34 L42 98 C30 96 20 86 16 70 Z"
                fill={primSet.has('obliques') ? primFill : assistFill}
                stroke={primSet.has('obliques') ? '#FCA5A5' : '#C9989E'}
                strokeWidth="1.1"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M122 22 C110 26 102 30 98 34 L98 98 C110 96 120 86 124 70 Z"
                fill={primSet.has('obliques') ? primFill : assistFill}
                stroke={primSet.has('obliques') ? '#FCA5A5' : '#C9989E'}
                strokeWidth="1.1"
                vectorEffect="non-scaling-stroke"
              />
              {/* Rectus Abdominis segmented bellies */}
              {[16, 42, 68].map((y) => (
                <React.Fragment key={y}>
                  <rect
                    x="46"
                    y={y}
                    width="21"
                    height="22"
                    rx="6"
                    fill={primFill}
                    stroke="#FCA5A5"
                    strokeWidth="1.15"
                    vectorEffect="non-scaling-stroke"
                  />
                  <rect
                    x="73"
                    y={y}
                    width="21"
                    height="22"
                    rx="6"
                    fill={primFill}
                    stroke="#FCA5A5"
                    strokeWidth="1.15"
                    vectorEffect="non-scaling-stroke"
                  />
                </React.Fragment>
              ))}
              <path
                d="M49 95 L91 95 L82 120 Q70 124 58 120 Z"
                fill={primFill}
                stroke="#FCA5A5"
                strokeWidth="1.1"
                vectorEffect="non-scaling-stroke"
              />
              <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.75" fill="none">
                <path d="M22 38 L38 50 M22 56 L38 68 M24 74 L38 86" />
                <path d="M118 38 L102 50 M118 56 L102 68 M116 74 L102 86" />
              </g>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

export const MuscleAnatomySVG: React.FC<MuscleAnatomySVGProps> = ({
  primaryMuscles,
  secondaryMuscles = [],
  anatomicalFocus = null,
  compact = false,
  onMuscleClick,
  showLegend = true,
  showBadges = true,
}) => {
  const { language, t } = useApp();
  const uid = useId().replace(/:/g, '');

  const preferredSide = useMemo(() => inferPreferredSide(primaryMuscles), [primaryMuscles]);
  const [activeSide, setActiveSide] = useState<AnatomySide>(preferredSide);

  const primarySignature = primaryMuscles.join(',');
  useEffect(() => {
    setActiveSide(inferPreferredSide(primaryMuscles));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primarySignature]);

  const primarySet = new Set(primaryMuscles);
  const secondarySet = new Set(secondaryMuscles.filter((m) => !primarySet.has(m)));
  const atlasRegion = anatomicalFocus?.region ?? inferAtlasRegion(primaryMuscles, secondaryMuscles);

  const smartViewBox = useMemo(
    () => computeSmartViewBox(primaryMuscles, secondaryMuscles),
    [primaryMuscles, secondaryMuscles]
  );

  const ids = {
    spotlight: `ma-spot-${uid}`,
    bodyGrad: `ma-body-${uid}`,
    headGrad: `ma-head-${uid}`,
    inactiveGrad: `ma-inact-${uid}`,
    primaryGrad: `ma-prim-${uid}`,
    assistGrad: `ma-assist-${uid}`,
    primaryGlow: `ma-pglow-${uid}`,
    bodyShadow: `ma-bshad-${uid}`,
  };

  const getFill = (muscle: MuscleGroup): string => {
    if (primarySet.has(muscle)) return `url(#${ids.primaryGrad})`;
    if (secondarySet.has(muscle)) return `url(#${ids.assistGrad})`;
    return `url(#${ids.inactiveGrad})`;
  };

  const getStroke = (muscle: MuscleGroup): string => {
    if (primarySet.has(muscle)) return '#FCA5A5';
    if (secondarySet.has(muscle)) return '#C48D95';
    return '#3A3A46';
  };

  const getFilter = (muscle: MuscleGroup): string | undefined => {
    if (primarySet.has(muscle)) return `url(#${ids.primaryGlow})`;
    return undefined;
  };

  const isHighlighted = (muscle: MuscleGroup): boolean =>
    primarySet.has(muscle) || secondarySet.has(muscle);

  const interactiveClass = onMuscleClick
    ? 'cursor-pointer transition-all duration-200 hover:brightness-110'
    : 'transition-all duration-200';

  const muscleProps = (muscle: MuscleGroup) => ({
    fill: getFill(muscle),
    stroke: getStroke(muscle),
    strokeWidth: primarySet.has(muscle) ? 1.55 : secondarySet.has(muscle) ? 1.15 : 0.75,
    vectorEffect: 'non-scaling-stroke' as const,
    filter: getFilter(muscle),
    className: interactiveClass,
    onClick: onMuscleClick ? () => onMuscleClick(muscle) : undefined,
  });

  // Standardized uniform frame height across all exercise cards
  const frameHeightClass = compact ? 'h-[214px]' : 'h-[248px]';

  const renderSharedDefs = () => (
    <defs>
      <radialGradient id={ids.spotlight} cx="50%" cy="40%" r="58%">
        <stop offset="0%" stopColor="#991B1B" stopOpacity="0.22" />
        <stop offset="65%" stopColor="#18181F" stopOpacity="0.1" />
        <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
      </radialGradient>

      <linearGradient id={ids.bodyGrad} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#2D2D36" />
        <stop offset="52%" stopColor="#1B1B22" />
        <stop offset="100%" stopColor="#0F0F14" />
      </linearGradient>

      <radialGradient id={ids.headGrad} cx="35%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#3F3F4B" />
        <stop offset="60%" stopColor="#23232B" />
        <stop offset="100%" stopColor="#121217" />
      </radialGradient>

      <linearGradient id={ids.inactiveGrad} x1="18%" y1="0%" x2="82%" y2="100%">
        <stop offset="0%" stopColor="#343440" />
        <stop offset="55%" stopColor="#23232C" />
        <stop offset="100%" stopColor="#16161D" />
      </linearGradient>

      {/* Primary working muscle: vivid 3D crimson red */}
      <linearGradient id={ids.primaryGrad} x1="14%" y1="4%" x2="86%" y2="96%">
        <stop offset="0%" stopColor="#FF5252" />
        <stop offset="40%" stopColor="#DC2626" />
        <stop offset="80%" stopColor="#991B1B" />
        <stop offset="100%" stopColor="#5C0E0E" />
      </linearGradient>

      {/* Assisting / helping muscle: softer, lighter muted rose tint */}
      <linearGradient id={ids.assistGrad} x1="16%" y1="5%" x2="84%" y2="95%">
        <stop offset="0%" stopColor="#A66770" />
        <stop offset="55%" stopColor="#72434A" />
        <stop offset="100%" stopColor="#4A2A30" />
      </linearGradient>

      <filter id={ids.primaryGlow} x="-25%" y="-25%" width="150%" height="150%">
        <feDropShadow dx="0" dy="1" stdDeviation="2.4" floodColor="#EF4444" floodOpacity="0.65" />
      </filter>

      <filter id={ids.bodyShadow} x="-15%" y="-10%" width="130%" height="125%">
        <feDropShadow dx="0" dy="4" stdDeviation="3.2" floodColor="#000000" floodOpacity="0.72" />
      </filter>
    </defs>
  );

  return (
    <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="w-full space-y-2">
      {/* 3D Anatomical Panel + Single Clean Front/Back Toggle Pill */}
      <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold text-[#D4D4D8] whitespace-normal leading-snug">
            {t('muscleAnatomyTitle')}
          </span>

          {/* Single clean Front / Back toggle pill */}
          <button
            type="button"
            onClick={() => setActiveSide((prev) => (prev === 'front' ? 'back' : 'front'))}
            className="inline-flex items-center rounded-full bg-[#141417] border border-[#26262C] p-0.5 text-[10px] font-extrabold shrink-0"
            aria-label={`${t('frontView')} / ${t('backView')}`}
          >
            <span
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                activeSide === 'front' ? 'bg-[#991B1B] text-white' : 'text-zinc-400'
              }`}
            >
              {t('frontView')}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                activeSide === 'back' ? 'bg-[#991B1B] text-white' : 'text-zinc-400'
              }`}
            >
              {t('backView')}
            </span>
          </button>
        </div>

        {/* Main 3D-Shaded Body (Auto-Framed) + Med-School Atlas Visual Plate side-by-side */}
        <div className="grid grid-cols-2 gap-2.5 items-stretch">
          {/* Standardized uniform-proportion 3D Body Frame */}
          <div
            className={`rounded-xl bg-[#0C0C10] border border-[#202026] p-2 flex items-center justify-center ${frameHeightClass}`}
          >
            {activeSide === 'front' ? (
              <svg
                viewBox={smartViewBox}
                preserveAspectRatio="xMidYMid meet"
                className="w-full h-full select-none"
                role="img"
                aria-label={
                  language === 'ar'
                    ? 'خريطة العضلات الأمامية ثلاثية الأبعاد'
                    : '3D Front muscle anatomy'
                }
              >
                {renderSharedDefs()}
                <ellipse cx="110" cy="155" rx="88" ry="145" fill={`url(#${ids.spotlight})`} />
                <ellipse cx="110" cy="332" rx="52" ry="6" fill="#000000" fillOpacity="0.6" />

                {/* Athletic Sculpted Silhouette Base (220x340 normalized canvas) */}
                <g filter={`url(#${ids.bodyShadow})`}>
                  {/* Head & Neck */}
                  <ellipse cx="110" cy="27" rx="16.5" ry="20.5" fill={`url(#${ids.headGrad})`} stroke="#454552" strokeWidth="1" />
                  <path d="M99 45 L121 45 L125 60 L95 60 Z" fill={`url(#${ids.bodyGrad})`} />
                  {/* V-taper Athletic Torso */}
                  <path
                    d="M66 64 C88 55 132 55 154 64 L147 118 C144 138 142 152 146 168 L74 168 C78 152 76 138 73 118 Z"
                    fill={`url(#${ids.bodyGrad})`}
                    stroke="#343440"
                    strokeWidth="0.9"
                  />
                  {/* Pelvis & Athletic Legs Base */}
                  <path
                    d="M73 164 L147 164 L152 204 L116 208 L110 194 L104 208 L68 204 Z"
                    fill={`url(#${ids.bodyGrad})`}
                  />
                  {/* Hands & Feet */}
                  <ellipse cx="32" cy="202" rx="7.5" ry="12" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="188" cy="202" rx="7.5" ry="12" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="86" cy="327" rx="12" ry="7.5" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="134" cy="327" rx="12" ry="7.5" fill={`url(#${ids.headGrad})`} />
                </g>

                {/* UPPER TRAPEZIUS (sculpted neck-to-acromion slope) */}
                <g {...muscleProps('traps')}>
                  <path d="M98 48 C88 56 76 62 66 66 L85 70 C94 64 100 58 103 52 Z" />
                  <path d="M122 48 C132 56 144 62 154 66 L135 70 C126 64 120 58 117 52 Z" />
                </g>

                {/* LATERAL DELTOID (sculpted rounded outer cap) */}
                <g {...muscleProps('side_delts')}>
                  <path d="M62 66 C48 72 44 88 49 104 C55 103 60 99 63 94 C64 84 65 74 67 67 Z" />
                  <path d="M158 66 C172 72 176 88 171 104 C165 103 160 99 157 94 C156 84 155 74 153 67 Z" />
                </g>

                {/* ANTERIOR DELTOID (distinct clavicular-anterior dome) */}
                <g {...muscleProps('front_delts')}>
                  <path d="M68 67 C75 67 82 70 85 75 C82 86 77 95 70 100 C64 98 62 92 63 83 Z" />
                  <path d="M152 67 C145 67 138 70 135 75 C138 86 143 95 150 100 C156 98 158 92 157 83 Z" />
                </g>

                {/* PECTORALIS MAJOR (sculpted clavicular + sternocostal pecs) */}
                <g {...muscleProps('chest')}>
                  <path d="M84 70 C94 67 104 69 108 75 L108 106 C92 111 77 106 74 96 C75 84 78 75 84 70 Z" />
                  <path d="M136 70 C126 67 116 69 112 75 L112 106 C128 111 143 106 146 96 C145 84 142 75 136 70 Z" />
                </g>

                {/* BICEPS BRACHII (fusiform sculpted arm bellies) */}
                <g {...muscleProps('biceps')}>
                  <path d="M51 104 C58 102 66 102 70 106 C69 124 65 138 58 145 C50 144 45 136 45 123 C46 114 48 108 51 104 Z" />
                  <path d="M169 104 C162 102 154 102 150 106 C151 124 155 138 162 145 C170 144 175 136 175 123 C174 114 172 108 169 104 Z" />
                </g>

                {/* FOREARMS (generous sculpted brachioradialis + flexors) */}
                <g {...muscleProps('forearms')}>
                  <path d="M45 144 C53 142 60 144 62 150 C57 168 49 184 42 195 L31 192 C33 176 38 158 45 144 Z" />
                  <path d="M175 144 C167 142 160 144 158 150 C163 168 171 184 178 195 L189 192 C187 176 182 158 175 144 Z" />
                </g>

                {/* RECTUS ABDOMINIS (sculpted anatomical 6-pack + lower abs) */}
                <g {...muscleProps('abs')}>
                  <rect x="96" y="110" width="12.5" height="13" rx="4" />
                  <rect x="111.5" y="110" width="12.5" height="13" rx="4" />
                  <rect x="96" y="126" width="12.5" height="13.5" rx="4" />
                  <rect x="111.5" y="126" width="12.5" height="13.5" rx="4" />
                  <rect x="97" y="142.5" width="11.5" height="14" rx="4" />
                  <rect x="111.5" y="142.5" width="11.5" height="14" rx="4" />
                  <path d="M98 159 L122 159 L116 177 Q110 180 104 177 Z" />
                </g>

                {/* EXTERNAL OBLIQUES (tapered lateral waist) */}
                <g {...muscleProps('obliques')}>
                  <path d="M76 106 C84 109 90 112 93 115 L94 164 C84 161 78 154 75 142 C74 128 74 116 76 106 Z" />
                  <path d="M144 106 C136 109 130 112 127 115 L126 164 C136 161 142 154 145 142 C146 128 146 116 144 106 Z" />
                </g>

                {/* QUADRICEPS (sculpted Vastus Lateralis sweep + Rectus Femoris + VMO teardrop) */}
                <g {...muscleProps('quads')}>
                  <path d="M72 174 C86 174 98 180 106 190 C107 216 105 242 99 258 C88 264 76 258 70 244 C64 220 65 194 72 174 Z" />
                  <path d="M148 174 C134 174 122 180 114 190 C113 216 115 242 121 258 C132 264 144 258 150 244 C156 220 155 194 148 174 Z" />
                </g>

                {/* CALVES (front outer/inner gastrocnemius-soleus contour) */}
                <g {...muscleProps('calves')}>
                  <path d="M74 265 C84 259 95 262 101 270 C100 292 96 312 91 321 L79 321 C72 302 69 282 74 265 Z" />
                  <path d="M146 265 C136 259 125 262 119 270 C120 292 124 312 129 321 L141 321 C148 302 151 282 146 265 Z" />
                </g>

                {/* Subtle anatomical fiber lines on highlighted front muscles */}
                <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.7" fill="none" strokeLinecap="round">
                  {isHighlighted('chest') && (
                    <>
                      <path d="M82 82 L105 85 M80 94 L105 94 M138 82 L115 85 M140 94 L115 94" />
                    </>
                  )}
                  {isHighlighted('quads') && (
                    <>
                      <path d="M86 184 L86 252 M76 196 C74 218 76 238 82 252 M96 206 C99 224 98 242 92 254" />
                      <path d="M134 184 L134 252 M144 196 C146 218 144 238 138 252 M124 206 C121 224 122 242 128 254" />
                    </>
                  )}
                  {isHighlighted('biceps') && (
                    <>
                      <path d="M58 108 L56 140 M162 108 L164 140" />
                    </>
                  )}
                  {isHighlighted('forearms') && (
                    <>
                      <path d="M48 150 L38 188 M172 150 L182 188" />
                    </>
                  )}
                </g>
              </svg>
            ) : (
              <svg
                viewBox={smartViewBox}
                preserveAspectRatio="xMidYMid meet"
                className="w-full h-full select-none"
                role="img"
                aria-label={
                  language === 'ar'
                    ? 'خريطة العضلات الخلفية ثلاثية الأبعاد'
                    : '3D Back muscle anatomy'
                }
              >
                {renderSharedDefs()}
                <ellipse cx="110" cy="155" rx="88" ry="145" fill={`url(#${ids.spotlight})`} />
                <ellipse cx="110" cy="332" rx="52" ry="6" fill="#000000" fillOpacity="0.6" />

                {/* Athletic Back Silhouette Base */}
                <g filter={`url(#${ids.bodyShadow})`}>
                  <ellipse cx="110" cy="27" rx="16.5" ry="19.5" fill={`url(#${ids.headGrad})`} stroke="#454552" strokeWidth="1" />
                  <path d="M99 44 L121 44 L126 58 L94 58 Z" fill={`url(#${ids.bodyGrad})`} />
                  <path
                    d="M64 64 C88 55 132 55 156 64 L147 166 L73 166 Z"
                    fill={`url(#${ids.bodyGrad})`}
                    stroke="#343440"
                    strokeWidth="0.9"
                  />
                  <ellipse cx="32" cy="202" rx="7.5" ry="12" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="188" cy="202" rx="7.5" ry="12" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="86" cy="327" rx="12" ry="7.5" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="134" cy="327" rx="12" ry="7.5" fill={`url(#${ids.headGrad})`} />
                </g>

                {/* TRAPEZIUS (sculpted upper-to-lower kite diamond) */}
                <g {...muscleProps('traps')}>
                  <path d="M110 46 L142 65 C134 78 122 90 110 102 C98 90 86 78 78 65 Z" />
                </g>

                {/* LATERAL DELTOID (outer cap visible from rear) */}
                <g {...muscleProps('side_delts')}>
                  <path d="M58 67 C46 74 43 88 48 102 L56 100 C56 88 58 76 62 69 Z" />
                  <path d="M162 67 C174 74 177 88 172 102 L164 100 C164 88 162 76 158 69 Z" />
                </g>

                {/* POSTERIOR DELTOID (generous sculpted rear deltoid head) */}
                <g {...muscleProps('rear_delts')}>
                  <path d="M62 67 C70 64 78 67 83 74 C82 86 77 96 68 101 C61 101 56 95 57 84 C58 76 59 70 62 67 Z" />
                  <path d="M158 67 C150 64 142 67 137 74 C138 86 143 96 152 101 C159 101 164 95 163 84 C162 76 161 70 158 67 Z" />
                </g>

                {/* UPPER BACK (Rhomboids / Infraspinatus / Mid-Back) */}
                <g {...muscleProps('upper_back')}>
                  <path d="M84 78 L108 98 L108 126 C96 123 86 118 80 110 C80 98 81 86 84 78 Z" />
                  <path d="M136 78 L112 98 L112 126 C124 123 134 118 140 110 C140 98 139 86 136 78 Z" />
                </g>

                {/* LATS (broad sculpted V-taper wings) */}
                <g {...muscleProps('lats')}>
                  <path d="M68 98 C76 102 84 108 90 116 L94 156 C82 156 74 148 70 134 C66 120 65 108 68 98 Z" />
                  <path d="M152 98 C144 102 136 108 130 116 L126 156 C138 156 146 148 150 134 C154 120 155 108 152 98 Z" />
                </g>

                {/* LOWER BACK (Erector Spinae columns) */}
                <g {...muscleProps('lower_back')}>
                  <path d="M94 128 L108 128 L108 164 L91 164 C91 150 92 138 94 128 Z" />
                  <path d="M126 128 L112 128 L112 164 L129 164 C129 150 128 138 126 128 Z" />
                </g>

                {/* TRICEPS (sculpted lateral + long head horseshoe) */}
                <g {...muscleProps('triceps')}>
                  <path d="M49 103 C57 101 66 102 70 107 C68 125 64 140 57 146 C49 145 44 136 44 123 C45 113 47 107 49 103 Z" />
                  <path d="M171 103 C163 101 154 102 150 107 C152 125 156 140 163 146 C171 145 176 136 176 123 C175 113 173 107 171 103 Z" />
                </g>

                {/* FOREARMS (rear extensors) */}
                <g {...muscleProps('forearms')}>
                  <path d="M45 144 C53 142 60 144 62 150 C57 168 49 184 42 195 L31 192 C33 176 38 158 45 144 Z" />
                  <path d="M175 144 C167 142 160 144 158 150 C163 168 171 184 178 195 L189 192 C187 176 182 158 175 144 Z" />
                </g>

                {/* GLUTES (sculpted rounded gluteus maximus + medius) */}
                <g {...muscleProps('glutes')}>
                  <path d="M72 165 C86 161 100 164 108 171 L108 205 C88 210 71 202 67 188 C66 178 68 170 72 165 Z" />
                  <path d="M148 165 C134 161 120 164 112 171 L112 205 C132 210 149 202 153 188 C154 178 152 170 148 165 Z" />
                </g>

                {/* HAMSTRINGS (sculpted posterior thigh columns) */}
                <g {...muscleProps('hamstrings')}>
                  <path d="M70 202 C84 207 98 207 106 204 L104 260 C90 266 76 262 70 250 C66 234 66 218 70 202 Z" />
                  <path d="M150 202 C136 207 122 207 114 204 L116 260 C130 266 144 262 150 250 C154 234 154 218 150 202 Z" />
                </g>

                {/* CALVES (sculpted medial/lateral gastrocnemius diamond + soleus) */}
                <g {...muscleProps('calves')}>
                  <path d="M72 264 C84 256 98 259 103 270 C102 292 96 314 91 322 L78 322 C71 304 68 282 72 264 Z" />
                  <path d="M148 264 C136 256 122 259 117 270 C118 292 124 314 129 322 L142 322 C149 304 152 282 148 264 Z" />
                </g>

                {/* Subtle spine contour & fiber striations on active back muscles */}
                <line x1="110" y1="58" x2="110" y2="164" stroke="#000000" strokeOpacity="0.48" strokeWidth="1.2" />
                <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.7" fill="none" strokeLinecap="round">
                  {isHighlighted('traps') && <path d="M92 66 L128 66 M98 78 L122 78" />}
                  {isHighlighted('lats') && (
                    <>
                      <path d="M72 112 L88 144 M148 112 L132 144" />
                    </>
                  )}
                  {isHighlighted('hamstrings') && (
                    <>
                      <path d="M84 212 L82 256 M94 212 L94 258 M136 212 L138 256 M126 212 L126 258" />
                    </>
                  )}
                  {isHighlighted('calves') && (
                    <>
                      <path d="M86 266 L85 304 M134 266 L135 304" />
                    </>
                  )}
                </g>
              </svg>
            )}
          </div>

          {/* Right: Crisp Med-School Atlas Visual Plate */}
          <div className={frameHeightClass}>
            <MedSchoolAtlasCallout
              region={atlasRegion}
              primaryMuscles={primaryMuscles}
              secondaryMuscles={secondaryMuscles}
              focus={anatomicalFocus}
              uid={uid}
            />
          </div>
        </div>

        {/* Full-Width Responsive Anatomical Head Callout Row (Zero Truncation / Zero Clipping) */}
        {(anatomicalFocus?.activeHeads?.length ||
          anatomicalFocus?.assistingHeads?.length ||
          primaryMuscles.length > 0) && (
          <div className="rounded-xl bg-[#0C0C10] border border-[#202026] px-2.5 py-2 space-y-1.5">
            <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#FCA5A5] block text-start">
              {t('atlasCalloutTitle')}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(anatomicalFocus?.activeHeads && anatomicalFocus.activeHeads.length > 0
                ? anatomicalFocus.activeHeads
                : primaryMuscles.map((m) => MUSCLE_LABELS[m])
              ).map((head, i) => (
                <span
                  key={`ah-${i}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1A0D0F] border border-[#991B1B]/70 text-[11px] font-bold text-white whitespace-normal break-words leading-snug"
                >
                  <span className="w-2 h-2 rounded-full bg-[#EF4444] shrink-0" />
                  <span>{head[language]}</span>
                </span>
              ))}
              {(anatomicalFocus?.assistingHeads || []).map((head, i) => (
                <span
                  key={`sh-${i}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#191214] border border-[#6E3E45]/70 text-[10.5px] font-semibold text-[#D9A7AE] whitespace-normal break-words leading-snug"
                >
                  <span className="w-2 h-2 rounded-full bg-[#72434A] border border-[#C9989E]/70 shrink-0" />
                  <span>{head[language]}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Legend: Vivid Red (Primary) vs Softer Muted Rose Tint (Assisting) */}
      {showLegend && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[10.5px] text-[#D4D4D8]">
          <span className="inline-flex items-center gap-1.5 whitespace-normal">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full border border-[#FCA5A5] shrink-0"
              style={{ background: 'linear-gradient(135deg, #FF5252, #991B1B)' }}
            />
            {t('primaryMuscle')}
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-normal">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full border border-[#C48D95] shrink-0"
              style={{ background: 'linear-gradient(135deg, #A66770, #4A2A30)' }}
            />
            {t('assistingMuscle')}
          </span>
        </div>
      )}

      {/* Active Muscle Segment Badges (Exact Deltoid Segments — Never Truncated or Clipped) */}
      {showBadges && (primaryMuscles.length > 0 || secondaryMuscles.length > 0) && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {primaryMuscles.map((m) => (
            <span
              key={`p-${m}`}
              className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-[#991B1B] text-white border border-[#EF4444]/75 whitespace-normal break-words text-center leading-snug"
            >
              {MUSCLE_LABELS[m][language]}
            </span>
          ))}
          {secondaryMuscles
            .filter((m) => !primarySet.has(m))
            .map((m) => (
              <span
                key={`s-${m}`}
                className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#2A1B1E] text-[#D9A7AE] border border-[#6E3E45]/75 whitespace-normal break-words text-center leading-snug"
              >
                {MUSCLE_LABELS[m][language]}
              </span>
            ))}
        </div>
      )}
    </div>
  );
};
