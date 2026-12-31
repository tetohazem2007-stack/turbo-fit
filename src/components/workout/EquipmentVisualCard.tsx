import React, { useId } from 'react';
import { useApp } from '../../context/AppContext';
import { EQUIPMENT_TYPE_LABELS } from '../../data/exercises';
import type { EquipmentType, ExerciseItem } from '../../types';

interface EquipmentVisualCardProps {
  exercise?: ExerciseItem | null;
  fallbackLabel?: string;
  compact?: boolean;
}

const EquipmentIllustration: React.FC<{ type: EquipmentType; compact?: boolean }> = ({
  type,
  compact = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const metalId = `eq-metal-${uid}`;
  const darkMetalId = `eq-dark-${uid}`;
  const redId = `eq-red-${uid}`;
  const glowId = `eq-glow-${uid}`;
  const shadowId = `eq-shadow-${uid}`;

  const sizeClass = compact ? 'w-20 h-16' : 'w-28 h-22';

  return (
    <svg
      viewBox="0 0 120 90"
      className={`${sizeClass} shrink-0 select-none`}
      role="img"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#991B1B" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={metalId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F4F4F5" />
          <stop offset="45%" stopColor="#A1A1AA" />
          <stop offset="100%" stopColor="#3F3F46" />
        </linearGradient>
        <linearGradient id={darkMetalId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3F3F46" />
          <stop offset="55%" stopColor="#27272A" />
          <stop offset="100%" stopColor="#111114" />
        </linearGradient>
        <linearGradient id={redId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="50%" stopColor="#991B1B" />
          <stop offset="100%" stopColor="#450A0A" />
        </linearGradient>
        <filter id={shadowId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#000000" floodOpacity="0.65" />
        </filter>
      </defs>

      {/* Subtle studio lighting backdrop */}
      <rect x="2" y="2" width="116" height="86" rx="14" fill="#0B0B0E" stroke="#26262C" strokeWidth="1" />
      <ellipse cx="60" cy="44" rx="44" ry="30" fill={`url(#${glowId})`} />
      {/* Floor shadow */}
      <ellipse cx="60" cy="76" rx="38" ry="5" fill="#000000" fillOpacity="0.55" />

      {type === 'barbell' && (
        <g filter={`url(#${shadowId})`}>
          {/* Olympic barbell shaft */}
          <rect x="10" y="42" width="100" height="5" rx="2.5" fill={`url(#${metalId})`} />
          {/* Knurling marks */}
          <rect x="38" y="42" width="14" height="5" fill="#52525B" opacity="0.65" />
          <rect x="68" y="42" width="14" height="5" fill="#52525B" opacity="0.65" />
          {/* Outer plates (3D beveled) */}
          <rect x="15" y="25" width="7" height="39" rx="3" fill={`url(#${darkMetalId})`} stroke="#52525B" strokeWidth="0.8" />
          <rect x="23" y="20" width="9" height="49" rx="3.5" fill={`url(#${redId})`} stroke="#FCA5A5" strokeOpacity="0.4" strokeWidth="0.8" />
          <rect x="33" y="37" width="3" height="15" rx="1" fill={`url(#${metalId})`} />
          {/* Right plates */}
          <rect x="84" y="37" width="3" height="15" rx="1" fill={`url(#${metalId})`} />
          <rect x="88" y="20" width="9" height="49" rx="3.5" fill={`url(#${redId})`} stroke="#FCA5A5" strokeOpacity="0.4" strokeWidth="0.8" />
          <rect x="98" y="25" width="7" height="39" rx="3" fill={`url(#${darkMetalId})`} stroke="#52525B" strokeWidth="0.8" />
          {/* Specular highlights */}
          <rect x="25" y="23" width="2" height="43" rx="1" fill="#FFFFFF" opacity="0.22" />
          <rect x="90" y="23" width="2" height="43" rx="1" fill="#FFFFFF" opacity="0.22" />
        </g>
      )}

      {type === 'dumbbell' && (
        <g filter={`url(#${shadowId})`}>
          {/* Angled 3D pair of hex dumbbells */}
          <g transform="translate(0,-3) rotate(-14 60 45)">
            <rect x="35" y="42" width="50" height="7" rx="3" fill={`url(#${metalId})`} />
            <rect x="20" y="26" width="16" height="39" rx="5" fill={`url(#${darkMetalId})`} stroke="#52525B" strokeWidth="1" />
            <rect x="23" y="30" width="4" height="31" rx="2" fill={`url(#${redId})`} />
            <rect x="84" y="26" width="16" height="39" rx="5" fill={`url(#${darkMetalId})`} stroke="#52525B" strokeWidth="1" />
            <rect x="93" y="30" width="4" height="31" rx="2" fill={`url(#${redId})`} />
            <rect x="46" y="43" width="28" height="2" rx="1" fill="#FFFFFF" opacity="0.35" />
          </g>
        </g>
      )}

      {type === 'cable' && (
        <g filter={`url(#${shadowId})`}>
          {/* Cable tower frame */}
          <rect x="26" y="13" width="6" height="62" rx="2" fill={`url(#${darkMetalId})`} stroke="#52525B" strokeWidth="0.8" />
          <rect x="52" y="13" width="6" height="62" rx="2" fill={`url(#${darkMetalId})`} stroke="#52525B" strokeWidth="0.8" />
          <rect x="24" y="11" width="38" height="5" rx="2" fill={`url(#${metalId})`} />
          <rect x="22" y="72" width="44" height="5" rx="2" fill={`url(#${darkMetalId})`} />
          {/* Weight stack */}
          {[28, 35, 42, 49, 56, 63].map((y, idx) => (
            <rect
              key={y}
              x="33"
              y={y}
              width="18"
              height="5"
              rx="1.2"
              fill={idx === 2 ? `url(#${redId})` : `url(#${darkMetalId})`}
              stroke="#52525B"
              strokeWidth="0.6"
            />
          ))}
          {/* Upper pulley + cable + handle */}
          <circle cx="72" cy="18" r="6" fill={`url(#${darkMetalId})`} stroke="#A1A1AA" strokeWidth="1.2" />
          <circle cx="72" cy="18" r="2.2" fill={`url(#${redId})`} />
          <line x1="42" y1="16" x2="72" y2="12" stroke="#D4D4D8" strokeWidth="1.5" />
          <line x1="78" y1="18" x2="88" y2="54" stroke="#E4E4E7" strokeWidth="1.6" strokeDasharray="0" />
          {/* Cable stirrup handle */}
          <path d="M82 54 L94 54 L91 65 L85 65 Z" fill="none" stroke={`url(#${metalId})`} strokeWidth="2" strokeLinejoin="round" />
          <rect x="83" y="63" width="10" height="4" rx="2" fill={`url(#${redId})`} />
        </g>
      )}

      {type === 'machine' && (
        <g filter={`url(#${shadowId})`}>
          {/* Base & vertical machine frame */}
          <rect x="20" y="69" width="80" height="6" rx="3" fill={`url(#${darkMetalId})`} stroke="#52525B" strokeWidth="0.8" />
          <rect x="28" y="15" width="7" height="56" rx="2.5" fill={`url(#${darkMetalId})`} stroke="#52525B" strokeWidth="0.8" />
          <rect x="26" y="13" width="44" height="5" rx="2" fill={`url(#${metalId})`} />
          {/* Backrest & Seat cushion in Turbo Fit crimson */}
          <rect x="44" y="28" width="9" height="27" rx="3.5" fill={`url(#${redId})`} stroke="#FCA5A5" strokeOpacity="0.35" strokeWidth="0.8" />
          <rect x="46" y="54" width="24" height="8" rx="3.5" fill={`url(#${redId})`} stroke="#FCA5A5" strokeOpacity="0.35" strokeWidth="0.8" />
          {/* Lever arm & weight horn */}
          <path d="M62 18 L86 42 L94 42" fill="none" stroke={`url(#${metalId})`} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="62" cy="18" r="4" fill={`url(#${redId})`} stroke="#FCA5A5" strokeWidth="0.8" />
          {/* Machine plate */}
          <rect x="88" y="34" width="6" height="17" rx="2" fill={`url(#${darkMetalId})`} stroke="#A1A1AA" strokeWidth="0.8" />
          <rect x="78" y="45" width="12" height="4" rx="2" fill="#EF4444" />
        </g>
      )}

      {type === 'bodyweight' && (
        <g filter={`url(#${shadowId})`}>
          {/* Pull-up / Dip Rig + Exercise Mat */}
          <rect x="22" y="16" width="5" height="56" rx="2" fill={`url(#${darkMetalId})`} stroke="#52525B" strokeWidth="0.8" />
          <rect x="93" y="16" width="5" height="56" rx="2" fill={`url(#${darkMetalId})`} stroke="#52525B" strokeWidth="0.8" />
          <rect x="20" y="15" width="80" height="5.5" rx="2.7" fill={`url(#${metalId})`} />
          {/* Grip pads */}
          <rect x="36" y="14.5" width="14" height="6.5" rx="2.5" fill={`url(#${redId})`} />
          <rect x="70" y="14.5" width="14" height="6.5" rx="2.5" fill={`url(#${redId})`} />
          {/* Dip side handles */}
          <rect x="24" y="44" width="16" height="4.5" rx="2" fill={`url(#${metalId})`} />
          <rect x="80" y="44" width="16" height="4.5" rx="2" fill={`url(#${metalId})`} />
          {/* Floor mat */}
          <path d="M32 69 L88 69 L94 75 L26 75 Z" fill={`url(#${redId})`} opacity="0.85" />
        </g>
      )}
    </svg>
  );
};

export const EquipmentVisualCard: React.FC<EquipmentVisualCardProps> = ({
  exercise,
  fallbackLabel,
  compact = false,
}) => {
  const { language, t } = useApp();

  const eqType: EquipmentType = exercise?.equipmentType ?? 'bodyweight';
  const eqTypeLabel = exercise
    ? EQUIPMENT_TYPE_LABELS[eqType][language]
    : t('customExerciseBadge');
  const eqName = exercise
    ? exercise.equipment[language]
    : fallbackLabel || t('customExerciseBadge');

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="rounded-xl bg-[#09090B] border border-[#26262C] p-2.5 flex items-center gap-3"
    >
      <EquipmentIllustration type={eqType} compact={compact} />

      <div className="min-w-0 flex-1 space-y-1 text-start">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[9.5px] font-bold uppercase tracking-wide text-zinc-400">
            {t('equipmentLabel')}
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#991B1B]/25 text-[#FCA5A5] border border-[#991B1B]/60">
            {eqTypeLabel}
          </span>
          {exercise?.isCompound && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-300 border border-amber-500/40">
              {t('compoundBadge')}
            </span>
          )}
        </div>

        <p className="text-xs font-extrabold text-white leading-snug truncate">{eqName}</p>
      </div>
    </div>
  );
};
