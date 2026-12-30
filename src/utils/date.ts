import type { Language } from '../types';

/**
 * Returns today's date as `YYYY-MM-DD` strictly in the user's LOCAL timezone
 * so daily calorie, water, and workout checklists reset automatically at 12:00 AM local time.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatLocalDateHeading(dateKey: string, lang: Language): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatWaterLiters(ml: number): string {
  const liters = ml / 1000;
  return liters % 1 === 0 ? `${liters.toFixed(1)}` : `${Number(liters.toFixed(2))}`;
}
