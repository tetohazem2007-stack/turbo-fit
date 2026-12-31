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
 * Compact Med-School Atlas Segment Callout showing clean anatomical muscle fiber shading
 * and highlighting the specific active anatomical heads/segments.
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
  const isHeadPrimary = (keyword: string, fallbackMuscle?: MuscleGroup) => {
    if (activeHeadText) return activeHeadText.includes(keyword);
    return fallbackMuscle ? primSet.has(fallbackMuscle) : true;
  };
  const isHeadAssisting = (keyword: string, fallbackMuscle?: MuscleGroup) => {
    const assistText = (focus?.assistingHeads || []).map((h) => h.en.toLowerCase()).join(' ');
    if (assistText && assistText.includes(keyword)) return true;
    return fallbackMuscle ? secSet.has(fallbackMuscle) : false;
  };

  const primFill = `url(#at-prim-${uid})`;
  const assistFill = `url(#at-assist-${uid})`;
  const baseFill = `url(#at-inact-${uid})`;

  const headFill = (keyword: string, fallbackMuscle?: MuscleGroup) => {
    if (isHeadPrimary(keyword, fallbackMuscle)) return primFill;
    if (isHeadAssisting(keyword, fallbackMuscle)) return assistFill;
    return baseFill;
  };

  const headStroke = (keyword: string, fallbackMuscle?: MuscleGroup) => {
    if (isHeadPrimary(keyword, fallbackMuscle)) return '#FCA5A5';
    if (isHeadAssisting(keyword, fallbackMuscle)) return '#C9989E';
    return '#3B3B45';
  };

  const regionTitleMap: Record<AtlasRegion, { ar: string; en: string }> = {
    quads: { ar: 'العضلة الرباعية', en: 'Quadriceps Femoris' },
    deltoids: { ar: 'العضلة الدالية (3 رؤوس)', en: 'Deltoid Segments' },
    chest: { ar: 'عضلات الصدر', en: 'Pectoralis Major' },
    back: { ar: 'عضلات الظهر', en: 'Posterior Chain / Back' },
    hamstrings_glutes: { ar: 'الخلفيات والألوية', en: 'Glutes & Hamstrings' },
    arms: { ar: 'الذراعان', en: 'Brachial Segments' },
    calves: { ar: 'السمانة', en: 'Triceps Surae' },
    core: { ar: 'عضلات البطن والكور', en: 'Abdominal Wall' },
  };

  const activeHeads = focus?.activeHeads || [];
  const assistingHeads = focus?.assistingHeads || [];

  return (
    <div className="rounded-xl bg-[#0C0C10] border border-[#26262C] p-2.5 flex flex-col justify-between gap-2 h-full">
      <div className="space-y-0.5">
        <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#FCA5A5] block">
          {t('atlasCalloutTitle')}
        </span>
        <p className="text-[11px] font-extrabold text-white leading-tight">
          {regionTitleMap[region][language]}
        </p>
      </div>

      {/* Anatomical Fiber-Shaded Zoom Plate */}
      <div className="flex items-center justify-center rounded-lg bg-[#09090B] border border-[#202026] p-1.5">
        <svg viewBox="0 0 120 116" className="w-full max-w-[116px] h-[108px] select-none" aria-hidden="true">
          <defs>
            <linearGradient id={`at-prim-${uid}`} x1="15%" y1="5%" x2="85%" y2="95%">
              <stop offset="0%" stopColor="#FF4F4F" />
              <stop offset="45%" stopColor="#DC2626" />
              <stop offset="100%" stopColor="#7F1D1D" />
            </linearGradient>
            <linearGradient id={`at-assist-${uid}`} x1="18%" y1="5%" x2="82%" y2="95%">
              <stop offset="0%" stopColor="#9E5E66" />
              <stop offset="55%" stopColor="#6E3E45" />
              <stop offset="100%" stopColor="#4A2A2F" />
            </linearGradient>
            <linearGradient id={`at-inact-${uid}`} x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#32323C" />
              <stop offset="55%" stopColor="#22222A" />
              <stop offset="100%" stopColor="#16161C" />
            </linearGradient>
          </defs>
          {/* Clinical subtle crosshair grid */}
          <line x1="60" y1="6" x2="60" y2="110" stroke="#26262C" strokeWidth="0.6" strokeDasharray="2 2" />
          <line x1="8" y1="58" x2="112" y2="58" stroke="#26262C" strokeWidth="0.6" strokeDasharray="2 2" />

          {region === 'quads' && (
            <g>
              {/* Tendon insertion at patella */}
              <ellipse cx="60" cy="100" rx="10" ry="7" fill="#27272E" stroke="#3F3F46" strokeWidth="0.8" />
              {/* Vastus Lateralis (outer sweep) */}
              <path
                d="M28 16 Q18 48 28 84 L46 93 Q42 54 44 18 Z"
                fill={headFill('lateralis', 'quads')}
                stroke={headStroke('lateralis', 'quads')}
                strokeWidth="1.1"
              />
              {/* Rectus Femoris (central bipennate) */}
              <path
                d="M46 12 Q60 9 74 12 L71 88 Q60 95 49 88 Z"
                fill={headFill('rectus', 'quads')}
                stroke={headStroke('rectus', 'quads')}
                strokeWidth="1.2"
              />
              {/* Vastus Medialis / VMO (teardrop inner head) */}
              <path
                d="M75 30 Q92 48 90 80 Q84 95 72 93 L72 58 Z"
                fill={headFill('medialis', 'quads')}
                stroke={headStroke('medialis', 'quads')}
                strokeWidth="1.1"
              />
              {/* Anatomical fiber striations */}
              <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.7" fill="none">
                <path d="M60 16 L60 88" />
                <path d="M51 24 L60 36 M69 24 L60 36 M51 42 L60 54 M69 42 L60 54 M52 60 L60 72 M68 60 L60 72" />
                <path d="M32 30 Q30 56 38 80" />
                <path d="M82 46 Q86 66 78 86" />
              </g>
            </g>
          )}

          {region === 'deltoids' && (
            <g>
              {/* Acromion / clavicle bone guide */}
              <path d="M18 22 Q60 10 102 22 L96 30 Q60 20 24 30 Z" fill="#27272E" stroke="#3F3F46" strokeWidth="0.8" />
              {/* Anterior deltoid */}
              <path
                d="M20 30 Q32 25 46 30 L50 84 Q34 94 24 74 Q16 54 20 30 Z"
                fill={headFill('anterior', 'front_delts')}
                stroke={headStroke('anterior', 'front_delts')}
                strokeWidth="1.1"
              />
              {/* Lateral deltoid (multipennate center) */}
              <path
                d="M46 26 Q60 22 74 26 L70 96 Q60 104 50 96 Z"
                fill={headFill('lateral', 'side_delts')}
                stroke={headStroke('lateral', 'side_delts')}
                strokeWidth="1.2"
              />
              {/* Posterior deltoid */}
              <path
                d="M74 30 Q88 25 100 30 Q104 54 96 74 Q86 94 70 84 Z"
                fill={headFill('posterior', 'rear_delts')}
                stroke={headStroke('posterior', 'rear_delts')}
                strokeWidth="1.1"
              />
              {/* Fiber striations converging to deltoid tuberosity */}
              <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.7" fill="none">
                <path d="M29 36 L44 82 M37 34 L48 84" />
                <path d="M55 30 L58 92 M65 30 L62 92 M60 28 L60 96" />
                <path d="M91 36 L76 82 M83 34 L72 84" />
              </g>
            </g>
          )}

          {region === 'chest' && (
            <g>
              {/* Clavicular head (upper fibers) */}
              <path
                d="M18 22 Q56 16 96 28 L94 48 Q54 44 20 44 Z"
                fill={headFill('clavicular', 'chest')}
                stroke={headStroke('clavicular', 'chest')}
                strokeWidth="1.1"
              />
              {/* Sternocostal head (mid/lower fan) */}
              <path
                d="M20 46 Q56 45 94 50 L98 76 Q64 96 22 86 Z"
                fill={headFill('sternocostal', 'chest')}
                stroke={headStroke('sternocostal', 'chest')}
                strokeWidth="1.1"
              />
              {/* Radiating pec fiber striations */}
              <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.7" fill="none">
                <path d="M26 32 L92 38 M26 56 L92 54 M26 70 L94 62 M30 82 L94 70" />
              </g>
            </g>
          )}

          {region === 'back' && (
            <g>
              {/* Trapezius diamond */}
              <path
                d="M60 12 L94 34 L78 58 L60 66 L42 58 L26 34 Z"
                fill={primSet.has('traps') || primSet.has('upper_back') ? primFill : assistFill}
                stroke={primSet.has('traps') || primSet.has('upper_back') ? '#FCA5A5' : '#C9989E'}
                strokeWidth="1"
              />
              {/* Left & right Latissimus Dorsi V-fan */}
              <path
                d="M22 42 L44 58 L54 102 L32 96 Q16 70 22 42 Z"
                fill={primSet.has('lats') ? primFill : secSet.has('lats') ? assistFill : baseFill}
                stroke={primSet.has('lats') ? '#FCA5A5' : '#3B3B45'}
                strokeWidth="1.1"
              />
              <path
                d="M98 42 L76 58 L66 102 L88 96 Q104 70 98 42 Z"
                fill={primSet.has('lats') ? primFill : secSet.has('lats') ? assistFill : baseFill}
                stroke={primSet.has('lats') ? '#FCA5A5' : '#3B3B45'}
                strokeWidth="1.1"
              />
              <g stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="0.7" fill="none">
                <path d="M28 54 L48 92 M92 54 L72 92 M44 36 L76 36 M46 48 L74 48" />
              </g>
            </g>
          )}

          {region === 'hamstrings_glutes' && (
            <g>
              {/* Gluteus Medius & Maximus */}
              <path
                d="M22 18 Q60 10 98 18 L94 52 Q60 60 26 52 Z"
                fill={primSet.has('glutes') ? primFill : secSet.has('glutes') ? assistFill : baseFill}
                stroke={primSet.has('glutes') ? '#FCA5A5' : '#C9989E'}
                strokeWidth="1.1"
              />
              {/* Biceps Femoris + Semitendinosus */}
              <path
                d="M28 56 L58 60 L54 106 L30 102 Z"
                fill={primSet.has('hamstrings') ? primFill : secSet.has('hamstrings') ? assistFill : baseFill}
                stroke={primSet.has('hamstrings') ? '#FCA5A5' : '#C9989E'}
                strokeWidth="1.1"
              />
              <path
                d="M62 60 L92 56 L90 102 L66 106 Z"
                fill={primSet.has('hamstrings') ? primFill : secSet.has('hamstrings') ? assistFill : baseFill}
                stroke={primSet.has('hamstrings') ? '#FCA5A5' : '#C9989E'}
                strokeWidth="1.1"
              />
              <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.7" fill="none">
                <path d="M32 32 Q60 26 88 32 M42 64 L42 100 M78 64 L78 100" />
              </g>
            </g>
          )}

          {region === 'arms' && (
            <g>
              {/* Dual muscle heads (Biceps Long/Short or Triceps Long/Lateral) */}
              <path
                d="M26 22 Q44 12 58 24 L56 96 Q42 106 28 92 Q20 58 26 22 Z"
                fill={primFill}
                stroke="#FCA5A5"
                strokeWidth="1.1"
              />
              <path
                d="M62 24 Q76 12 94 22 Q100 58 92 92 Q78 106 64 96 Z"
                fill={primSet.has('triceps') || primSet.has('biceps') ? primFill : assistFill}
                stroke="#FCA5A5"
                strokeWidth="1.1"
              />
              <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.7" fill="none">
                <path d="M40 26 Q38 60 42 94 M80 26 Q82 60 78 94" />
              </g>
            </g>
          )}

          {region === 'calves' && (
            <g>
              {/* Medial & Lateral Gastrocnemius + Soleus */}
              <path
                d="M28 18 Q44 12 58 24 L55 70 Q38 74 28 54 Z"
                fill={headFill('gastrocnemius', 'calves')}
                stroke={headStroke('gastrocnemius', 'calves')}
                strokeWidth="1.1"
              />
              <path
                d="M62 24 Q76 12 92 18 L92 54 Q82 74 65 70 Z"
                fill={headFill('gastrocnemius', 'calves')}
                stroke={headStroke('gastrocnemius', 'calves')}
                strokeWidth="1.1"
              />
              <path
                d="M40 66 L80 66 L70 104 L50 104 Z"
                fill={headFill('soleus', 'calves')}
                stroke={headStroke('soleus', 'calves')}
                strokeWidth="1.1"
              />
              <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.7" fill="none">
                <path d="M44 24 L46 64 M76 24 L74 64 M60 72 L60 100" />
              </g>
            </g>
          )}

          {region === 'core' && (
            <g>
              {/* Rectus Abdominis + Obliques */}
              {[18, 42, 66].map((y) => (
                <React.Fragment key={y}>
                  <rect x="42" y={y} width="16" height="19" rx="4" fill={primFill} stroke="#FCA5A5" strokeWidth="1" />
                  <rect x="62" y={y} width="16" height="19" rx="4" fill={primFill} stroke="#FCA5A5" strokeWidth="1" />
                </React.Fragment>
              ))}
              <path
                d="M20 24 L38 30 L38 86 L22 80 Z"
                fill={primSet.has('obliques') ? primFill : assistFill}
                stroke={primSet.has('obliques') ? '#FCA5A5' : '#C9989E'}
                strokeWidth="0.9"
              />
              <path
                d="M100 24 L82 30 L82 86 L98 80 Z"
                fill={primSet.has('obliques') ? primFill : assistFill}
                stroke={primSet.has('obliques') ? '#FCA5A5' : '#C9989E'}
                strokeWidth="0.9"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Exact Anatomical Head Callout List */}
      <div className="space-y-1">
        {activeHeads.length > 0 ? (
          activeHeads.slice(0, 3).map((head, i) => (
            <div key={i} className="flex items-center gap-1.5 text-[10px] text-white font-bold">
              <span className="w-2 h-2 rounded-full bg-[#EF4444] shrink-0" />
              <span className="truncate">{head[language]}</span>
            </div>
          ))
        ) : (
          primaryMuscles.slice(0, 3).map((m) => (
            <div key={m} className="flex items-center gap-1.5 text-[10px] text-white font-bold">
              <span className="w-2 h-2 rounded-full bg-[#EF4444] shrink-0" />
              <span className="truncate">{MUSCLE_LABELS[m][language]}</span>
            </div>
          ))
        )}
        {assistingHeads.slice(0, 1).map((head, i) => (
          <div key={`a-${i}`} className="flex items-center gap-1.5 text-[9.5px] text-[#C9989E] font-medium">
            <span className="w-2 h-2 rounded-full bg-[#7C444B] border border-[#C9989E]/70 shrink-0" />
            <span className="truncate">{head[language]}</span>
          </div>
        ))}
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
    if (secondarySet.has(muscle)) return '#B8838A';
    return '#363640';
  };

  const getFilter = (muscle: MuscleGroup): string | undefined => {
    if (primarySet.has(muscle)) return `url(#${ids.primaryGlow})`;
    return undefined;
  };

  const interactiveClass = onMuscleClick
    ? 'cursor-pointer transition-all duration-200 hover:brightness-110'
    : 'transition-all duration-200';

  const muscleProps = (muscle: MuscleGroup) => ({
    fill: getFill(muscle),
    stroke: getStroke(muscle),
    strokeWidth: primarySet.has(muscle) ? 1.25 : secondarySet.has(muscle) ? 0.9 : 0.65,
    filter: getFilter(muscle),
    className: interactiveClass,
    onClick: onMuscleClick ? () => onMuscleClick(muscle) : undefined,
  });

  const svgHeight = compact ? 200 : 238;

  const renderSharedDefs = () => (
    <defs>
      <radialGradient id={ids.spotlight} cx="50%" cy="38%" r="55%">
        <stop offset="0%" stopColor="#991B1B" stopOpacity="0.22" />
        <stop offset="65%" stopColor="#18181F" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
      </radialGradient>

      <linearGradient id={ids.bodyGrad} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#2B2B33" />
        <stop offset="50%" stopColor="#1A1A20" />
        <stop offset="100%" stopColor="#0F0F13" />
      </linearGradient>

      <radialGradient id={ids.headGrad} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#3B3B45" />
        <stop offset="60%" stopColor="#222229" />
        <stop offset="100%" stopColor="#121216" />
      </radialGradient>

      <linearGradient id={ids.inactiveGrad} x1="20%" y1="0%" x2="80%" y2="100%">
        <stop offset="0%" stopColor="#32323C" />
        <stop offset="55%" stopColor="#22222A" />
        <stop offset="100%" stopColor="#16161C" />
      </linearGradient>

      {/* Primary working muscle: vivid 3D crimson red */}
      <linearGradient id={ids.primaryGrad} x1="15%" y1="5%" x2="85%" y2="95%">
        <stop offset="0%" stopColor="#FF4F4F" />
        <stop offset="40%" stopColor="#DC2626" />
        <stop offset="80%" stopColor="#991B1B" />
        <stop offset="100%" stopColor="#5C0E0E" />
      </linearGradient>

      {/* Assisting / helping muscle: softer, lighter muted rose tint */}
      <linearGradient id={ids.assistGrad} x1="18%" y1="5%" x2="82%" y2="95%">
        <stop offset="0%" stopColor="#9E5E66" />
        <stop offset="55%" stopColor="#6E3E45" />
        <stop offset="100%" stopColor="#4A2A2F" />
      </linearGradient>

      <filter id={ids.primaryGlow} x="-25%" y="-25%" width="150%" height="150%">
        <feDropShadow dx="0" dy="1" stdDeviation="2.5" floodColor="#EF4444" floodOpacity="0.68" />
      </filter>

      <filter id={ids.bodyShadow} x="-15%" y="-10%" width="130%" height="125%">
        <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.7" />
      </filter>
    </defs>
  );

  return (
    <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="w-full space-y-2">
      {/* 3D Anatomical Panel + Single Clean Front/Back Toggle Pill */}
      <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-extrabold text-[#D4D4D8] truncate">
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

        {/* Main 3D-Shaded Body + Med-School Atlas Segment Callout side-by-side */}
        <div className="grid grid-cols-[1.05fr_0.95fr] gap-2 items-stretch">
          {/* Left: 3D-Shaded Anatomical Body */}
          <div className="rounded-xl bg-[#0C0C10] border border-[#202026] py-1.5 px-1 flex items-center justify-center">
            {activeSide === 'front' ? (
              <svg
                viewBox="0 0 180 340"
                style={{ height: svgHeight }}
                className="w-auto max-w-full select-none"
                role="img"
                aria-label={
                  language === 'ar' ? 'خريطة العضلات الأمامية ثلاثية الأبعاد' : '3D Front muscle anatomy'
                }
              >
                {renderSharedDefs()}
                <ellipse cx="90" cy="150" rx="76" ry="135" fill={`url(#${ids.spotlight})`} />
                <ellipse cx="90" cy="332" rx="46" ry="6" fill="#000000" fillOpacity="0.6" />

                <g filter={`url(#${ids.bodyShadow})`}>
                  <ellipse cx="90" cy="28" rx="16" ry="20" fill={`url(#${ids.headGrad})`} stroke="#3F3F46" strokeWidth="1" />
                  <path d="M81 46 L99 46 L102 60 L78 60 Z" fill={`url(#${ids.bodyGrad})`} />
                  <path
                    d="M55 66 Q90 56 125 66 L120 155 Q90 164 60 155 Z"
                    fill={`url(#${ids.bodyGrad})`}
                    stroke="#32323A"
                    strokeWidth="0.9"
                  />
                  <path d="M62 153 L118 153 L123 185 L95 190 L90 180 L85 190 L57 185 Z" fill={`url(#${ids.bodyGrad})`} />
                  <ellipse cx="32" cy="186" rx="6" ry="11" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="148" cy="186" rx="6" ry="11" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="70" cy="326" rx="10" ry="7" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="110" cy="326" rx="10" ry="7" fill={`url(#${ids.headGrad})`} />
                </g>

                <g {...muscleProps('traps')}>
                  <path d="M79 54 L62 65 L75 68 L83 59 Z" />
                  <path d="M101 54 L118 65 L105 68 L97 59 Z" />
                </g>
                <g {...muscleProps('side_delts')}>
                  <path d="M47 68 Q40 78 43 92 L52 88 L55 70 Z" />
                  <path d="M133 68 Q140 78 137 92 L128 88 L125 70 Z" />
                </g>
                <g {...muscleProps('front_delts')}>
                  <path d="M55 67 L66 71 L62 91 L51 89 Z" />
                  <path d="M125 67 L114 71 L118 91 L129 89 Z" />
                </g>
                <g {...muscleProps('chest')}>
                  <path d="M64 70 Q76 68 88 74 L88 102 Q72 106 62 95 Z" />
                  <path d="M116 70 Q104 68 92 74 L92 102 Q108 106 118 95 Z" />
                </g>
                <g {...muscleProps('biceps')}>
                  <path d="M44 93 L57 94 L53 130 L40 128 Z" />
                  <path d="M136 93 L123 94 L127 130 L140 128 Z" />
                </g>
                <g {...muscleProps('forearms')}>
                  <path d="M40 132 L52 134 L40 175 L30 173 Z" />
                  <path d="M140 132 L128 134 L140 175 L150 173 Z" />
                </g>
                <g {...muscleProps('abs')}>
                  <rect x="78" y="106" width="10.5" height="12" rx="3" />
                  <rect x="91.5" y="106" width="10.5" height="12" rx="3" />
                  <rect x="78" y="121" width="10.5" height="13" rx="3" />
                  <rect x="91.5" y="121" width="10.5" height="13" rx="3" />
                  <rect x="79" y="137" width="9.5" height="14" rx="3" />
                  <rect x="91.5" y="137" width="9.5" height="14" rx="3" />
                  <path d="M81 154 L99 154 L95 168 L85 168 Z" />
                </g>
                <g {...muscleProps('obliques')}>
                  <path d="M63 102 L75 107 L76 154 L63 148 Z" />
                  <path d="M117 102 L105 107 L104 154 L117 148 Z" />
                </g>
                <g {...muscleProps('quads')}>
                  <path d="M58 175 Q74 176 86 184 L84 248 Q70 254 58 242 Q53 210 58 175 Z" />
                  <path d="M122 175 Q106 176 94 184 L96 248 Q110 254 122 242 Q127 210 122 175 Z" />
                </g>
                <g {...muscleProps('calves')}>
                  <path d="M60 258 Q69 254 79 260 L77 315 L65 315 Q57 288 60 258 Z" />
                  <path d="M120 258 Q111 254 101 260 L103 315 L115 315 Q123 288 120 258 Z" />
                </g>
                <line x1="90" y1="68" x2="90" y2="165" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 180 340"
                style={{ height: svgHeight }}
                className="w-auto max-w-full select-none"
                role="img"
                aria-label={
                  language === 'ar' ? 'خريطة العضلات الخلفية ثلاثية الأبعاد' : '3D Back muscle anatomy'
                }
              >
                {renderSharedDefs()}
                <ellipse cx="90" cy="150" rx="76" ry="135" fill={`url(#${ids.spotlight})`} />
                <ellipse cx="90" cy="332" rx="46" ry="6" fill="#000000" fillOpacity="0.6" />

                <g filter={`url(#${ids.bodyShadow})`}>
                  <ellipse cx="90" cy="28" rx="16" ry="19" fill={`url(#${ids.headGrad})`} stroke="#3F3F46" strokeWidth="1" />
                  <path d="M81 45 L99 45 L103 58 L77 58 Z" fill={`url(#${ids.bodyGrad})`} />
                  <path
                    d="M54 66 Q90 56 126 66 L120 160 L60 160 Z"
                    fill={`url(#${ids.bodyGrad})`}
                    stroke="#32323A"
                    strokeWidth="0.9"
                  />
                  <ellipse cx="32" cy="186" rx="6" ry="11" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="148" cy="186" rx="6" ry="11" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="70" cy="326" rx="10" ry="7" fill={`url(#${ids.headGrad})`} />
                  <ellipse cx="110" cy="326" rx="10" ry="7" fill={`url(#${ids.headGrad})`} />
                </g>

                <g {...muscleProps('traps')}>
                  <path d="M90 52 L114 66 L104 82 L90 94 L76 82 L66 66 Z" />
                </g>
                <g {...muscleProps('side_delts')}>
                  <path d="M46 69 Q39 78 42 91 L48 89 L50 71 Z" />
                  <path d="M134 69 Q141 78 138 91 L132 89 L130 71 Z" />
                </g>
                <g {...muscleProps('rear_delts')}>
                  <path d="M49 69 Q57 65 65 72 L62 91 L48 90 Z" />
                  <path d="M131 69 Q123 65 115 72 L118 91 L132 90 Z" />
                </g>
                <g {...muscleProps('upper_back')}>
                  <path d="M67 80 L88 94 L88 120 L69 112 Z" />
                  <path d="M113 80 L92 94 L92 120 L111 112 Z" />
                </g>
                <g {...muscleProps('lats')}>
                  <path d="M58 93 L71 97 L75 138 L64 142 Q55 118 58 93 Z" />
                  <path d="M122 93 L109 97 L105 138 L116 142 Q125 118 122 93 Z" />
                </g>
                <g {...muscleProps('lower_back')}>
                  <path d="M76 123 L88 123 L88 156 L73 156 Z" />
                  <path d="M104 123 L92 123 L92 156 L107 156 Z" />
                </g>
                <g {...muscleProps('triceps')}>
                  <path d="M43 93 L56 94 L53 130 L40 128 Z" />
                  <path d="M137 93 L124 94 L127 130 L140 128 Z" />
                </g>
                <g {...muscleProps('forearms')}>
                  <path d="M40 132 L52 134 L40 175 L30 173 Z" />
                  <path d="M140 132 L128 134 L140 175 L150 173 Z" />
                </g>
                <g {...muscleProps('glutes')}>
                  <path d="M60 158 Q74 155 88 162 L88 194 Q68 197 58 184 Z" />
                  <path d="M120 158 Q106 155 92 162 L92 194 Q112 197 122 184 Z" />
                </g>
                <g {...muscleProps('hamstrings')}>
                  <path d="M59 193 Q73 197 86 196 L84 252 Q70 256 60 248 Z" />
                  <path d="M121 193 Q107 197 94 196 L96 252 Q110 256 120 248 Z" />
                </g>
                <g {...muscleProps('calves')}>
                  <path d="M60 259 Q70 254 80 260 L77 315 L64 315 Q56 286 60 259 Z" />
                  <path d="M120 259 Q110 254 100 260 L103 315 L116 315 Q124 286 120 259 Z" />
                </g>
                <line x1="90" y1="62" x2="90" y2="156" stroke="#000000" strokeOpacity="0.45" strokeWidth="1.2" />
              </svg>
            )}
          </div>

          {/* Right: Med-School Atlas Segment Callout Card */}
          <MedSchoolAtlasCallout
            region={atlasRegion}
            primaryMuscles={primaryMuscles}
            secondaryMuscles={secondaryMuscles}
            focus={anatomicalFocus}
            uid={uid}
          />
        </div>
      </div>

      {/* Legend: Vivid Red (Primary) vs Softer Muted Rose Tint (Assisting) */}
      {showLegend && (
        <div className="flex flex-wrap items-center justify-center gap-3.5 text-[10.5px] text-[#D4D4D8]">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full border border-[#FCA5A5]"
              style={{ background: 'linear-gradient(135deg, #FF4F4F, #991B1B)' }}
            />
            {t('primaryMuscle')}
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full border border-[#B8838A]"
              style={{ background: 'linear-gradient(135deg, #9E5E66, #4A2A2F)' }}
            />
            {t('assistingMuscle')}
          </span>
        </div>
      )}

      {/* Active Muscle Segment Badges */}
      {showBadges && (primaryMuscles.length > 0 || secondaryMuscles.length > 0) && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {primaryMuscles.map((m) => (
            <span
              key={`p-${m}`}
              className="px-2 py-0.5 rounded-full text-[10.5px] font-extrabold bg-[#991B1B] text-white border border-[#EF4444]/75"
            >
              {MUSCLE_LABELS[m][language]}
            </span>
          ))}
          {secondaryMuscles
            .filter((m) => !primarySet.has(m))
            .map((m) => (
              <span
                key={`s-${m}`}
                className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#2A1B1E] text-[#D9A7AE] border border-[#6E3E45]/75"
              >
                {MUSCLE_LABELS[m][language]}
              </span>
            ))}
        </div>
      )}
    </div>
  );
};
