import React, { useEffect, useId, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { MUSCLE_LABELS } from '../../i18n/translations';
import type { MuscleGroup } from '../../types';

export type AnatomyViewMode = 'front' | 'back' | 'both';

interface MuscleAnatomySVGProps {
  primaryMuscles: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  compact?: boolean;
  onMuscleClick?: (muscle: MuscleGroup) => void;
  showLegend?: boolean;
  showBadges?: boolean;
  /** Optional initial view override. Defaults to smart auto-detection ('front' vs 'back'). */
  defaultView?: AnatomyViewMode | 'auto';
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

function inferPreferredView(primary: MuscleGroup[]): 'front' | 'back' {
  if (primary.length === 0) return 'front';
  let backHits = 0;
  let frontHits = 0;
  for (const m of primary) {
    if (BACK_FOCUSED_MUSCLES.has(m)) backHits += 1;
    else frontHits += 1;
  }
  return backHits > frontHits ? 'back' : 'front';
}

export const MuscleAnatomySVG: React.FC<MuscleAnatomySVGProps> = ({
  primaryMuscles,
  secondaryMuscles = [],
  compact = false,
  onMuscleClick,
  showLegend = true,
  showBadges = true,
  defaultView = 'auto',
}) => {
  const { language, t } = useApp();
  const uid = useId().replace(/:/g, '');

  const preferredView = useMemo(
    () => (defaultView === 'auto' ? inferPreferredView(primaryMuscles) : defaultView),
    [defaultView, primaryMuscles]
  );

  const [viewMode, setViewMode] = useState<AnatomyViewMode>(preferredView);

  // Auto-sync view when the selected exercise's primary muscles change
  const primarySignature = primaryMuscles.join(',');
  useEffect(() => {
    if (defaultView === 'auto') {
      setViewMode(inferPreferredView(primaryMuscles));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primarySignature, defaultView]);

  const primarySet = new Set(primaryMuscles);
  const secondarySet = new Set(secondaryMuscles.filter((m) => !primarySet.has(m)));

  // Unique SVG gradient & filter IDs per component instance
  const ids = {
    spotlight: `ma-spot-${uid}`,
    bodyGrad: `ma-body-${uid}`,
    headGrad: `ma-head-${uid}`,
    inactiveGrad: `ma-inact-${uid}`,
    primaryGrad: `ma-prim-${uid}`,
    secondaryGrad: `ma-sec-${uid}`,
    primaryGlow: `ma-pglow-${uid}`,
    secondaryGlow: `ma-sglow-${uid}`,
    bodyShadow: `ma-bshad-${uid}`,
  };

  const getFill = (muscle: MuscleGroup): string => {
    if (primarySet.has(muscle)) return `url(#${ids.primaryGrad})`;
    if (secondarySet.has(muscle)) return `url(#${ids.secondaryGrad})`;
    return `url(#${ids.inactiveGrad})`;
  };

  const getStroke = (muscle: MuscleGroup): string => {
    if (primarySet.has(muscle)) return '#FCA5A5';
    if (secondarySet.has(muscle)) return '#FDE68A';
    return '#3B3B45';
  };

  const getFilter = (muscle: MuscleGroup): string | undefined => {
    if (primarySet.has(muscle)) return `url(#${ids.primaryGlow})`;
    if (secondarySet.has(muscle)) return `url(#${ids.secondaryGlow})`;
    return undefined;
  };

  const interactiveClass = onMuscleClick
    ? 'cursor-pointer transition-all duration-200 hover:brightness-110'
    : 'transition-all duration-200';

  const muscleProps = (muscle: MuscleGroup) => ({
    fill: getFill(muscle),
    stroke: getStroke(muscle),
    strokeWidth: primarySet.has(muscle) ? 1.25 : secondarySet.has(muscle) ? 1 : 0.7,
    filter: getFilter(muscle),
    className: interactiveClass,
    onClick: onMuscleClick ? () => onMuscleClick(muscle) : undefined,
  });

  const svgHeight = compact ? (viewMode === 'both' ? 175 : 205) : viewMode === 'both' ? 225 : 250;

  const renderSharedDefs = () => (
    <defs>
      {/* 3D studio rim/ambient spotlight */}
      <radialGradient id={ids.spotlight} cx="50%" cy="38%" r="55%">
        <stop offset="0%" stopColor="#991B1B" stopOpacity="0.22" />
        <stop offset="65%" stopColor="#18181F" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
      </radialGradient>

      {/* 3D sculpted torso silhouette gradient */}
      <linearGradient id={ids.bodyGrad} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#2B2B33" />
        <stop offset="50%" stopColor="#1B1B21" />
        <stop offset="100%" stopColor="#101014" />
      </linearGradient>

      {/* 3D head/limbs gradient */}
      <radialGradient id={ids.headGrad} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#3B3B45" />
        <stop offset="60%" stopColor="#222229" />
        <stop offset="100%" stopColor="#121216" />
      </radialGradient>

      {/* Inactive sculpted muscle volume */}
      <linearGradient id={ids.inactiveGrad} x1="20%" y1="0%" x2="80%" y2="100%">
        <stop offset="0%" stopColor="#33333D" />
        <stop offset="55%" stopColor="#23232B" />
        <stop offset="100%" stopColor="#17171D" />
      </linearGradient>

      {/* Primary muscle 3D crimson lighting gradient */}
      <linearGradient id={ids.primaryGrad} x1="18%" y1="5%" x2="82%" y2="95%">
        <stop offset="0%" stopColor="#FF5F5F" />
        <stop offset="40%" stopColor="#DC2626" />
        <stop offset="80%" stopColor="#991B1B" />
        <stop offset="100%" stopColor="#5C0E0E" />
      </linearGradient>

      {/* Assisting muscle 3D secondary amber/gold accent gradient */}
      <linearGradient id={ids.secondaryGrad} x1="18%" y1="5%" x2="82%" y2="95%">
        <stop offset="0%" stopColor="#FCD34D" />
        <stop offset="45%" stopColor="#D97706" />
        <stop offset="100%" stopColor="#78350F" />
      </linearGradient>

      {/* Soft 3D depth glow for primary muscles */}
      <filter id={ids.primaryGlow} x="-25%" y="-25%" width="150%" height="150%">
        <feDropShadow dx="0" dy="1" stdDeviation="2.4" floodColor="#EF4444" floodOpacity="0.65" />
      </filter>

      {/* Subtle glow for assisting muscles */}
      <filter id={ids.secondaryGlow} x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1" stdDeviation="1.8" floodColor="#F59E0B" floodOpacity="0.5" />
      </filter>

      {/* Figure cast depth shadow */}
      <filter id={ids.bodyShadow} x="-15%" y="-10%" width="130%" height="125%">
        <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.7" />
      </filter>
    </defs>
  );

  const renderFrontSvg = () => (
    <div className="flex flex-col items-center">
      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
        {t('frontView')}
      </span>
      <svg
        viewBox="0 0 180 340"
        style={{ height: svgHeight }}
        className="w-auto max-w-full select-none"
        role="img"
        aria-label={language === 'ar' ? 'خريطة العضلات الأمامية ثلاثية الأبعاد' : '3D Front muscle anatomy'}
      >
        {renderSharedDefs()}
        {/* 3D Studio Ambient Backdrop */}
        <ellipse cx="90" cy="150" rx="76" ry="135" fill={`url(#${ids.spotlight})`} />
        <ellipse cx="90" cy="332" rx="46" ry="6" fill="#000000" fillOpacity="0.6" />

        <g filter={`url(#${ids.bodyShadow})`}>
          {/* Head, Neck, Hands, Feet */}
          <ellipse cx="90" cy="28" rx="16" ry="20" fill={`url(#${ids.headGrad})`} stroke="#3F3F46" strokeWidth="1" />
          <path d="M81 46 L99 46 L102 60 L78 60 Z" fill={`url(#${ids.bodyGrad})`} />
          {/* Torso base */}
          <path
            d="M55 66 Q90 56 125 66 L120 155 Q90 164 60 155 Z"
            fill={`url(#${ids.bodyGrad})`}
            stroke="#32323A"
            strokeWidth="0.9"
          />
          {/* Hip/pelvis base */}
          <path d="M62 153 L118 153 L123 185 L95 190 L90 180 L85 190 L57 185 Z" fill={`url(#${ids.bodyGrad})`} />
          {/* Hands & Feet */}
          <ellipse cx="32" cy="186" rx="6" ry="11" fill={`url(#${ids.headGrad})`} />
          <ellipse cx="148" cy="186" rx="6" ry="11" fill={`url(#${ids.headGrad})`} />
          <ellipse cx="70" cy="326" rx="10" ry="7" fill={`url(#${ids.headGrad})`} />
          <ellipse cx="110" cy="326" rx="10" ry="7" fill={`url(#${ids.headGrad})`} />
        </g>

        {/* TRAPS (Front upper slope) */}
        <g {...muscleProps('traps')}>
          <path d="M79 54 L62 65 L75 68 L83 59 Z" />
          <path d="M101 54 L118 65 L105 68 L97 59 Z" />
        </g>

        {/* LATERAL DELTOID */}
        <g {...muscleProps('side_delts')}>
          <path d="M47 68 Q40 78 43 92 L52 88 L55 70 Z" />
          <path d="M133 68 Q140 78 137 92 L128 88 L125 70 Z" />
        </g>

        {/* ANTERIOR DELTOID */}
        <g {...muscleProps('front_delts')}>
          <path d="M55 67 L66 71 L62 91 L51 89 Z" />
          <path d="M125 67 L114 71 L118 91 L129 89 Z" />
        </g>

        {/* CHEST (Pecs) */}
        <g {...muscleProps('chest')}>
          <path d="M64 70 Q76 68 88 74 L88 102 Q72 106 62 95 Z" />
          <path d="M116 70 Q104 68 92 74 L92 102 Q108 106 118 95 Z" />
        </g>

        {/* BICEPS */}
        <g {...muscleProps('biceps')}>
          <path d="M44 93 L57 94 L53 130 L40 128 Z" />
          <path d="M136 93 L123 94 L127 130 L140 128 Z" />
        </g>

        {/* FOREARMS */}
        <g {...muscleProps('forearms')}>
          <path d="M40 132 L52 134 L40 175 L30 173 Z" />
          <path d="M140 132 L128 134 L140 175 L150 173 Z" />
        </g>

        {/* ABS (6-pack) */}
        <g {...muscleProps('abs')}>
          <rect x="78" y="106" width="10.5" height="12" rx="3" />
          <rect x="91.5" y="106" width="10.5" height="12" rx="3" />
          <rect x="78" y="121" width="10.5" height="13" rx="3" />
          <rect x="91.5" y="121" width="10.5" height="13" rx="3" />
          <rect x="79" y="137" width="9.5" height="14" rx="3" />
          <rect x="91.5" y="137" width="9.5" height="14" rx="3" />
          <path d="M81 154 L99 154 L95 168 L85 168 Z" />
        </g>

        {/* OBLIQUES */}
        <g {...muscleProps('obliques')}>
          <path d="M63 102 L75 107 L76 154 L63 148 Z" />
          <path d="M117 102 L105 107 L104 154 L117 148 Z" />
        </g>

        {/* QUADS */}
        <g {...muscleProps('quads')}>
          <path d="M58 175 Q74 176 86 184 L84 248 Q70 254 58 242 Q53 210 58 175 Z" />
          <path d="M122 175 Q106 176 94 184 L96 248 Q110 254 122 242 Q127 210 122 175 Z" />
        </g>

        {/* CALVES (Front contour) */}
        <g {...muscleProps('calves')}>
          <path d="M60 258 Q69 254 79 260 L77 315 L65 315 Q57 288 60 258 Z" />
          <path d="M120 258 Q111 254 101 260 L103 315 L115 315 Q123 288 120 258 Z" />
        </g>

        {/* Subtle 3D centerline highlight */}
        <line x1="90" y1="68" x2="90" y2="165" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1" />
      </svg>
    </div>
  );

  const renderBackSvg = () => (
    <div className="flex flex-col items-center">
      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
        {t('backView')}
      </span>
      <svg
        viewBox="0 0 180 340"
        style={{ height: svgHeight }}
        className="w-auto max-w-full select-none"
        role="img"
        aria-label={language === 'ar' ? 'خريطة العضلات الخلفية ثلاثية الأبعاد' : '3D Back muscle anatomy'}
      >
        {renderSharedDefs()}
        {/* 3D Studio Ambient Backdrop */}
        <ellipse cx="90" cy="150" rx="76" ry="135" fill={`url(#${ids.spotlight})`} />
        <ellipse cx="90" cy="332" rx="46" ry="6" fill="#000000" fillOpacity="0.6" />

        <g filter={`url(#${ids.bodyShadow})`}>
          {/* Base silhouette */}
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

        {/* TRAPS (Upper & Mid Diamond) */}
        <g {...muscleProps('traps')}>
          <path d="M90 52 L114 66 L104 82 L90 94 L76 82 L66 66 Z" />
        </g>

        {/* LATERAL DELTOID (Outer cap visible from rear) */}
        <g {...muscleProps('side_delts')}>
          <path d="M46 69 Q39 78 42 91 L48 89 L50 71 Z" />
          <path d="M134 69 Q141 78 138 91 L132 89 L130 71 Z" />
        </g>

        {/* POSTERIOR DELTOID */}
        <g {...muscleProps('rear_delts')}>
          <path d="M49 69 Q57 65 65 72 L62 91 L48 90 Z" />
          <path d="M131 69 Q123 65 115 72 L118 91 L132 90 Z" />
        </g>

        {/* UPPER BACK (Rhomboids / Mid-Back) */}
        <g {...muscleProps('upper_back')}>
          <path d="M67 80 L88 94 L88 120 L69 112 Z" />
          <path d="M113 80 L92 94 L92 120 L111 112 Z" />
        </g>

        {/* LATS (V-taper wings) */}
        <g {...muscleProps('lats')}>
          <path d="M58 93 L71 97 L75 138 L64 142 Q55 118 58 93 Z" />
          <path d="M122 93 L109 97 L105 138 L116 142 Q125 118 122 93 Z" />
        </g>

        {/* LOWER BACK */}
        <g {...muscleProps('lower_back')}>
          <path d="M76 123 L88 123 L88 156 L73 156 Z" />
          <path d="M104 123 L92 123 L92 156 L107 156 Z" />
        </g>

        {/* TRICEPS */}
        <g {...muscleProps('triceps')}>
          <path d="M43 93 L56 94 L53 130 L40 128 Z" />
          <path d="M137 93 L124 94 L127 130 L140 128 Z" />
        </g>

        {/* FOREARMS */}
        <g {...muscleProps('forearms')}>
          <path d="M40 132 L52 134 L40 175 L30 173 Z" />
          <path d="M140 132 L128 134 L140 175 L150 173 Z" />
        </g>

        {/* GLUTES */}
        <g {...muscleProps('glutes')}>
          <path d="M60 158 Q74 155 88 162 L88 194 Q68 197 58 184 Z" />
          <path d="M120 158 Q106 155 92 162 L92 194 Q112 197 122 184 Z" />
        </g>

        {/* HAMSTRINGS */}
        <g {...muscleProps('hamstrings')}>
          <path d="M59 193 Q73 197 86 196 L84 252 Q70 256 60 248 Z" />
          <path d="M121 193 Q107 197 94 196 L96 252 Q110 256 120 248 Z" />
        </g>

        {/* CALVES (Back Gastrocnemius) */}
        <g {...muscleProps('calves')}>
          <path d="M60 259 Q70 254 80 260 L77 315 L64 315 Q56 286 60 259 Z" />
          <path d="M120 259 Q110 254 100 260 L103 315 L116 315 Q124 286 120 259 Z" />
        </g>

        {/* Subtle spine depth line */}
        <line x1="90" y1="62" x2="90" y2="156" stroke="#000000" strokeOpacity="0.45" strokeWidth="1.2" />
      </svg>
    </div>
  );

  return (
    <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="w-full space-y-2">
      {/* 3D Anatomical Container + Front / Back Toggle */}
      <div className="rounded-xl bg-[#09090B] border border-[#26262C] p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-extrabold text-[#D4D4D8] truncate">
            {t('muscleAnatomyTitle')}
          </span>
          <div className="inline-flex items-center rounded-lg bg-[#141417] border border-[#26262C] p-0.5 shrink-0">
            {(
              [
                { id: 'front', label: t('frontView') },
                { id: 'back', label: t('backView') },
                { id: 'both', label: t('bothViews') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                  viewMode === opt.id
                    ? 'bg-[#991B1B] text-white'
                    : 'text-[#D4D4D8] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={
            viewMode === 'both'
              ? 'grid grid-cols-2 gap-2 items-center'
              : 'flex items-center justify-center'
          }
        >
          {(viewMode === 'front' || viewMode === 'both') && renderFrontSvg()}
          {(viewMode === 'back' || viewMode === 'both') && renderBackSvg()}
        </div>
      </div>

      {/* Legend: Primary (Crimson) vs Assisting (Amber Secondary Accent) */}
      {showLegend && (
        <div className="flex flex-wrap items-center justify-center gap-3.5 text-[10.5px] text-[#D4D4D8]">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full border border-[#FCA5A5]"
              style={{ background: 'linear-gradient(135deg, #EF4444, #7F1D1D)' }}
            />
            {t('primaryMuscle')}
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full border border-[#FDE68A]"
              style={{ background: 'linear-gradient(135deg, #FBBF24, #92400E)' }}
            />
            {t('assistingMuscle')}
          </span>
        </div>
      )}

      {/* Active muscle badges (Primary + Assisting, using exact deltoid segments) */}
      {showBadges && (primaryMuscles.length > 0 || secondaryMuscles.length > 0) && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {primaryMuscles.map((m) => (
            <span
              key={`p-${m}`}
              className="px-2 py-0.5 rounded-full text-[10.5px] font-extrabold bg-[#991B1B] text-white border border-[#EF4444]/70"
            >
              {MUSCLE_LABELS[m][language]}
            </span>
          ))}
          {secondaryMuscles
            .filter((m) => !primarySet.has(m))
            .map((m) => (
              <span
                key={`s-${m}`}
                className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/45"
              >
                {MUSCLE_LABELS[m][language]}
              </span>
            ))}
        </div>
      )}
    </div>
  );
};
