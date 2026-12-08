import type { SessionRecord, Task } from "./types";

export interface DayStat {
  date: Date;
  minutes: number;
  count: number;
  isToday: boolean;
}

export interface MonthStat {
  year: number;
  month: number;
  days: DayStat[];
  count: number;
  minutes: number;
}

export interface TaskStat {
  taskId: string | null;
  title: string;
  count: number;
  minutes: number;
}

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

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

export function monthStats(sessions: SessionRecord[], year: number, month: number): MonthStat {
  const today = new Date();
  const dayCount = new Date(year, month + 1, 0).getDate();
  const days: DayStat[] = [];
  for (let day = 1; day <= dayCount; day++) {
    days.push({
      date: new Date(year, month, day),
      minutes: 0,
      count: 0,
      isToday:
        year === today.getFullYear() && month === today.getMonth() && day === today.getDate(),
    });
  }

  const index = new Map(days.map((d, i) => [dayKey(d.date), i]));
  let count = 0;
  let sec = 0;
  for (const s of sessions) {
    if (!isFocusDone(s)) continue;
    const i = index.get(dayKey(new Date(s.endedAt)));
    if (i === undefined) continue;
    days[i].minutes += s.durationSec / 60;
    days[i].count += 1;
    count += 1;
    sec += s.durationSec;
  }
  days.forEach((d) => (d.minutes = Math.round(d.minutes)));
  return { year, month, days, count, minutes: Math.round(sec / 60) };
}

/**
 * Groups completed focus sessions by task. Sessions with no task and sessions
 * whose task was deleted are kept in their own buckets so the totals stay honest.
 */
export function taskStats(sessions: SessionRecord[], tasks: Task[]): TaskStat[] {
  const titles = new Map(tasks.map((t) => [t.id, t.title]));
  const buckets = new Map<
    string,
    { taskId: string | null; title: string; count: number; sec: number }
  >();

  for (const s of sessions) {
    if (!isFocusDone(s)) continue;
    const known = s.taskId !== null && titles.has(s.taskId);
    const key = s.taskId === null ? "__untracked" : known ? s.taskId : "__removed";
    const title = s.taskId === null ? "No task" : (titles.get(s.taskId) ?? "Removed task");
    const bucket = buckets.get(key) ?? {
      taskId: known ? s.taskId : null,
      title,
      count: 0,
      sec: 0,
    };
    bucket.count += 1;
    bucket.sec += s.durationSec;
    buckets.set(key, bucket);
  }

  return [...buckets.values()]
    .map((b) => ({
      taskId: b.taskId,
      title: b.title,
      count: b.count,
      minutes: Math.round(b.sec / 60),
    }))
    .sort((a, b) => b.minutes - a.minutes || b.count - a.count || a.title.localeCompare(b.title));
}

/**
 * Five flat steps for the month heatmap: empty, then 1–29, 30–59, 60–89 and
 * 90+ focused minutes. With default 25-minute sessions this reads as 1–4 shells.
 */
export function heatLevel(minutes: number): HeatLevel {
  if (minutes <= 0) return 0;
  if (minutes < 30) return 1;
  if (minutes < 60) return 2;
  if (minutes < 90) return 3;
  return 4;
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
