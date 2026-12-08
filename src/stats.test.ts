import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { allTimeStats, todayStats, weekStats } from "./stats";
import type { SessionRecord } from "./types";

const at = (y: number, m: number, day: number, h = 9): number =>
  new Date(y, m - 1, day, h).getTime();

function record(endedAt: number, durationSec = 1500, completed = true): SessionRecord {
  return {
    id: `s-${endedAt}-${durationSec}-${completed}`,
    taskId: null,
    kind: "focus",
    startedAt: endedAt - durationSec * 1000,
    endedAt,
    durationSec,
    completed,
  };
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

  it("reports all-time totals", () => {
    const sessions = [
      record(at(2026, 12, 8)),
      record(at(2025, 1, 1)),
      record(at(2026, 12, 8, 10), 1500, false),
    ];
    expect(allTimeStats(sessions)).toEqual({ count: 2, minutes: 50 });
  });
});
