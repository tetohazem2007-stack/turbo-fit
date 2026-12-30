import { BookOpen, Check, ChevronDown, ChevronUp, Dumbbell } from 'lucide-react';
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CATEGORY_BY_ID, EXERCISE_BY_ID } from '../../data/exercises';
import { MuscleAnatomySVG } from './MuscleAnatomySVG';

export const MyWorkoutsView: React.FC = () => {
  const { language, t, myWorkouts, todayLog, toggleWorkoutSet, setActiveTab } = useApp();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const totalAssignedSets = myWorkouts.reduce((sum, w) => sum + (w.sets || 3), 0);
  const completedSetsCount = myWorkouts.reduce((sum, w) => {
    const setsArr = todayLog.workout_progress[w.id] || [];
    return sum + setsArr.slice(0, w.sets || 3).filter(Boolean).length;
  }, 0);

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header Summary */}
      <div className="card-surface rounded-2xl p-4 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-[#991B1B]" />
              {t('myWorkoutsTitle')}
            </h1>
            <p className="text-xs text-[#D4D4D8] mt-0.5">{t('myWorkoutsSubtitle')}</p>
          </div>
          {totalAssignedSets > 0 && (
            <span className="shrink-0 px-2.5 py-1 rounded-xl bg-[#991B1B] text-white text-xs font-extrabold tabular-nums">
              {completedSetsCount}/{totalAssignedSets}
            </span>
          )}
        </div>
      </div>

      {myWorkouts.length === 0 ? (
        <div className="card-surface rounded-2xl p-6 text-center space-y-3">
          <p className="text-xs text-[#D4D4D8] leading-relaxed">{t('noAssignedWorkouts')}</p>
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className="btn-primary px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            {t('browseLibraryBtn')}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {myWorkouts.map((assigned, idx) => {
            const ex = EXERCISE_BY_ID[assigned.exercise_id];
            if (!ex) return null;

            const setCount = assigned.sets || 3;
            const progress = todayLog.workout_progress[assigned.id] || [];
            const doneCount = Array.from({ length: setCount }, (_, i) => Boolean(progress[i])).filter(
              Boolean
            ).length;
            const allDone = doneCount === setCount;
            const isExpanded = expandedId === assigned.id || (expandedId === null && idx === 0);

            return (
              <div
                key={assigned.id}
                className={`card-surface rounded-2xl overflow-hidden transition-all ${
                  allDone ? 'border-[#991B1B]' : ''
                }`}
              >
                {/* Header */}
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? '' : assigned.id)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-start"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-xs font-extrabold ${
                        allDone
                          ? 'bg-[#991B1B] text-white'
                          : 'bg-[#09090B] text-[#FCA5A5] border border-[#26262C]'
                      }`}
                    >
                      {allDone ? <Check className="w-4 h-4" /> : idx + 1}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-extrabold text-white truncate">
                        {ex.name[language]}
                      </h2>
                      <p className="text-[11px] text-[#D4D4D8] mt-0.5 tabular-nums">
                        {CATEGORY_BY_ID[ex.category][language]} • {setCount} × {assigned.reps} • (
                        {doneCount}/{setCount})
                      </p>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-[#D4D4D8] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#D4D4D8] shrink-0" />
                  )}
                </button>

                {/* Daily 3-Set Checklist (Always visible for fast tapping) */}
                <div className="px-4 pb-3.5 space-y-2.5">
                  {assigned.notes && (
                    <p className="text-[11px] text-[#FCA5A5] bg-[#1C1214] border border-[#991B1B]/50 rounded-xl px-3 py-2">
                      <strong>{t('coachNotes')}:</strong> {assigned.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: setCount }, (_, setIdx) => {
                      const done = Boolean(progress[setIdx]);
                      return (
                        <button
                          key={setIdx}
                          type="button"
                          onClick={() => void toggleWorkoutSet(assigned.id, setIdx, setCount)}
                          className={`flex-1 min-w-[82px] py-2.5 px-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                            done
                              ? 'bg-[#991B1B] text-white border-[#991B1B]'
                              : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C] hover:border-[#991B1B]'
                          }`}
                        >
                          <Check className={`w-3.5 h-3.5 ${done ? 'opacity-100' : 'opacity-30'}`} />
                          <span>
                            {t('setLabel')} {setIdx + 1}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {allDone && (
                    <p className="text-[11px] font-bold text-[#FCA5A5] text-center">
                      ✓ {t('allSetsDone')}
                    </p>
                  )}
                </div>

                {/* Red Working-Muscle Anatomy Diagram (No videos!) */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-3 border-t border-[#26262C]">
                    <MuscleAnatomySVG
                      primaryMuscles={ex.primaryMuscles}
                      secondaryMuscles={ex.secondaryMuscles}
                      compact
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
