import React, { useId } from 'react';
import { useApp } from '../../context/AppContext';
import { EQUIPMENT_TYPE_LABELS, resolveVisualSubtype } from '../../data/exercises';
import type { EquipmentType, ExerciseItem, MachineVisualSubtype } from '../../types';

interface EquipmentVisualCardProps {
  exercise?: ExerciseItem | null;
  fallbackLabel?: string;
  compact?: boolean;
}

const ProEquipmentIllustration: React.FC<{
  subtype: MachineVisualSubtype;
  compact?: boolean;
}> = ({ subtype, compact = false }) => {
  const uid = useId().replace(/:/g, '');
  const bgSpot = `pe-spot-${uid}`;
  const steel = `pe-steel-${uid}`;
  const chrome = `pe-chrome-${uid}`;
  const padRed = `pe-pad-${uid}`;
  const plateDark = `pe-plate-${uid}`;
  const dropShadow = `pe-shad-${uid}`;

  const sizeClass = compact ? 'w-24 h-18' : 'w-32 h-24';

  return (
    <svg
      viewBox="0 0 140 100"
      className={`${sizeClass} shrink-0 select-none`}
      role="img"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={bgSpot} cx="50%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#991B1B" stopOpacity="0.28" />
          <stop offset="60%" stopColor="#1C1C22" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={steel} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#52525B" />
          <stop offset="45%" stopColor="#27272A" />
          <stop offset="100%" stopColor="#111115" />
        </linearGradient>
        <linearGradient id={chrome} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FAFAFA" />
          <stop offset="40%" stopColor="#A1A1AA" />
          <stop offset="100%" stopColor="#52525B" />
        </linearGradient>
        <linearGradient id={padRed} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="45%" stopColor="#991B1B" />
          <stop offset="100%" stopColor="#450A0A" />
        </linearGradient>
        <linearGradient id={plateDark} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3F3F46" />
          <stop offset="50%" stopColor="#1F1F24" />
          <stop offset="100%" stopColor="#09090B" />
        </linearGradient>
        <filter id={dropShadow} x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow dx="0" dy="3.5" stdDeviation="2.6" floodColor="#000000" floodOpacity="0.72" />
        </filter>
      </defs>

      {/* Dark studio frame + ambient lighting + floor perspective */}
      <rect x="2" y="2" width="136" height="96" rx="14" fill="#0B0B0F" stroke="#26262C" strokeWidth="1" />
      <ellipse cx="70" cy="46" rx="54" ry="34" fill={`url(#${bgSpot})`} />
      <line x1="14" y1="84" x2="126" y2="84" stroke="#27272A" strokeWidth="1" strokeDasharray="3 3" />
      <ellipse cx="70" cy="85" rx="46" ry="5.5" fill="#000000" fillOpacity="0.65" />

      {/* 1. SQUAT RACK / POWER CAGE + OLYMPIC BARBELL */}
      {subtype === 'squat_rack' && (
        <g filter={`url(#${dropShadow})`}>
          {/* Base runners */}
          <rect x="22" y="79" width="96" height="5" rx="2" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.7" />
          {/* Uprights with rack holes */}
          <rect x="34" y="14" width="6.5" height="67" rx="2" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.7" />
          <rect x="99.5" y="14" width="6.5" height="67" rx="2" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.7" />
          {/* Crossbar */}
          <rect x="34" y="14" width="72" height="5" rx="2" fill={`url(#${chrome})`} />
          {/* J-Hooks */}
          <path d="M38 38 L45 38 L45 44 L40 44" fill="none" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M102 38 L95 38 L95 44 L100 44" fill="none" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />
          {/* Loaded Olympic Barbell */}
          <rect x="12" y="40" width="116" height="4.2" rx="2" fill={`url(#${chrome})`} />
          <rect x="17" y="25" width="7.5" height="34" rx="2.5" fill={`url(#${plateDark})`} stroke="#71717A" strokeWidth="0.7" />
          <rect x="25.5" y="21" width="8.5" height="42" rx="3" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.45" strokeWidth="0.8" />
          <rect x="106" y="21" width="8.5" height="42" rx="3" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.45" strokeWidth="0.8" />
          <rect x="115.5" y="25" width="7.5" height="34" rx="2.5" fill={`url(#${plateDark})`} stroke="#71717A" strokeWidth="0.7" />
        </g>
      )}

      {/* 2. BARBELL BENCH PRESS STATION */}
      {subtype === 'barbell_bench' && (
        <g filter={`url(#${dropShadow})`}>
          {/* Bench frame */}
          <rect x="28" y="78" width="84" height="4.5" rx="2" fill={`url(#${steel})`} />
          <rect x="40" y="54" width="6" height="25" rx="1.5" fill={`url(#${steel})`} />
          <rect x="94" y="54" width="6" height="25" rx="1.5" fill={`url(#${steel})`} />
          {/* Uprights */}
          <rect x="42" y="22" width="5.5" height="36" rx="1.5" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.6" />
          <rect x="92.5" y="22" width="5.5" height="36" rx="1.5" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.6" />
          {/* Upholstered crimson bench pad */}
          <rect x="34" y="50" width="72" height="9.5" rx="4" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.35" strokeWidth="0.8" />
          <line x1="40" y1="53" x2="100" y2="53" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1" />
          {/* Barbell racked overhead */}
          <rect x="14" y="26" width="112" height="4.2" rx="2" fill={`url(#${chrome})`} />
          <rect x="20" y="13" width="8" height="30" rx="2.5" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.4" strokeWidth="0.8" />
          <rect x="112" y="13" width="8" height="30" rx="2.5" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.4" strokeWidth="0.8" />
          <rect x="29" y="17" width="5.5" height="22" rx="2" fill={`url(#${plateDark})`} stroke="#71717A" strokeWidth="0.7" />
          <rect x="105.5" y="17" width="5.5" height="22" rx="2" fill={`url(#${plateDark})`} stroke="#71717A" strokeWidth="0.7" />
        </g>
      )}

      {/* 3. OLYMPIC FREE BARBELL (DEADLIFT / ROW / CURL) */}
      {subtype === 'barbell_free' && (
        <g filter={`url(#${dropShadow})`}>
          <rect x="10" y="48" width="120" height="5" rx="2.5" fill={`url(#${chrome})`} />
          {/* Knurling zones */}
          <rect x="44" y="48" width="18" height="5" fill="#52525B" opacity="0.65" />
          <rect x="78" y="48" width="18" height="5" fill="#52525B" opacity="0.65" />
          {/* Left bumper stack */}
          <rect x="14" y="28" width="7" height="45" rx="2.5" fill={`url(#${plateDark})`} stroke="#71717A" strokeWidth="0.7" />
          <rect x="22" y="22" width="10" height="57" rx="3.5" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.45" strokeWidth="0.8" />
          <rect x="33" y="42" width="4" height="17" rx="1.5" fill={`url(#${chrome})`} />
          {/* Right bumper stack */}
          <rect x="103" y="42" width="4" height="17" rx="1.5" fill={`url(#${chrome})`} />
          <rect x="108" y="22" width="10" height="57" rx="3.5" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.45" strokeWidth="0.8" />
          <rect x="119" y="28" width="7" height="45" rx="2.5" fill={`url(#${plateDark})`} stroke="#71717A" strokeWidth="0.7" />
          {/* Specular chrome edges */}
          <rect x="24.5" y="25" width="2" height="51" rx="1" fill="#FFFFFF" opacity="0.22" />
          <rect x="110.5" y="25" width="2" height="51" rx="1" fill="#FFFFFF" opacity="0.22" />
        </g>
      )}

      {/* 4. 45-DEGREE LEG PRESS SLED MACHINE */}
      {subtype === 'leg_press' && (
        <g filter={`url(#${dropShadow})`}>
          {/* Base beam */}
          <rect x="18" y="77" width="104" height="6" rx="3" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.8" />
          {/* 45-deg twin chrome rails */}
          <line x1="42" y1="76" x2="108" y2="20" stroke={`url(#${chrome})`} strokeWidth="4.5" strokeLinecap="round" />
          <line x1="54" y1="77" x2="116" y2="24" stroke={`url(#${steel})`} strokeWidth="3.5" strokeLinecap="round" />
          {/* Angled sled & large textured footplate */}
          <g transform="translate(86,40) rotate(-40)">
            <rect x="-22" y="-12" width="44" height="8" rx="3" fill={`url(#${plateDark})`} stroke="#A1A1AA" strokeWidth="1" />
            {/* Loaded plates on horn */}
            <rect x="-12" y="-26" width="24" height="7" rx="2" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.45" strokeWidth="0.8" />
            <rect x="-9" y="-33" width="18" height="6" rx="2" fill={`url(#${plateDark})`} stroke="#71717A" strokeWidth="0.7" />
          </g>
          {/* Crimson angled seat & backrest */}
          <path d="M24 50 L46 66 L41 73 L19 57 Z" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.35" strokeWidth="0.8" />
          <rect x="44" y="67" width="22" height="7" rx="3" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.35" strokeWidth="0.8" />
        </g>
      )}

      {/* 5. HACK SQUAT / PENDULUM / BELT SQUAT MACHINE */}
      {subtype === 'hack_pendulum' && (
        <g filter={`url(#${dropShadow})`}>
          {/* Heavy angled base & foot platform */}
          <rect x="18" y="77" width="104" height="6" rx="3" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.8" />
          <path d="M78 77 L116 64 L119 72 L81 82 Z" fill={`url(#${plateDark})`} stroke="#A1A1AA" strokeWidth="1" />
          {/* Linear guide carriage rail */}
          <line x1="28" y1="76" x2="64" y2="16" stroke={`url(#${chrome})`} strokeWidth="5" strokeLinecap="round" />
          <line x1="38" y1="76" x2="74" y2="16" stroke={`url(#${steel})`} strokeWidth="4" strokeLinecap="round" />
          {/* Carriage backpad + shoulder pads */}
          <g transform="translate(52,44) rotate(30)">
            <rect x="-6" y="-22" width="10" height="38" rx="4" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.4" strokeWidth="0.8" />
            <rect x="3" y="-22" width="15" height="9" rx="4" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.4" strokeWidth="0.8" />
          </g>
          {/* Side weight plates */}
          <circle cx="42" cy="56" r="11" fill={`url(#${plateDark})`} stroke="#EF4444" strokeWidth="1.5" />
          <circle cx="42" cy="56" r="3.5" fill={`url(#${chrome})`} />
        </g>
      )}

      {/* 6. LEG EXTENSION / LEG CURL / HIP ABDUCTION MACHINE */}
      {subtype === 'leg_ext_curl' && (
        <g filter={`url(#${dropShadow})`}>
          {/* Frame + Selectorized weight stack */}
          <rect x="20" y="77" width="100" height="5.5" rx="2.5" fill={`url(#${steel})`} />
          <rect x="24" y="18" width="28" height="60" rx="4" fill={`url(#${plateDark})`} stroke="#52525B" strokeWidth="0.9" />
          {[28, 36, 44, 52, 60, 68].map((y, idx) => (
            <rect
              key={y}
              x="29"
              y={y}
              width="18"
              height="5"
              rx="1.2"
              fill={idx === 2 ? `url(#${padRed})` : '#27272A'}
              stroke="#52525B"
              strokeWidth="0.5"
            />
          ))}
          {/* Seat & angled backrest */}
          <rect x="62" y="34" width="9.5" height="27" rx="4" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.4" strokeWidth="0.8" />
          <rect x="66" y="57" width="28" height="8" rx="3.5" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.4" strokeWidth="0.8" />
          {/* Cam pivot & shin roller pad */}
          <circle cx="94" cy="60" r="5" fill={`url(#${chrome})`} stroke="#EF4444" strokeWidth="1.2" />
          <line x1="94" y1="60" x2="112" y2="74" stroke={`url(#${chrome})`} strokeWidth="4" strokeLinecap="round" />
          <circle cx="113" cy="74" r="5.5" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeWidth="0.9" />
        </g>
      )}

      {/* 7. DUAL CABLE TOWER / PULLEY */}
      {subtype === 'cable_tower' && (
        <g filter={`url(#${dropShadow})`}>
          <rect x="22" y="77" width="96" height="5.5" rx="2.5" fill={`url(#${steel})`} />
          <rect x="28" y="14" width="6" height="65" rx="2" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.7" />
          <rect x="60" y="14" width="6" height="65" rx="2" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.7" />
          <rect x="26" y="12" width="44" height="5" rx="2" fill={`url(#${chrome})`} />
          {[26, 33, 40, 47, 54, 61, 68].map((y, idx) => (
            <rect
              key={y}
              x="36"
              y={y}
              width="22"
              height="4.8"
              rx="1.2"
              fill={idx === 2 ? `url(#${padRed})` : `url(#${plateDark})`}
              stroke="#52525B"
              strokeWidth="0.5"
            />
          ))}
          {/* Swivel Pulley + Cable + Rope/D-Handle */}
          <circle cx="84" cy="20" r="6.5" fill={`url(#${plateDark})`} stroke="#A1A1AA" strokeWidth="1.2" />
          <circle cx="84" cy="20" r="2.2" fill="#EF4444" />
          <line x1="47" y1="17" x2="84" y2="14" stroke="#E4E4E7" strokeWidth="1.5" />
          <line x1="89" y1="22" x2="104" y2="56" stroke="#F4F4F5" strokeWidth="1.6" />
          <path d="M97 56 L111 56 L108 68 L100 68 Z" fill="none" stroke={`url(#${chrome})`} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="98" y="66" width="12" height="4.5" rx="2" fill={`url(#${padRed})`} />
        </g>
      )}

      {/* 8. LAT PULLDOWN STATION */}
      {subtype === 'lat_pulldown' && (
        <g filter={`url(#${dropShadow})`}>
          <rect x="20" y="77" width="100" height="5.5" rx="2.5" fill={`url(#${steel})`} />
          <rect x="26" y="14" width="26" height="64" rx="3.5" fill={`url(#${plateDark})`} stroke="#52525B" strokeWidth="0.8" />
          {[26, 34, 42, 50, 58, 66].map((y, idx) => (
            <rect key={y} x="31" y={y} width="16" height="4.8" rx="1" fill={idx === 1 ? `url(#${padRed})` : '#27272A'} />
          ))}
          {/* Overhead boom + wide lat bar */}
          <path d="M39 14 L98 14 L98 24" fill="none" stroke={`url(#${chrome})`} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="98" y1="24" x2="98" y2="36" stroke="#F4F4F5" strokeWidth="1.6" />
          <path d="M74 42 L84 36 L112 36 L122 42" fill="none" stroke={`url(#${chrome})`} strokeWidth="3.5" strokeLinecap="round" />
          {/* Knee roller & seat */}
          <rect x="86" y="61" width="22" height="7" rx="3" fill={`url(#${padRed})`} />
          <rect x="94" y="68" width="5" height="10" fill={`url(#${steel})`} />
          <circle cx="84" cy="52" r="4.5" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeWidth="0.7" />
        </g>
      )}

      {/* 9. PEC DECK / REVERSE FLY / LATERAL RAISE MACHINE */}
      {subtype === 'pec_deck' && (
        <g filter={`url(#${dropShadow})`}>
          <rect x="22" y="77" width="96" height="5.5" rx="2.5" fill={`url(#${steel})`} />
          <rect x="58" y="14" width="24" height="64" rx="3" fill={`url(#${plateDark})`} stroke="#52525B" strokeWidth="0.8" />
          {/* Overhead twin fly arms */}
          <path d="M62 18 L32 24 L32 54" fill="none" stroke={`url(#${chrome})`} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M78 18 L108 24 L108 54" fill="none" stroke={`url(#${chrome})`} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {/* Arm pads */}
          <rect x="27" y="42" width="10" height="16" rx="4" fill={`url(#${padRed})`} />
          <rect x="103" y="42" width="10" height="16" rx="4" fill={`url(#${padRed})`} />
          {/* Center backrest & seat */}
          <rect x="64" y="34" width="12" height="28" rx="4" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.4" strokeWidth="0.8" />
          <rect x="60" y="64" width="20" height="7" rx="3" fill={`url(#${padRed})`} />
        </g>
      )}

      {/* 10. PRO CHEST PRESS / ROW / CALF / AB MACHINE */}
      {(subtype === 'chest_press_machine' ||
        subtype === 'row_machine' ||
        subtype === 'calf_machine' ||
        subtype === 'ab_machine') && (
        <g filter={`url(#${dropShadow})`}>
          <rect x="20" y="77" width="100" height="5.5" rx="2.5" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.7" />
          <rect x="30" y="16" width="8" height="62" rx="2.5" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.8" />
          <rect x="28" y="14" width="52" height="5.5" rx="2.5" fill={`url(#${chrome})`} />
          {/* Crimson upholstered seat & back support */}
          <rect x="48" y="30" width="10" height="28" rx="4" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.38" strokeWidth="0.8" />
          <rect x="52" y="57" width="28" height="8.5" rx="3.5" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.38" strokeWidth="0.8" />
          {/* Articulated leverage arm + weight plate */}
          <path d="M72 19 L98 44 L110 44" fill="none" stroke={`url(#${chrome})`} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="72" cy="19" r="4.5" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeWidth="0.8" />
          <circle cx="104" cy="44" r="10.5" fill={`url(#${plateDark})`} stroke="#EF4444" strokeWidth="1.4" />
          <circle cx="104" cy="44" r="3" fill={`url(#${chrome})`} />
          <rect x="82" y="45" width="14" height="4.5" rx="2" fill="#EF4444" />
        </g>
      )}

      {/* 11. PRO URETHANE HEX DUMBBELL PAIR + ADJUSTABLE BENCH */}
      {subtype === 'dumbbell' && (
        <g filter={`url(#${dropShadow})`}>
          {/* Foreground pro urethane hex dumbbell */}
          <g transform="translate(2, 4) rotate(-14 70 46)">
            <rect x="40" y="42" width="60" height="7.5" rx="3.5" fill={`url(#${chrome})`} />
            {/* Knurling */}
            <rect x="56" y="42" width="28" height="7.5" fill="#71717A" opacity="0.55" />
            {/* Left hex urethane head */}
            <polygon
              points="24,30 38,24 44,30 44,61 38,67 24,61"
              fill={`url(#${plateDark})`}
              stroke="#71717A"
              strokeWidth="1"
            />
            <rect x="29" y="31" width="5" height="29" rx="2" fill={`url(#${padRed})`} />
            {/* Right hex urethane head */}
            <polygon
              points="96,30 102,24 116,30 116,61 102,67 96,61"
              fill={`url(#${plateDark})`}
              stroke="#71717A"
              strokeWidth="1"
            />
            <rect x="106" y="31" width="5" height="29" rx="2" fill={`url(#${padRed})`} />
            <rect x="52" y="43.2" width="36" height="1.8" rx="1" fill="#FFFFFF" opacity="0.4" />
          </g>
        </g>
      )}

      {/* 12. CALISTHENICS POWER TOWER / PULL-UP & DIP RIG */}
      {subtype === 'bodyweight_rig' && (
        <g filter={`url(#${dropShadow})`}>
          <rect x="24" y="16" width="6" height="64" rx="2" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.7" />
          <rect x="110" y="16" width="6" height="64" rx="2" fill={`url(#${steel})`} stroke="#52525B" strokeWidth="0.7" />
          <rect x="20" y="15" width="100" height="6" rx="3" fill={`url(#${chrome})`} />
          {/* Multi-grip red handles */}
          <rect x="38" y="14.2" width="16" height="7.5" rx="2.5" fill={`url(#${padRed})`} />
          <rect x="86" y="14.2" width="16" height="7.5" rx="2.5" fill={`url(#${padRed})`} />
          {/* Dip bars */}
          <rect x="26" y="46" width="20" height="5" rx="2.5" fill={`url(#${chrome})`} />
          <rect x="94" y="46" width="20" height="5" rx="2.5" fill={`url(#${chrome})`} />
          {/* Textured gym mat */}
          <path d="M36 74 L104 74 L112 82 L28 82 Z" fill={`url(#${padRed})`} stroke="#FCA5A5" strokeOpacity="0.35" strokeWidth="0.8" />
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
  const subtype = resolveVisualSubtype(exercise);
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
      <ProEquipmentIllustration subtype={subtype} compact={compact} />

      <div className="min-w-0 flex-1 space-y-1.5 text-start">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[9.5px] font-bold uppercase tracking-wide text-zinc-400">
            {t('equipmentLabel')}
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#991B1B]/25 text-[#FCA5A5] border border-[#991B1B]/60">
            {eqTypeLabel}
          </span>
          {exercise?.isCompound ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#1F1F26] text-[#D4D4D8] border border-[#32323D]">
              {t('compoundBadge')}
            </span>
          ) : exercise ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#141417] text-zinc-400 border border-[#26262C]">
              {t('isolationBadge')}
            </span>
          ) : null}
        </div>

        <p className="text-xs font-extrabold text-white leading-snug truncate">{eqName}</p>
      </div>
    </div>
  );
};
