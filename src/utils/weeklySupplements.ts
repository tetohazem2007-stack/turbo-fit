import type { WeeklyPlanSupplement } from '../data/supplements';

interface DayNotesEnvelope {
  v: 1;
  note?: string;
  supplements: WeeklyPlanSupplement[];
}

const ENVELOPE_PREFIX = '__TF_DAY_META__:';

/**
 * Parses `weekly_plan_days.notes` without altering existing Supabase table schemas.
 * Plain text notes from earlier versions are preserved cleanly alongside structured supplements.
 */
export function parseDayNotesMeta(rawNotes: string | null | undefined): DayNotesEnvelope {
  if (!rawNotes) return { v: 1, supplements: [] };
  if (rawNotes.startsWith(ENVELOPE_PREFIX)) {
    try {
      const parsed = JSON.parse(rawNotes.slice(ENVELOPE_PREFIX.length)) as Partial<DayNotesEnvelope>;
      return {
        v: 1,
        note: typeof parsed.note === 'string' ? parsed.note : undefined,
        supplements: Array.isArray(parsed.supplements) ? parsed.supplements : [],
      };
    } catch {
      return { v: 1, note: rawNotes, supplements: [] };
    }
  }
  return { v: 1, note: rawNotes, supplements: [] };
}

export function serializeDayNotesMeta(meta: DayNotesEnvelope): string {
  return `${ENVELOPE_PREFIX}${JSON.stringify({
    v: 1,
    note: meta.note || undefined,
    supplements: meta.supplements,
  })}`;
}
