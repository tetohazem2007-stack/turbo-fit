import React from 'react';
import { useApp } from '../../context/AppContext';
import { MUSCLE_LABELS } from '../../i18n/translations';
import type { MuscleGroup } from '../../types';

interface MuscleAnatomySVGProps {
  primaryMuscles: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  compact?: boolean;
  onMuscleClick?: (muscle: MuscleGroup) => void;
  showLegend?: boolean;
  showBadges?: boolean;
}

export const MuscleAnatomySVG: React.FC<MuscleAnatomySVGProps> = ({
  primaryMuscles,
  secondaryMuscles = [],
  compact = false,
  onMuscleClick,
  showLegend = true,
  showBadges = true,
}) => {
  const { language, t } = useApp();

  const primarySet = new Set(primaryMuscles);
  const secondarySet = new Set(secondaryMuscles.filter((m) => !primarySet.has(m)));

  const getFill = (muscle: MuscleGroup): string => {
    if (primarySet.has(muscle)) return '#991B1B';
    if (secondarySet.has(muscle)) return 'rgba(153, 27, 27, 0.38)';
    return '#232329';
  };

  const getStroke = (muscle: MuscleGroup): string => {
    if (primarySet.has(muscle)) return '#EF4444';
    if (secondarySet.has(muscle)) return 'rgba(220, 38, 38, 0.6)';
    return '#34343D';
  };

  const getOpacity = (muscle: MuscleGroup): number => {
    if (primarySet.has(muscle)) return 0.98;
    if (secondarySet.has(muscle)) return 0.9;
    return 0.78;
  };

  const interactiveClass = onMuscleClick ? 'cursor-pointer transition-all duration-150 hover:opacity-100' : 'transition-all duration-200';

  const muscleProps = (muscle: MuscleGroup) => ({
    fill: getFill(muscle),
    stroke: getStroke(muscle),
    strokeWidth: primarySet.has(muscle) ? 1.25 : 0.75,
    fillOpacity: getOpacity(muscle),
    className: interactiveClass,
    onClick: onMuscleClick ? () => onMuscleClick(muscle) : undefined,
  });

  const svgHeight = compact ? 175 : 225;

  return (
    <div className="w-full">
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#09090B] border border-[#26262C] p-3">
        {/* FRONT VIEW */}
        <div className="flex flex-col items-center">
          <span className="text-[11px] font-semibold text-brand-muted mb-1 tracking-wide">
            {t('frontView')}
          </span>
          <svg
            viewBox="0 0 180 340"
            style={{ height: svgHeight }}
            className="w-auto max-w-full select-none"
            role="img"
            aria-label={language === 'ar' ? 'خريطة العضلات الأمامية' : 'Front muscle anatomy'}
          >
            {/* Base silhouette: Head, Neck, Hands, Feet */}
            <ellipse cx="90" cy="28" rx="16" ry="20" fill="#1F1F22" stroke="#323236" strokeWidth="1" />
            <path d="M81 46 L99 46 L102 60 L78 60 Z" fill="#1F1F22" />
            {/* Torso base */}
            <path
              d="M55 66 Q90 56 125 66 L120 155 Q90 164 60 155 Z"
              fill="#19191B"
              stroke="#2C2C30"
              strokeWidth="0.8"
            />
            {/* Hip/pelvis base */}
            <path d="M62 153 L118 153 L123 185 L95 190 L90 180 L85 190 L57 185 Z" fill="#19191B" />
            {/* Hands & Feet */}
            <ellipse cx="32" cy="186" rx="6" ry="11" fill="#1F1F22" />
            <ellipse cx="148" cy="186" rx="6" ry="11" fill="#1F1F22" />
            <ellipse cx="70" cy="326" rx="10" ry="7" fill="#1F1F22" />
            <ellipse cx="110" cy="326" rx="10" ry="7" fill="#1F1F22" />

            {/* TRAPS (Front upper slope) */}
            <g {...muscleProps('traps')}>
              <path d="M79 54 L62 65 L75 68 L83 59 Z" />
              <path d="M101 54 L118 65 L105 68 L97 59 Z" />
            </g>

            {/* SIDE DELTS */}
            <g {...muscleProps('side_delts')}>
              <path d="M47 68 Q40 78 43 92 L52 88 L55 70 Z" />
              <path d="M133 68 Q140 78 137 92 L128 88 L125 70 Z" />
            </g>

            {/* FRONT DELTS */}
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

            {/* CALVES (Front outer/inner contour) */}
            <g {...muscleProps('calves')}>
              <path d="M60 258 Q69 254 79 260 L77 315 L65 315 Q57 288 60 258 Z" />
              <path d="M120 258 Q111 254 101 260 L103 315 L115 315 Q123 288 120 258 Z" />
            </g>
          </svg>
        </div>

        {/* BACK VIEW */}
        <div className="flex flex-col items-center">
          <span className="text-[11px] font-semibold text-brand-muted mb-1 tracking-wide">
            {t('backView')}
          </span>
          <svg
            viewBox="0 0 180 340"
            style={{ height: svgHeight }}
            className="w-auto max-w-full select-none"
            role="img"
            aria-label={language === 'ar' ? 'خريطة العضلات الخلفية' : 'Back muscle anatomy'}
          >
            {/* Base silhouette: Head, Neck, Hands, Feet */}
            <ellipse cx="90" cy="28" rx="16" ry="19" fill="#1F1F22" stroke="#323236" strokeWidth="1" />
            <path d="M81 45 L99 45 L103 58 L77 58 Z" fill="#1F1F22" />
            {/* Torso base */}
            <path
              d="M54 66 Q90 56 126 66 L120 160 L60 160 Z"
              fill="#19191B"
              stroke="#2C2C30"
              strokeWidth="0.8"
            />
            {/* Hands & Feet */}
            <ellipse cx="32" cy="186" rx="6" ry="11" fill="#1F1F22" />
            <ellipse cx="148" cy="186" rx="6" ry="11" fill="#1F1F22" />
            <ellipse cx="70" cy="326" rx="10" ry="7" fill="#1F1F22" />
            <ellipse cx="110" cy="326" rx="10" ry="7" fill="#1F1F22" />

            {/* TRAPS (Upper & Mid Diamond) */}
            <g {...muscleProps('traps')}>
              <path d="M90 52 L114 66 L104 82 L90 94 L76 82 L66 66 Z" />
            </g>

            {/* REAR DELTS */}
            <g {...muscleProps('rear_delts')}>
              <path d="M46 68 Q56 64 65 72 L62 91 L46 90 Z" />
              <path d="M134 68 Q124 64 115 72 L118 91 L134 90 Z" />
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
          </svg>
        </div>
      </div>

      {/* Legend */}
      {showLegend && (
        <div className="mt-2.5 flex items-center justify-center gap-4 text-[11px] text-[#D4D4D8]">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full border border-[#EF4444]"
              style={{ backgroundColor: '#991B1B' }}
            />
            {t('primaryMuscle')}
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full border border-[#DC2626]/60"
              style={{ backgroundColor: 'rgba(153, 27, 27, 0.38)' }}
            />
            {t('secondaryMuscle')}
          </span>
        </div>
      )}

      {/* Active muscle badges */}
      {showBadges && (primaryMuscles.length > 0 || secondaryMuscles.length > 0) && (
        <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
          {primaryMuscles.map((m) => (
            <span
              key={`p-${m}`}
              className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#991B1B] text-white border border-[#991B1B]"
            >
              {MUSCLE_LABELS[m][language]}
            </span>
          ))}
          {secondaryMuscles
            .filter((m) => !primarySet.has(m))
            .map((m) => (
              <span
                key={`s-${m}`}
                className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#1C1C21] text-[#D4D4D8] border border-[#26262C]"
              >
                {MUSCLE_LABELS[m][language]}
              </span>
            ))}
        </div>
      )}
    </div>
  );
};
