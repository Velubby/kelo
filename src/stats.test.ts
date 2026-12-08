import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { allTimeStats, heatLevel, monthStats, taskStats, todayStats, weekStats } from "./stats";
import type { SessionRecord, Task } from "./types";

const at = (y: number, m: number, day: number, h = 9): number =>
  new Date(y, m - 1, day, h).getTime();

function record(
  endedAt: number,
  durationSec = 1500,
  completed = true,
  taskId: string | null = null,
): SessionRecord {
  return {
    id: `s-${endedAt}-${durationSec}-${completed}`,
    taskId,
    kind: "focus",
    startedAt: endedAt - durationSec * 1000,
    endedAt,
    durationSec,
    completed,
  };
}

function task(id: string, title: string): Task {
  return { id, title, estimate: 1, completed: 0, done: false, createdAt: 0 };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 8, 12, 0, 0)); // Tue, Dec 8 2026
});

afterEach(() => {
  vi.useRealTimers();
});

describe("stats", () => {
  it("counts only completed focus sessions for today", () => {
    const sessions = [
      record(at(2026, 12, 8)),
      record(at(2026, 12, 8, 10), 1500, false),
      record(at(2026, 12, 7, 22)),
    ];
    expect(todayStats(sessions)).toEqual({ count: 1, minutes: 25 });
  });

  it("buckets the last 7 days ending today", () => {
    const week = weekStats([
      record(at(2026, 12, 8)),
      record(at(2026, 12, 2)),
      record(at(2026, 11, 30)),
    ]);

    expect(week).toHaveLength(7);
    expect(week[6].isToday).toBe(true);
    expect(week[6].count).toBe(1);
    expect(week[0].count).toBe(1); // Dec 2 is six days ago
    expect(week.reduce((n, d) => n + d.count, 0)).toBe(2); // Nov 30 is outside the window
  });

  it("buckets a calendar month and marks today", () => {
    const sessions = [
      record(at(2026, 12, 1), 600),
      record(at(2026, 12, 8)),
      record(at(2026, 12, 8, 10), 1500, false),
      { ...record(at(2026, 12, 9)), kind: "shortBreak" as const },
      record(at(2026, 11, 30)),
    ];

    const december = monthStats(sessions, 2026, 11);
    expect(december.days).toHaveLength(31);
    expect(december.days[0]).toMatchObject({ count: 1, minutes: 10, isToday: false });
    expect(december.days[7]).toMatchObject({ count: 1, minutes: 25, isToday: true });
    expect(december).toMatchObject({ count: 2, minutes: 35 });

    const november = monthStats(sessions, 2026, 10);
    expect(november.days).toHaveLength(30);
    expect(november).toMatchObject({ count: 1, minutes: 25 });
  });

  it("groups focus time by task, including untracked and removed tasks", () => {
    const tasks = [task("a", "Alpha"), task("b", "Beta")];
    const sessions = [
      record(at(2026, 12, 8), 1500, true, "a"),
      record(at(2026, 12, 7), 1500, true, "a"),
      record(at(2026, 12, 6), 600, true, "b"),
      record(at(2026, 12, 5), 1500, true, null),
      record(at(2026, 12, 4), 1500, true, "gone"),
      record(at(2026, 12, 3), 1500, false, "a"),
    ];

    expect(taskStats(sessions, tasks)).toEqual([
      { taskId: "a", title: "Alpha", count: 2, minutes: 50 },
      { taskId: null, title: "No task", count: 1, minutes: 25 },
      { taskId: null, title: "Removed task", count: 1, minutes: 25 },
      { taskId: "b", title: "Beta", count: 1, minutes: 10 },
    ]);
  });

  it("maps focused minutes to five flat heat levels", () => {
    expect([0, 1, 29, 30, 59, 60, 89, 90, 200].map(heatLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });

  it("reports all-time totals", () => {
    const sessions = [
      record(at(2026, 12, 8)),
      record(at(2025, 1, 1)),
      record(at(2026, 12, 8, 10), 1500, false),
    ];
    expect(allTimeStats(sessions)).toEqual({ count: 2, minutes: 50 });
  });
});
