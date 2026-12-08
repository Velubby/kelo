import type { SessionRecord } from "./types";

export interface DayStat {
  date: Date;
  minutes: number;
  count: number;
  isToday: boolean;
}

const isFocusDone = (s: SessionRecord): boolean => s.kind === "focus" && s.completed;

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function todayStats(sessions: SessionRecord[]): { count: number; minutes: number } {
  const key = dayKey(new Date());
  let count = 0;
  let sec = 0;
  for (const s of sessions) {
    if (!isFocusDone(s)) continue;
    if (dayKey(new Date(s.endedAt)) === key) {
      count += 1;
      sec += s.durationSec;
    }
  }
  return { count, minutes: Math.round(sec / 60) };
}

export function weekStats(sessions: SessionRecord[]): DayStat[] {
  const today = new Date();
  const days: DayStat[] = [];
  for (let i = 6; i >= 0; i--) {
    days.push({
      date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - i),
      minutes: 0,
      count: 0,
      isToday: i === 0,
    });
  }

  const index = new Map(days.map((d, i) => [dayKey(d.date), i]));
  for (const s of sessions) {
    if (!isFocusDone(s)) continue;
    const i = index.get(dayKey(new Date(s.endedAt)));
    if (i === undefined) continue;
    days[i].minutes += s.durationSec / 60;
    days[i].count += 1;
  }
  days.forEach((d) => (d.minutes = Math.round(d.minutes)));
  return days;
}

export function allTimeStats(sessions: SessionRecord[]): { count: number; minutes: number } {
  let count = 0;
  let sec = 0;
  for (const s of sessions) {
    if (!isFocusDone(s)) continue;
    count += 1;
    sec += s.durationSec;
  }
  return { count, minutes: Math.round(sec / 60) };
}
