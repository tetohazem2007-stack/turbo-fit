import { Dumbbell, Search } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  CATEGORY_BY_ID,
  EXERCISE_CATEGORIES,
  EXERCISE_LIBRARY,
  resolveAnatomicalFocus,
} from '../../data/exercises';
import { MUSCLE_LABELS } from '../../i18n/translations';
import type { ExerciseCategory, ExerciseItem } from '../../types';
import { EquipmentVisualCard } from './EquipmentVisualCard';
import { MuscleAnatomySVG } from './MuscleAnatomySVG';

export const ExerciseLibraryView: React.FC = () => {
  const { language, t } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<'all' | ExerciseCategory>('all');
  const [search, setSearch] = useState('');
  const [selectedExercise, setSelectedExercise] = useState<ExerciseItem>(
    EXERCISE_LIBRARY.find((e) => e.id === 'lateral_raise') || EXERCISE_LIBRARY[0]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EXERCISE_LIBRARY.filter((ex) => {
      if (selectedCategory !== 'all' && ex.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        ex.name.ar.toLowerCase().includes(q) ||
        ex.name.en.toLowerCase().includes(q) ||
        CATEGORY_BY_ID[ex.category].ar.toLowerCase().includes(q) ||
        CATEGORY_BY_ID[ex.category].en.toLowerCase().includes(q) ||
        ex.primaryMuscles.some(
          (m) =>
            MUSCLE_LABELS[m].ar.toLowerCase().includes(q) ||
            MUSCLE_LABELS[m].en.toLowerCase().includes(q)
        )
      );
    });
  }, [selectedCategory, search]);

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header & Search */}
      <div className="card-surface rounded-2xl p-4 space-y-3">
        <div>
          <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-[#991B1B]" />
            {t('exerciseLibraryTitle')}
          </h1>
          <p className="text-xs text-[#D4D4D8] mt-0.5">{t('exerciseLibrarySubtitle')}</p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchExercisesPlaceholder')}
            className="w-full rounded-xl bg-[#09090B] border border-[#26262C] ps-10 pe-3.5 py-2.5 text-xs text-white focus:border-[#991B1B] focus:outline-none"
          />
        </div>

        {/* Category Chips */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#991B1B] text-white border-[#991B1B]'
                : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C] hover:text-white'
            }`}
          >
            {t('allCategories')} ({EXERCISE_LIBRARY.length})
          </button>
          {EXERCISE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#991B1B] text-white border-[#991B1B]'
                  : 'bg-[#09090B] text-[#D4D4D8] border-[#26262C] hover:text-white'
              }`}
            >
              {cat[language]}
            </button>
          ))}
        </div>
      </div>

      {/* Live Working Muscle Highlight Preview Card */}
      <div className="card-surface rounded-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#991B1B]/25 text-[#FCA5A5] border border-[#991B1B]/60">
              {CATEGORY_BY_ID[selectedExercise.category][language]}
            </span>
            <h2 className="text-base font-extrabold text-white mt-1.5">
              {selectedExercise.name[language]}
            </h2>
            <p className="text-[11px] text-[#D4D4D8] mt-0.5">
              {selectedExercise.equipment[language]} • {selectedExercise.defaultSets}{' '}
              {t('sets')} × {selectedExercise.defaultReps}
            </p>
          </div>
        </div>

        <EquipmentVisualCard exercise={selectedExercise} compact />

        <MuscleAnatomySVG
          primaryMuscles={selectedExercise.primaryMuscles}
          secondaryMuscles={selectedExercise.secondaryMuscles}
          anatomicalFocus={resolveAnatomicalFocus(selectedExercise)}
          compact
        />
      </div>

      {/* Categorized Exercise List */}
      <div className="space-y-2">
        {filtered.map((ex) => {
          const active = selectedExercise.id === ex.id;
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => setSelectedExercise(ex)}
              className={`w-full card-surface rounded-2xl p-3.5 text-start transition-all flex items-center justify-between gap-3 ${
                active ? 'border-[#991B1B] bg-[#1C1214]/80' : 'hover:border-zinc-600'
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white truncate">{ex.name[language]}</p>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#09090B] border border-[#26262C] text-[#D4D4D8]">
                    {CATEGORY_BY_ID[ex.category][language]}
                  </span>
                  {ex.primaryMuscles.map((m) => (
                    <span
                      key={m}
                      className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#991B1B] text-white"
                    >
                      {MUSCLE_LABELS[m][language]}
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-end shrink-0 tabular-nums">
                <p className="text-xs font-extrabold text-white">
                  {ex.defaultSets} × {ex.defaultReps}
                </p>
                <p className="text-[10px] text-[#D4D4D8]">{ex.equipment[language]}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
