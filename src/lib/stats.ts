import { startOfDay } from './srs.ts';

export function dayKey(now: number): string {
  const date = new Date(now);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(now: number, days: number): number {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

function shiftDay(day: string, delta: number): string {
  const [year, month, date] = day.split('-').map(Number);
  const value = new Date(year, month - 1, date, 12);
  value.setDate(value.getDate() + delta);
  return dayKey(value.getTime());
}

function recentDays(now: number, days: number): string[] {
  const today = startOfDay(now);
  const result: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    result.push(dayKey(addDays(today, -offset)));
  }
  return result;
}

export function heatmapDays(now: number, days = 365): string[] {
  return recentDays(now, days);
}

export function forecastDays(now: number, days = 30): string[] {
  const today = startOfDay(now);
  const result: string[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    result.push(dayKey(addDays(today, offset)));
  }
  return result;
}

export function currentStreak(days: string[], today: string): number {
  const reviewed = new Set(days);
  let cursor = reviewed.has(today) ? today : shiftDay(today, -1);
  let streak = 0;
  while (reviewed.has(cursor)) {
    streak += 1;
    cursor = shiftDay(cursor, -1);
  }
  return streak;
}
