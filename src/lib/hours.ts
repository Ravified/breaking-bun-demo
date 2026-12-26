export type HourWindow = { start: number; end: number };

export const WEEKLY_WINDOWS: Record<string, HourWindow[]> = {
  Monday: [],
  Tuesday: [{ start: 17 * 60, end: 19 * 60 + 45 }],
  Wednesday: [{ start: 17 * 60, end: 19 * 60 + 45 }],
  Thursday: [{ start: 17 * 60, end: 19 * 60 + 45 }],
  Friday: [{ start: 17 * 60, end: 20 * 60 + 15 }],
  Saturday: [
    { start: 11 * 60 + 30, end: 14 * 60 + 15 },
    { start: 17 * 60, end: 20 * 60 + 15 },
  ],
  Sunday: [
    { start: 11 * 60, end: 14 * 60 + 15 },
    { start: 17 * 60, end: 19 * 60 + 45 },
  ],
};

export const DAY_ORDER = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function formatClock(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${suffix}`;
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (days > 0) {
    return `${days}d ${hours.toString().padStart(2, '0')}h ${minutes
      .toString()
      .padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
  }
  return `${hours.toString().padStart(2, '0')}h ${minutes
    .toString()
    .padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
}
